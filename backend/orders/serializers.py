from rest_framework import serializers

from .models import Order, OrderItem
import re

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product_name', 'sku', 'price', 'quantity']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    is_expired = serializers.BooleanField(read_only=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'status',
            'total_amount',
            'is_discreet',
            'shipping_address',
            'full_name',
            'phone_number',
            'items',
            'created_at',
            'reservation_expires_at',
            'is_expired',
        ]


class CheckoutSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=100)
    phone_number = serializers.CharField(max_length=15)
    shipping_address = serializers.CharField(max_length=255)
    is_discreet = serializers.BooleanField(default=False)
     
    def validate_phone_number(self, value):
        value = value.strip()
        
        if not re.fullmatch(r'[6-9]\d{9}', value):
            raise serializers.ValidationError(
                "Enter a valid 10-digit mobile number.")
                
        if len(set(value)) == 1:
            raise serializers.ValidationError(
                "Enter a valid 10-digit mobile number."
            )
        return value


class VerifyPaymentSerializer(serializers.Serializer):
    razorpay_order_id = serializers.CharField(max_length=100)
    razorpay_payment_id = serializers.CharField(max_length=100)
    razorpay_signature = serializers.CharField(max_length=255)