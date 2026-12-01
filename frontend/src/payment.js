import api from './api';

export function startPayment({ order, prefill, onSuccess, onError, onClose }) {
  if (!window.Razorpay) {
    onError('Payment script failed to load. Please refresh the page.');
    onClose();
    return;
  }

  api
    .post(`/orders/${order.id}/pay/`)
    .then((res) => {
      const p = res.data;

      const options = {
        key: p.key_id,
        amount: p.amount,
        currency: p.currency,
        order_id: p.razorpay_order_id,
        name: 'Protekt',
        description: `Order #${order.id}`,
        prefill,
        handler: (response) => {
          api
            .post(`/orders/${order.id}/verify/`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            .then((r) => onSuccess(r.data))
            .catch((err) => {
              const data = err.response?.data;
              onError(
                Array.isArray(data)
                  ? data[0]
                  : `Payment received but could not be confirmed. Please contact support with Order #${order.id}.`
              );
              onClose();
            });
        },
        modal: {
          ondismiss: () => onClose(),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (response) => {
        onError(response.error?.description || 'Payment failed.');
        onClose();
      });
      rzp.open();
    })
    .catch((err) => {
      const data = err.response?.data;
      onError(Array.isArray(data) ? data[0] : 'Could not start payment.');
      onClose();
    });
}