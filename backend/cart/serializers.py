from decimal import Decimal

from rest_framework import serializers

from products.models import ProductVariant
from products.serializers import ProductVariantSerializer

from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product_variant = ProductVariantSerializer(read_only=True)
    variant_id = serializers.PrimaryKeyRelatedField(
        queryset=ProductVariant.objects.all(),
        source='product_variant',
        write_only=True,
    )
    product_name = serializers.CharField(
        source='product_variant.product.name',
        read_only=True,
    )
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            'id',
            'variant_id',
            'product_variant',
            'product_name',
            'quantity',
            'subtotal',
        ]

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("Quantity must be at least 1.")
        return value

    def get_subtotal(self, obj):
        return obj.quantity * obj.product_variant.price


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'items', 'total', 'updated_at']

    def get_total(self, obj):
        return sum(
            (item.quantity * item.product_variant.price for item in obj.items.all()),
            Decimal('0.00'),
        )