from rest_framework import serializers
from .models import Review, Category, Product, ProductVariant

# serializer ka kam ye hota hai ki hum apne models ko JSON format me convert kar sakein taki wo API ke through easily transfer ho sakein. Yahan pe humne teen serializers banaye hain: CategorySerializer, ProductVariantSerializer, aur ProductSerializer.
class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ('id', 'name', 'slug')


class ProductVariantSerializer(serializers.ModelSerializer):
    is_expired = serializers.BooleanField(read_only=True)
    class Meta:
        model = ProductVariant
        fields = ('id', 'pack_size', 'price', 'stock', 'sku', 'expiry_date', 'is_expired')


class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    avg_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)
   
    class Meta:
        model = Product
        fields = (
            'id',
            'name',
            'slug',
            'description',
            'image',
            'material',
            'category',
            'variants',
            'avg_rating',
            'review_count',
            'created_at',
        )
class ReviewSerializer(serializers.ModelSerializer):
    reviewer = serializers.SerializerMethodField()
    
    class Meta:
        model = Review
        fields = ['id', 'rating', 'comment', 'created_at', 'reviewer']
        read_only_fields = ['id', 'created_at', 'reviewer']

    def get_reviewer(self, obj):
        # Privacy: is store pe poora naam kabhi mat dikhao
        return 'Verified buyer'

    def validate_comment(self, value):
        return value.strip()