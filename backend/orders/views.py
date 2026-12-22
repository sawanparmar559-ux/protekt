from asyncio.log import logger
import logging
from datetime import timedelta
from decimal import Decimal
import json

from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
import razorpay
import razorpay.errors
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from cart.models import Cart
from products.models import ProductVariant

from .models import Order, OrderItem
from .serializers import CheckoutSerializer, OrderSerializer, VerifyPaymentSerializer

logger = logging.getLogger(__name__)

def release_expired_orders(user=None):
    """
    Finds pending orders whose reservation has expired and restores stock.
    Can be scoped to a specific user or run globally.
    """
    now = timezone.now()
    qs = Order.objects.filter(
        status='pending',
        reservation_expires_at__isnull=False,
        reservation_expires_at__lt=now,
    )
    if user is not None and user.is_authenticated:
        qs = qs.filter(user=user)

    for order in qs:
        with transaction.atomic():
            locked = Order.objects.select_for_update().filter(
                pk=order.pk, status='pending'
            ).first()
            if locked and locked.is_expired:
                locked.release_reservation()


class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            cart = request.user.cart
        except Cart.DoesNotExist:
            raise ValidationError("Cart is empty.")

        with transaction.atomic():
            cart_items = list(cart.items.all())
            if not cart_items:
                raise ValidationError("Cart is empty.")

            total = Decimal('0.00')
            lines = []

            for item in cart_items:
                try:
                    variant = ProductVariant.objects.select_for_update().get(
                        pk=item.product_variant_id
                    )
                except ProductVariant.DoesNotExist:
                    raise ValidationError(
                        "An item in your cart is no longer available."
                    )

                if not variant.product.is_active:
                    raise ValidationError(
                        f"{variant.product.name} is not available."
                    )
                    
                if variant.is_expired:
                    raise ValidationError(
                        f"{variant.product.name} has expired."
                    )
                    
                if item.quantity > variant.stock:
                    raise ValidationError(
                        f"Only {variant.stock} left for {variant.product.name} ({variant.pack_size} pieces)."
                    )
                total += variant.price * item.quantity
                lines.append((variant, item.quantity))

            reservation_minutes = getattr(settings, 'ORDER_RESERVATION_MINUTES', 15)
            expires_at = timezone.now() + timedelta(minutes=reservation_minutes)

            order = Order.objects.create(
                user=request.user,
                total_amount=total,
                is_discreet=data['is_discreet'],
                shipping_address=data['shipping_address'],
                full_name=data['full_name'],
                phone_number=data['phone_number'],
                status='pending',
                reservation_expires_at=expires_at,
            )

            for variant, quantity in lines:
                OrderItem.objects.create(
                    order=order,
                    variant=variant,
                    product_name=variant.product.name,
                    sku=variant.sku,
                    price=variant.price,
                    quantity=quantity,
                )
                ProductVariant.objects.filter(pk=variant.pk).update(
                    stock=F('stock') - quantity
                )

            cart.items.all().delete()

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        release_expired_orders(user=self.request.user)
        return Order.objects.filter(user=self.request.user).prefetch_related('items')


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update().prefetch_related('items'),
                pk=self.kwargs['pk'],
                user=self.request.user,
            )
            if order.is_expired:
                order.release_reservation()
            return order


class CreatePaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update(), pk=pk, user=request.user
            )

            if order.status == 'paid':
                raise ValidationError("Order is already paid.")

            if order.status == 'cancelled':
                raise ValidationError("Order has been cancelled.")

            if order.is_expired:
                order.release_reservation()
                raise ValidationError("Order reservation has expired.")

            if order.status != 'pending':
                raise ValidationError("Order is not payable.")

            key_id = getattr(settings, 'RAZORPAY_KEY_ID', None)
            key_secret = getattr(settings, 'RAZORPAY_KEY_SECRET', None)
            if not key_id or not key_secret:
                return Response(
                    {'detail': 'Payment gateway is not configured.'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

            amount_in_paise = int(order.total_amount * 100)

            # Idempotency: Reuse existing Razorpay order if already created
            if order.razorpay_order_id:
                return Response({
                    'razorpay_order_id': order.razorpay_order_id,
                    'amount': amount_in_paise,
                    'currency': 'INR',
                    'key_id': key_id,
                })

            client = razorpay.Client(auth=(key_id, key_secret))

            try:
                razorpay_order = client.order.create({
                    'amount': amount_in_paise,
                    'currency': 'INR',
                    'receipt': f'order_{order.id}',
                })
            except Exception as exc:
                return Response(
                    {'detail': f'Could not create payment: {str(exc)}'},
                    status=status.HTTP_502_BAD_GATEWAY,
                )

            order.razorpay_order_id = razorpay_order['id']
            order.save(update_fields=['razorpay_order_id'])

            return Response({
                'razorpay_order_id': razorpay_order['id'],
                'amount': amount_in_paise,
                'currency': 'INR',
                'key_id': key_id,
            })


class VerifyPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        serializer = VerifyPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update(), pk=pk, user=request.user
            )

            # Idempotency: If already paid, return successful response immediately
            if order.status == 'paid':
                return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)

            if order.status == 'cancelled':
                raise ValidationError("Order has been cancelled.")

            if order.status != 'pending':
                raise ValidationError("Order is not payable.")

            if not order.razorpay_order_id or data['razorpay_order_id'] != order.razorpay_order_id:
                raise ValidationError("Payment does not match this order.")

            key_id = getattr(settings, 'RAZORPAY_KEY_ID', None)
            key_secret = getattr(settings, 'RAZORPAY_KEY_SECRET', None)
            if not key_id or not key_secret:
                return Response(
                    {'detail': 'Payment gateway is not configured.'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

            client = razorpay.Client(auth=(key_id, key_secret))

            try:
                client.utility.verify_payment_signature({
                    'razorpay_order_id': data['razorpay_order_id'],
                    'razorpay_payment_id': data['razorpay_payment_id'],
                    'razorpay_signature': data['razorpay_signature'],
                })
            except razorpay.errors.SignatureVerificationError:
                raise ValidationError("Payment verification failed: invalid signature.")
            except Exception :
                logger.exception("Unexpected error occurred while verifying payment.", order_id=order.id)
                return Response(
                    {'detail': ("Payment verification failed. Please try again.") },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            order.razorpay_payment_id = data['razorpay_payment_id']
            order.status = 'paid'
            order.save(update_fields=['razorpay_payment_id', 'status'])

            return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)


class CancelOrderView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update(), pk=pk, user=request.user
            )
            
            if order.status == 'cancelled':
                return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)
            
            if order.status != 'pending':
                raise ValidationError("Only pending orders can be cancelled.")
            

            order.release_reservation()
            return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)


class RazorpayWebhookView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        webhook_secret = getattr(settings, 'RAZORPAY_WEBHOOK_SECRET', '')
        if not webhook_secret:
            return Response(
                {'detail': 'Webhook secret is not configured.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        webhook_signature = request.META.get('HTTP_X_RAZORPAY_SIGNATURE', '')
        if not webhook_signature:
            return Response(
                {'detail': 'Missing webhook signature header.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        client = razorpay.Client(
            auth=(
                getattr(settings, 'RAZORPAY_KEY_ID', ''),
                getattr(settings, 'RAZORPAY_KEY_SECRET', ''),
            )
        )

        try:
            client.utility.verify_webhook_signature(
                request.body.decode('utf-8'), webhook_signature, webhook_secret
            )
        except razorpay.errors.SignatureVerificationError:
            return Response(
                {'detail': 'Invalid webhook signature.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception :
            logger.exception("Unexpected error occurred while verifying webhook signature.")
            return Response(
                {'detail': 'An unexpected error occurred.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payload = json.loads(request.body.decode('utf-8'))
        except Exception:
            return Response(
                {'detail': 'Invalid JSON body.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        event = payload.get('event')
        payment_entity = payload.get('payload', {}).get('payment', {}).get('entity', {})
        order_entity = payload.get('payload', {}).get('order', {}).get('entity', {})

        razorpay_order_id = payment_entity.get('order_id') or order_entity.get('id')
        razorpay_payment_id = payment_entity.get('id', '')

        if razorpay_order_id:
            with transaction.atomic():
                order = Order.objects.select_for_update().filter(
                    razorpay_order_id=razorpay_order_id
                ).first()

                if order:
                    if event in ('order.paid', 'payment.captured'):
                        if order.status == 'pending':
                            order.status = 'paid'
                            if razorpay_payment_id:
                                order.razorpay_payment_id = razorpay_payment_id
                            order.save(update_fields=['status', 'razorpay_payment_id'])
                        elif order.status == 'cancelled':
                            logger.warning(
                                "Payment received for cancelled order %s, payment %s",
                                order.id, razorpay_payment_id,
                            )
                    elif event == 'payment.failed':
                        logger.info("Payment failed for order %s", order.id)

        return Response({'status': 'ok'}, status=status.HTTP_200_OK)