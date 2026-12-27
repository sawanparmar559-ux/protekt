import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import Alert from '../components/Alert';
import {errorMessage, money } from '../format';
import { startPayment } from '../payment';

const STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-900',
  paid: 'bg-ok-soft text-ok',
  shipped: 'bg-brand-soft text-brand',
  delivered: 'bg-ok-soft text-ok',
  cancelled: 'bg-danger-soft text-danger',
};

function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payingId, setPayingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem('access')) {
      navigate('/login');
      return;
    }

    api
      .get('/orders/')
      .then((res) => setOrders(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('access');
          localStorage.removeItem('refresh');
          navigate('/login');
        } else {
          setError('Failed to load orders.');
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const handlePay = (order) => {
    setError('');
    setPayingId(order.id);

    startPayment({
      order,
      prefill: { name: order.full_name, contact: order.phone_number },
      onSuccess: (updated) => {
        setOrders((prev) =>
          prev.map((o) => (o.id === updated.id ? updated : o))
        );
        setPayingId(null);
      },
      onError: (msg) => setError(msg),
      onClose: () => setPayingId(null),
    });
  };

   const handleCancel = async (order) => {
    const confirmed = window.confirm (`Are you sure you want to cancel Order #${order.id}?`); if (!confirmed) return;

      setError('');
      setCancellingId(order.id);

      try { const response = await api.post(`/orders/${order.id}/cancel/`); setOrders((prev) => prev.map((o) => o.id === order.id ? response.data : o)); }
      catch (err) { setError(errorMessage(err.response?.data,'Failed to cancel order.')); }
      finally { setCancellingId(null); }
    };
    
  if (loading) return <p className="py-10 text-muted">Loading orders...</p>;

  return (
    <div className="py-8">
      <h1 className="text-gold w-fit text-3xl font-bold">Your orders</h1>

      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {!error && orders.length === 0 && (
        <div className="py-12 text-center">
          <p className="text-muted">You have no orders yet.</p>
          <Link to="/" className="btn btn-primary mt-4">
            Browse products
          </Link>
        </div>
      )}

      <ul className="mt-6 space-y-4">
        {orders.map((order) => (
          <li key={order.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">Order #{order.id}</p>
                <p className="text-sm text-muted">
                  {new Date(order.created_at).toLocaleString()}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[order.status] || 'bg-paper text-muted'
                  }`}
              >
                {order.status}
              </span>
            </div>

            <ul className="mt-3 space-y-1 text-sm">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between">
                  <span>
                    {item.product_name} × {item.quantity}
                  </span>
                  <span className="text-muted">
                    {money(Number(item.price) * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <p className="font-semibold">
                Total {money(order.total_amount)}
                {order.is_discreet && (
                  <span className="ml-2 text-xs font-normal text-muted">
                    Discreet packaging
                  </span>
                )}
              </p>


              <div className="flex flex-wrap gap-2">
                {order.status === 'pending' && (
                  <button
                    onClick={() => handlePay(order)}
                    disabled={
                      payingId === order.id ||
                      cancellingId === order.id
                    }
                    className="btn btn-primary"
                  >
                    {payingId === order.id ? 'Processing...' : 'Pay now'}
                  </button>
                )}

                {order.status === 'pending' && (
                  <button
                    onClick={() => handleCancel(order)}
                    disabled={
                      payingId === order.id ||
                      cancellingId === order.id
                    }
                    className="btn border border-danger text-danger hover:bg-danger-soft"
                  >
                    {cancellingId === order.id
                      ? 'Cancelling...'
                      : 'Cancel Order'}
                  </button>
                )}
              </div>

            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Orders;
