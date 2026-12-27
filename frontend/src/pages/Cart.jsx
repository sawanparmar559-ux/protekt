import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import Alert from '../components/Alert';
import { errorMessage, money, packLabel } from '../format';

function Cart() {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!localStorage.getItem('access')) {
      navigate('/login');
      return;
    }

    api
      .get('/cart/')
      .then((res) => setCart(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('access');
          localStorage.removeItem('refresh');
          navigate('/login');
        } else {
          setError('Failed to load cart.');
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const changeQty = (item, newQty) => {
    if (newQty < 1) return;

    setBusyId(item.id);
    setError('');

    api
      .patch(`/cart/items/${item.id}/`, { quantity: newQty })
      .then((res) => setCart(res.data))
      .catch((err) =>
        setError(errorMessage(err.response?.data, 'Could not update quantity.'))
      )
      .finally(() => setBusyId(null));
  };

  const removeItem = (item) => {
    setBusyId(item.id);
    setError('');

    api
      .delete(`/cart/items/${item.id}/`)
      .then((res) => setCart(res.data))
      .catch(() => setError('Could not remove item.'))
      .finally(() => setBusyId(null));
  };

  if (loading) return <p className="py-10 text-muted">Loading cart...</p>;

  if (!cart) {
    return (
      <div className="py-10">
        <Alert>{error || 'Cart not found.'}</Alert>
        <Link to="/" className="relative z-10 inline-flex items-center gap-2">
          Back to products
        </Link>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-gold mx-auto w-fit text-3xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-muted">Add a pack and it will show up here.</p>
        <Link to="/" className="btn btn-primary mt-6">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="py-8">
      <h1 className="text-gold w-fit text-3xl font-bold">Your cart</h1>

      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <ul className="space-y-3">
          {cart.items.map((item) => (
            <li
              key={item.id}
              className="card flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div>
                <p className="font-semibold">{item.product_name}</p>
                <p className="text-sm text-muted">
                  {packLabel(item.product_variant.pack_size)} ·{' '}
                  {money(item.product_variant.price)} each
                </p>
                <button
                  onClick={() => removeItem(item)}
                  disabled={busyId === item.id}
                  className="mt-2 text-sm text-danger underline disabled:opacity-50"
                >
                  Remove
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-lg border border-line">
                  <button
                    onClick={() => changeQty(item, item.quantity - 1)}
                    disabled={busyId === item.id || item.quantity <= 1}
                    aria-label={`Decrease quantity of ${item.product_name}`}
                    className="px-3 py-1.5 text-lg disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="min-w-8 text-center text-sm font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => changeQty(item, item.quantity + 1)}
                    disabled={busyId === item.id}
                    aria-label={`Increase quantity of ${item.product_name}`}
                    className="px-3 py-1.5 text-lg disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
                <p className="w-24 text-right font-semibold">
                  {money(item.subtotal)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <aside className="card h-fit p-5">
          <h2 className="text-gold w-fit text-lg font-semibold">Order summary</h2>
          <div className="mt-4 flex justify-between text-sm text-muted">
            <span>Subtotal</span>
            <span>{money(cart.total)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-3 font-semibold">
            <span>Total</span>
            <span>{money(cart.total)}</span>
          </div>
          <button
            onClick={() => navigate('/checkout')}
            className="btn btn-primary mt-5 w-full"
          >
            Checkout
          </button>
        </aside>
      </div>
    </div>
  );
}

export default Cart;