from django.urls import path

from .views import CartView, CartItemAddView, CartItemDetailView

urlpatterns = [
    path('', CartView.as_view(), name='cart'),
    path('items/', CartItemAddView.as_view(), name='cart-item-add'),
    path('items/<int:pk>/', CartItemDetailView.as_view(), name='cart-item-detail'),
]