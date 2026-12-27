import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import Alert from '../components/Alert';
import { errorMessage, money } from '../format';
import { startPayment } from '../payment';

function Checkout() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    phone_number: '',
    shipping_address: '',
    is_discreet: false,
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('access')) {
      navigate('/login');
    }
  }, [navigate]);

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;

    setForm({
      ...form,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    api
      .post('/orders/checkout/', form)
      .then((res) => setOrder(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('access');
          localStorage.removeItem('refresh')
          navigate('/login');
          return;
        }
        setError(errorMessage(err.response?.data, 'Checkout failed.'));
      })
      .finally(() => setLoading(false));
  };

  const handlePay = () => {
    setError('');
    setPaying(true);

    startPayment({
      order,
      prefill: { name: form.full_name, contact: form.phone_number },
      onSuccess: (updated) => {
        setOrder(updated);
        setPaying(false);
      },
      onError: (msg) => setError(msg),
      onClose: () => setPaying(false),
    });
  };

  if (order) {
    const isPaid = order.status === 'paid';

    return (
      <div className="mx-auto max-w-md py-12">
        <div className="card p-6 text-center">
          <h1 className="text-gold mx-auto w-fit text-2xl font-bold">
            {isPaid ? 'Payment successful' : 'Order placed'}
          </h1>
          <p className="mt-2 text-muted">
            {order.items[0]?.product_name}
            {order.items.length > 1 && ` + ${order.items.length - 1} more`} · {money(order.total_amount)}
          </p>
          <p className="text-xs text-muted">Order #{order.id}</p>

          {!isPaid && (
            <p className="mt-1 text-sm text-muted">
              Your order is saved. Pay now to confirm it.
            </p>
          )}

          <div className="mt-5 text-left">
            {error && <Alert>{error}</Alert>}
          </div>

          {!isPaid && (
            <button
              onClick={handlePay}
              disabled={paying}
              className="btn btn-primary w-full"
            >
              {paying ? 'Processing...' : `Pay ${money(order.total_amount)}`}
            </button>
          )}

          <div className="mt-4 flex justify-center gap-4 text-sm">
            <Link to="/orders" className="text-brand underline">
              View orders
            </Link>
            <Link to="/" className="text-brand underline">
              Keep shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg py-10">
      <Link to="/cart" className="text-sm text-muted hover:text-ink">
        ← Back to cart
      </Link>

      <h1 className="text-gold mt-3 w-fit text-3xl font-bold">Checkout</h1>
      <p className="mt-1 text-muted">Where should we send your order?</p>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-4 p-6">
        {error && <Alert>{error}</Alert>}

        <div>
          <label htmlFor="full_name" className="label">
            Full name
          </label>
          <input
            id="full_name"
            name="full_name"
            className="input"
            value={form.full_name}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="phone_number" className="label">
            Mobile number
          </label>
          <input
            id="phone_number"
            name="phone_number"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            pattern="[6-9][0-9]{9}"
            title="Enter a valid 10-digit mobile number"
            className="input"
            value={form.phone_number}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="shipping_address" className="label">
            Shipping address
          </label>
          <input
            id="shipping_address"
            name="shipping_address"
            className="input"
            value={form.shipping_address}
            onChange={handleChange}
            required
          />
        </div>

        <label className="flex items-start gap-3 rounded-lg bg-brand-soft p-3 text-sm">
          <input
            type="checkbox"
            name="is_discreet"
            checked={form.is_discreet}
            onChange={handleChange}
            className="mt-0.5 size-4 accent-brand"
          />
          <span>
            <span className="font-semibold">Discreet packaging</span>
            <br />
            <span className="text-muted">
              Plain parcel with no product details on the outside.
            </span>
          </span>
        </label>

        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Placing order...' : 'Place order'}
        </button>
      </form>
    </div>
  );

}

export default Checkout;
