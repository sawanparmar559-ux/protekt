from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Cart, CartItem
from .serializers import CartSerializer, CartItemSerializer


def check_stock(variant, quantity):
    if not variant.product.is_active:
        raise ValidationError("This product is not available.")
    if variant.is_expired:
        raise ValidationError("This product has expired.")
    if quantity > variant.stock:
        raise ValidationError(f"Only {variant.stock} items in stock.")


class CartView(generics.RetrieveAPIView):
    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        cart, _ = Cart.objects.get_or_create(user=self.request.user)
        return cart


class CartItemAddView(generics.CreateAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        variant = serializer.validated_data['product_variant']
        quantity = serializer.validated_data.get('quantity', 1)

        cart, _ = Cart.objects.get_or_create(user=request.user)
        item = CartItem.objects.filter(cart=cart, product_variant=variant).first()

        new_quantity = quantity + (item.quantity if item else 0)
        check_stock(variant, new_quantity)

        if item:
            item.quantity = new_quantity
            item.save()
        else:
            CartItem.objects.create(
                cart=cart, product_variant=variant, quantity=new_quantity
            )

        return Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)


class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete', 'options']

    def get_queryset(self):
        return CartItem.objects.filter(
            cart__user=self.request.user
        ).select_related('product_variant__product')

    def update(self, request, *args, **kwargs):
        item = self.get_object()
        serializer = self.get_serializer(item, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        quantity = serializer.validated_data.get('quantity', item.quantity)
        check_stock(item.product_variant, quantity)

        item.quantity = quantity
        item.save()
        return Response(CartSerializer(item.cart).data)

    def destroy(self, request, *args, **kwargs):
        item = self.get_object()
        cart = item.cart
        item.delete()
        return Response(CartSerializer(cart).data)