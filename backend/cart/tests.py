from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from cart.models import CartItem
from products.models import Category, Product, ProductVariant

User = get_user_model()


class CartTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='cartuser',
            email='cartuser@example.com',
            password='Password123!',
        )
        self.client.force_authenticate(user=self.user)

        self.category = Category.objects.create(name='Wellness', slug='wellness')
        self.product = Product.objects.create(
            category=self.category,
            name='Classic Pack',
            slug='classic-pack',
            description='Everyday pack.',
            material='latex',
            is_active=True,
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            pack_size=3,
            price=Decimal('150.00'),
            stock=5,
            sku='CART-3PK',
        )

    def test_add_increment_and_remove_item(self):
        resp = self.client.post(
            '/api/cart/items/',
            {'variant_id': self.variant.id, 'quantity': 2},
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(resp.data['total']), Decimal('300.00'))

        resp2 = self.client.post(
            '/api/cart/items/',
            {'variant_id': self.variant.id, 'quantity': 1},
        )
        self.assertEqual(resp2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(resp2.data['total']), Decimal('450.00'))
        item_id = resp2.data['items'][0]['id']

        patch_resp = self.client.patch(
            f'/api/cart/items/{item_id}/',
            {'quantity': 4},
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(patch_resp.data['total']), Decimal('600.00'))

        del_resp = self.client.delete(f'/api/cart/items/{item_id}/')
        self.assertEqual(del_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(del_resp.data['items']), 0)
        self.assertEqual(CartItem.objects.count(), 0)

    def test_add_exceeding_stock_rejected(self):
        resp = self.client.post(
            '/api/cart/items/',
            {'variant_id': self.variant.id, 'quantity': 6},
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(CartItem.objects.count(), 0)

    def test_add_expired_variant_rejected(self):
        self.variant.expiry_date = timezone.localdate() - timedelta(days=1)
        self.variant.save()

        resp = self.client.post(
            '/api/cart/items/',
            {'variant_id': self.variant.id, 'quantity': 1},
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(CartItem.objects.count(), 0)

    def test_add_inactive_product_rejected(self):
        self.product.is_active = False
        self.product.save()

        resp = self.client.post(
            '/api/cart/items/',
            {'variant_id': self.variant.id, 'quantity': 1},
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(CartItem.objects.count(), 0)

    def test_unauthenticated_cart_rejected(self):
        anon = APIClient()
        resp = anon.get('/api/cart/')
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)
