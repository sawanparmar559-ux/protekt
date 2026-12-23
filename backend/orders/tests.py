from datetime import timedelta
from decimal import Decimal
import json
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.utils import timezone
import razorpay.errors
from rest_framework import status
from rest_framework.test import APIClient

from cart.models import Cart, CartItem
from orders.models import Order, OrderItem
from products.models import Category, Product, ProductVariant

User = get_user_model()


@override_settings(
    RAZORPAY_KEY_ID='test_key_id',
    RAZORPAY_KEY_SECRET='test_key_secret',
    RAZORPAY_WEBHOOK_SECRET='test_webhook_secret',
    ORDER_RESERVATION_MINUTES=15,
)
class OrderPaymentFlowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            email='testuser@example.com',
            password='Password123!',
        )
        self.client.force_authenticate(user=self.user)

        self.category = Category.objects.create(name='Wellness', slug='wellness')
        self.product = Product.objects.create(
            category=self.category,
            name='Test Condom Pack',
            slug='test-condom-pack',
            description='Safe and high quality.',
            material='latex',
            is_active=True,
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            pack_size=3,
            price=Decimal('299.00'),
            stock=10,
            sku='TEST-3PK',
        )

        self.cart = Cart.objects.create(user=self.user)
        self.cart_item = CartItem.objects.create(
            cart=self.cart,
            product_variant=self.variant,
            quantity=2,
        )

        self.checkout_payload = {
            'full_name': 'Test Buyer',
            'phone_number': '9876543210',
            'shipping_address': 'Flat 101, Test Lane, City',
            'is_discreet': True,
        }

    def test_checkout_creates_order_and_reserves_stock(self):
        """Checkout reserves variant stock and empties user cart."""
        initial_stock = self.variant.stock
        resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)

        data = resp.data
        self.assertEqual(data['status'], 'pending')
        self.assertEqual(Decimal(data['total_amount']), Decimal('598.00'))
        self.assertIsNotNone(data['reservation_expires_at'])

        # Verify stock was reserved
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock - 2)

        # Verify cart items were cleared
        self.assertEqual(self.cart.items.count(), 0)

    def test_checkout_insufficient_stock_prevented(self):
        """Checkout fails when requested quantity exceeds available stock."""
        self.variant.stock = 1
        self.variant.save()

        resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('left for', str(resp.data))

        # Stock remains untouched
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, 1)

    @patch('products.models.ProductVariant.objects.select_for_update')
    def test_checkout_missing_variant_handled_gracefully(self, mock_select_for_update):
        """If a variant query raises DoesNotExist, checkout returns 400 without crashing."""
        mock_qs = MagicMock()
        mock_qs.get.side_effect = ProductVariant.DoesNotExist("Variant not found")
        mock_select_for_update.return_value = mock_qs

        resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('no longer available', str(resp.data))

    def test_checkout_inactive_product_handled_gracefully(self):
        """If a product is deactivated, checkout returns 400 without crashing."""
        self.product.is_active = False
        self.product.save()

        resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('not available', str(resp.data))

    def test_cancel_order_releases_reserved_stock(self):
        """Cancelling a pending order restores reserved stock to the variant."""
        initial_stock = self.variant.stock
        checkout_resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        order_id = checkout_resp.data['id']

        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock - 2)

        # Cancel the order
        cancel_resp = self.client.post(f'/api/orders/{order_id}/cancel/')
        self.assertEqual(cancel_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel_resp.data['status'], 'cancelled')

        # Stock is restored
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock)

        # Idempotent: Cancelling again should not double-restore stock
        cancel_resp2 = self.client.post(f'/api/orders/{order_id}/cancel/')
        self.assertEqual(cancel_resp2.status_code, status.HTTP_200_OK)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock)

    def test_expired_order_releases_stock_on_access(self):
        """Expired reservations are automatically released and marked cancelled."""
        initial_stock = self.variant.stock
        checkout_resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        order_id = checkout_resp.data['id']

        order = Order.objects.get(pk=order_id)
        # Force expiration to the past
        order.reservation_expires_at = timezone.now() - timedelta(minutes=1)
        order.save()

        # Accessing detail should trigger release
        resp = self.client.get(f'/api/orders/{order_id}/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['status'], 'cancelled')

        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock)

    @patch('razorpay.Client')
    def test_create_payment_idempotency(self, mock_client_cls):
        """Create payment creates Razorpay order once and reuses it on repeat calls."""
        mock_client = MagicMock()
        mock_client.order.create.return_value = {
            'id': 'order_rzp_mock_123',
            'amount': 59800,
            'currency': 'INR',
        }
        mock_client_cls.return_value = mock_client

        checkout_resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        order_id = checkout_resp.data['id']

        # First call creates order
        resp1 = self.client.post(f'/api/orders/{order_id}/pay/')
        self.assertEqual(resp1.status_code, status.HTTP_200_OK)
        self.assertEqual(resp1.data['razorpay_order_id'], 'order_rzp_mock_123')
        self.assertEqual(mock_client.order.create.call_count, 1)

        # Second call returns existing razorpay_order_id without calling Razorpay again
        resp2 = self.client.post(f'/api/orders/{order_id}/pay/')
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertEqual(resp2.data['razorpay_order_id'], 'order_rzp_mock_123')
        self.assertEqual(mock_client.order.create.call_count, 1)

    @patch('razorpay.Client')
    def test_verify_payment_success_and_idempotency(self, mock_client_cls):
        """Verifying payment signature marks order as paid and is safe against replays."""
        mock_client = MagicMock()
        mock_client.utility.verify_payment_signature.return_value = None
        mock_client_cls.return_value = mock_client

        checkout_resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        order_id = checkout_resp.data['id']

        order = Order.objects.get(pk=order_id)
        order.razorpay_order_id = 'order_rzp_mock_123'
        order.save()

        verify_payload = {
            'razorpay_order_id': 'order_rzp_mock_123',
            'razorpay_payment_id': 'pay_mock_456',
            'razorpay_signature': 'valid_sig_mock',
        }

        # First verification
        resp1 = self.client.post(f'/api/orders/{order_id}/verify/', verify_payload)
        self.assertEqual(resp1.status_code, status.HTTP_200_OK)
        self.assertEqual(resp1.data['status'], 'paid')

        order.refresh_from_db()
        self.assertEqual(order.status, 'paid')
        self.assertEqual(order.razorpay_payment_id, 'pay_mock_456')

        # Idempotent replay: Calling verify again returns 200 without error
        resp2 = self.client.post(f'/api/orders/{order_id}/verify/', verify_payload)
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertEqual(resp2.data['status'], 'paid')

    @patch('razorpay.Client')
    def test_verify_payment_invalid_signature_rejected(self, mock_client_cls):
        """Invalid payment signature is rejected and order remains pending."""
        mock_client = MagicMock()
        mock_client.utility.verify_payment_signature.side_effect = (
            razorpay.errors.SignatureVerificationError('Invalid signature')
        )
        mock_client_cls.return_value = mock_client

        checkout_resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        order_id = checkout_resp.data['id']

        order = Order.objects.get(pk=order_id)
        order.razorpay_order_id = 'order_rzp_mock_123'
        order.save()

        verify_payload = {
            'razorpay_order_id': 'order_rzp_mock_123',
            'razorpay_payment_id': 'pay_mock_bad',
            'razorpay_signature': 'bad_sig',
        }

        resp = self.client.post(f'/api/orders/{order_id}/verify/', verify_payload)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

        order.refresh_from_db()
        self.assertEqual(order.status, 'pending')

    @patch('razorpay.Client')
    def test_webhook_payment_captured_marks_order_paid(self, mock_client_cls):
        """Valid payment.captured webhook marks order paid idempotently."""
        mock_client = MagicMock()
        mock_client.utility.verify_webhook_signature.return_value = None
        mock_client_cls.return_value = mock_client

        checkout_resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        order_id = checkout_resp.data['id']
        order = Order.objects.get(pk=order_id)
        order.razorpay_order_id = 'order_rzp_hook_123'
        order.save()

        webhook_body = {
            'event': 'payment.captured',
            'payload': {
                'payment': {
                    'entity': {
                        'id': 'pay_hook_999',
                        'order_id': 'order_rzp_hook_123',
                    }
                }
            },
        }

        # Anonymous client for webhook
        anon_client = APIClient()
        resp = anon_client.post(
            '/api/orders/webhook/',
            data=json.dumps(webhook_body),
            content_type='application/json',
            HTTP_X_RAZORPAY_SIGNATURE='valid_hook_sig',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        self.assertEqual(order.status, 'paid')
        self.assertEqual(order.razorpay_payment_id, 'pay_hook_999')

    @patch('razorpay.Client')
    def test_webhook_payment_failed_keeps_order_pending(self, mock_client_cls):
        """Webhook payment.failed event keeps order pending and preserves reserved stock."""
        initial_stock = self.variant.stock
        mock_client = MagicMock()
        mock_client.utility.verify_webhook_signature.return_value = None
        mock_client_cls.return_value = mock_client

        checkout_resp = self.client.post('/api/orders/checkout/', self.checkout_payload)
        order_id = checkout_resp.data['id']
        order = Order.objects.get(pk=order_id)
        order.razorpay_order_id = 'order_rzp_failed_123'
        order.save()

        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock - 2)

        webhook_body = {
            'event': 'payment.failed',
            'payload': {
                'payment': {
                    'entity': {
                        'id': 'pay_failed_000',
                        'order_id': 'order_rzp_failed_123',
                    }
                }
            },
        }

        anon_client = APIClient()
        resp = anon_client.post(
            '/api/orders/webhook/',
            data=json.dumps(webhook_body),
            content_type='application/json',
            HTTP_X_RAZORPAY_SIGNATURE='valid_hook_sig',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        self.assertEqual(order.status, 'pending')

        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock - 2)

    @patch('razorpay.Client')
    def test_webhook_invalid_signature_rejected(self, mock_client_cls):
        """Webhook with invalid signature returns 400 and does nothing."""
        mock_client = MagicMock()
        mock_client.utility.verify_webhook_signature.side_effect = (
            razorpay.errors.SignatureVerificationError('Invalid webhook')
        )
        mock_client_cls.return_value = mock_client

        anon_client = APIClient()
        resp = anon_client.post(
            '/api/orders/webhook/',
            data=json.dumps({'event': 'payment.captured'}),
            content_type='application/json',
            HTTP_X_RAZORPAY_SIGNATURE='forged_sig',
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_checkout_expired_variant_rejected(self):
        """Expired variants cannot be checked out."""
        initial_stock = self.variant.stock
        self.variant.expiry_date = timezone.localdate() - timedelta(days=1)
        self.variant.save()

        resp = self.client.post('/api/orders/checkout/', self.checkout_payload)

        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Order.objects.count(), 0)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock)