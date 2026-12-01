from django.urls import path
from .views import (
    CategoryListView,
    ProductListView,
    ProductDetailView,
    ProductReviewListCreate,
)

# Ye urls.py file me humne endpoints define kiye hain: categories, products list,
# product detail, aur product ke reviews. Ye sab views me defined classes se jude hain.
urlpatterns = [
    path('categories/', CategoryListView.as_view(), name='category-list'),
    path('', ProductListView.as_view(), name='product-list'),
    path('<slug:slug>/reviews/', ProductReviewListCreate.as_view(), name='product-reviews'),
    path('<slug:slug>/', ProductDetailView.as_view(), name='product-detail'),
]