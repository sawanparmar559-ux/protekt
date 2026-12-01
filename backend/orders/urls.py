from django.urls import path

from .views import (
    CheckoutView,
    OrderListView,
    OrderDetailView,
    CreatePaymentView,
    VerifyPaymentView,
    CancelOrderView,
    RazorpayWebhookView,
)

urlpatterns = [
    path('', OrderListView.as_view(), name='order-list'),
    path('checkout/', CheckoutView.as_view(), name='checkout'),
    path('webhook/', RazorpayWebhookView.as_view(), name='razorpay-webhook'),
    path('<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
    path('<int:pk>/pay/', CreatePaymentView.as_view(), name='order-pay'),
    path('<int:pk>/verify/', VerifyPaymentView.as_view(), name='order-verify'),
    path('<int:pk>/cancel/', CancelOrderView.as_view(), name='order-cancel'),
]