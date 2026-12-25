from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.db import IntegrityError, transaction

from orders.models import OrderItem
from .models import Category, Product, Review
from .serializers import CategorySerializer, ProductSerializer, ReviewSerializer
from .services import summarize_reviews
from rest_framework.decorators import api_view , permission_classes
from rest_framework.response import Response
from django.core.cache import cache
# Create your views here.

class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    
class ProductListView(generics.ListAPIView):
    queryset = (
        Product.objects.filter(is_active=True)
        .select_related('category')
        .prefetch_related('variants')
        .annotate(
            avg_rating=Avg('reviews__rating'),
            review_count=Count('reviews'),
        )
    )
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['material', 'category__slug']
    search_fields = ['name', 'description']
    ordering_fields = ['created_at', 'name', 'avg_rating']
    
    
class ProductDetailView(generics.RetrieveAPIView):
    queryset = ( 
    Product.objects.filter(is_active=True)
    .select_related('category')
    .prefetch_related('variants') 
    .annotate(
        avg_rating=Avg('reviews__rating'),
        review_count=Count('reviews'),
    )  
    )
    serializer_class = ProductSerializer
    lookup_field = 'slug'
    permission_classes = [AllowAny]
    
class ProductReviewListCreate(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        return Review.objects.filter(product__slug=self.kwargs['slug'])

    def perform_create(self, serializer):
        product = get_object_or_404(Product, slug=self.kwargs['slug'], is_active=True)

        has_bought = OrderItem.objects.filter(
            order__user=self.request.user,
            order__status__in=['paid','shipped','delivered'],
            variant__product=product,
        ).exists()
        if not has_bought:
            raise PermissionDenied('Only verified buyers can review this product.')

        if Review.objects.filter(product=product,user=self.request.user).exists():
            raise ValidationError('You have already reviewed this product.')

        try:
            with transaction.atomic():
                serializer.save(product=product, user=self.request.user)
        except IntegrityError:
            raise ValidationError('You have already reviewed this product.')

        cache.delete(f"summary-{product.id}")
        
@api_view(['GET'])
@permission_classes([AllowAny])
def summarize_product_reviews(request, slug):
    product = get_object_or_404(Product, slug=slug, is_active=True)
    reviews = product.reviews.all()

    if not reviews.exists():
        return Response({'summary': 'No reviews available for this product yet.'})

    key = f"summary-{product.id}"
    summary = cache.get(key)
    
    if summary is None:
        summary = summarize_reviews(reviews)
        if summary is None:
            return Response({'summary': 'Summary is unavailable right now.'})
        cache.set(key, summary,60 * 60)
        
        
    return Response({'summary': summary})