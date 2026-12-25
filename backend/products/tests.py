from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from orders.models import Order, OrderItem
from products.models import Category, Product, ProductVariant, Review

User = get_user_model()


class ProductReviewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='buyer',
            email='buyer@example.com',
            password='Password123!',
        )
        self.client.force_authenticate(user=self.user)

        self.category = Category.objects.create(name='Wellness', slug='wellness')
        self.product = Product.objects.create(
            category=self.category,
            name='Test Product',
            slug='test-product',
            description='Test description.',
            material='latex',
            is_active=True,
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            pack_size=3,
            price=Decimal('199.00'),
            stock=10,
            sku='REV-3PK',
        )
        self.url = f'/api/products/{self.product.slug}/reviews/'

    def _create_paid_order(self):
        order = Order.objects.create(
            user=self.user,
            status='paid',
            total_amount=Decimal('199.00'),
            shipping_address='123 Test St',
            full_name='Buyer',
            phone_number='9876543210',
        )
        OrderItem.objects.create(
            order=order,
            variant=self.variant,
            product_name=self.product.name,
            sku=self.variant.sku,
            price=self.variant.price,
            quantity=1,
        )
        return order

    def test_verified_buyer_can_review_once(self):
        self._create_paid_order()

        resp = self.client.post(self.url, {'rating': 5, 'comment': 'Great!'})
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Review.objects.count(), 1)

        dup = self.client.post(self.url, {'rating': 4, 'comment': 'Again'})
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Review.objects.count(), 1)

    def test_unverified_user_cannot_review(self):
        resp = self.client.post(self.url, {'rating': 5, 'comment': 'Nope'})
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(Review.objects.count(), 0)

    @patch('products.serializers.ReviewSerializer.save')
    def test_integrity_error_returns_400_instead_of_500(self, mock_save):
        self._create_paid_order()
        mock_save.side_effect = IntegrityError('duplicate key')

        resp = self.client.post(self.url, {'rating': 5, 'comment': 'Race'})
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(mock_save.call_count, 1)

    @patch('products.views.summarize_reviews')
    def test_new_review_invalidates_summary_cache(self, mock_summarize):
        cache.clear()
        self.addCleanup(cache.clear)

        other_user = User.objects.create_user(
            username='other',
            email='other@example.com',
            password='Password123!',
        )
        Review.objects.create(
            product=self.product,
            user=other_user,
            rating=4,
            comment='Good quality.',
        )
        self._create_paid_order()

        summary_url = f'/api/products/{self.product.slug}/review-summary/'
        mock_summarize.side_effect = ['First summary.', 'Updated summary.']

        first = self.client.get(summary_url)
        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(first.data['summary'], 'First summary.')
        self.assertEqual(mock_summarize.call_count, 1)

        cached = self.client.get(summary_url)
        self.assertEqual(cached.status_code, status.HTTP_200_OK)
        self.assertEqual(cached.data['summary'], 'First summary.')
        self.assertEqual(mock_summarize.call_count, 1)

        created = self.client.post(self.url, {'rating': 5, 'comment': 'Even better!'})
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)

        refreshed = self.client.get(summary_url)
        self.assertEqual(refreshed.status_code, status.HTTP_200_OK)
        self.assertEqual(refreshed.data['summary'], 'Updated summary.')
        self.assertEqual(mock_summarize.call_count, 2)
