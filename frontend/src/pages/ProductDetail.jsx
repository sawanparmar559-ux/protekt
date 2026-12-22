import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api';
import Alert from '../components/Alert';
import ProductImage from '../components/ProductImage';
import { errorMessage, materialLabel, money, packLabel } from '../format';

function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState({ key: null, product: null, error: '' });
  const [addingId, setAddingId] = useState(null);
  const [notice, setNotice] = useState(null); // { kind, text }

  // Loading is derived: while the current slug has no result yet, we are loading.
  const loading = result.key !== slug;
  const product = result.product;
  const error = result.error;

  useEffect(() => {
    let ignore = false;

    api
      .get(`/products/${slug}/`)
      .then((res) => {
        if (!ignore) setResult({ key: slug, product: res.data, error: '' });
      })
      .catch((err) => {
        if (ignore) return;
        const message =
          err.response?.status === 404
            ? 'Product not found.'
            : 'Failed to load product.';
        setResult({ key: slug, product: null, error: message });
      });

    return () => {
      ignore = true;
    };
  }, [slug]);

  
  const handleAddToCart = async (variantId) => {
    if (!localStorage.getItem('access')) {
      navigate('/login');
      return;
    }

    setAddingId(variantId);
    setNotice(null);

    try {
      await api.post('/cart/items/', { variant_id: variantId, quantity: 1 });
      setNotice({ kind: 'success', text: 'Added to cart.' });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('access');
        localStorage.removeItem('refresh');
        navigate('/login');
        return;
      }
      setNotice({
        kind: 'error',
        text: errorMessage(err.response?.data, 'Could not add to cart.'),
      });
    } finally {
      setAddingId(null);
    }
  };

  if (loading) return <p className="py-10 text-muted">Loading product...</p>;

  if (error) {
    return (
      <div className="py-10">
        <Alert>{error}</Alert>
        <Link to="/" className="text-brand underline">
          Back to products
        </Link>
      </div>
    );
  }

  return (
    <div className="py-8">
      <Link to="/" className="text-sm text-muted hover:text-ink">
        ← All products
      </Link>

      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <ProductImage
          src={product.image}
          alt={product.name}
          className="aspect-square w-full rounded-xl"
        />

        <div>
          <p className="text-sm text-muted">{product.category?.name}</p>
          <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
          <p className="mt-2 inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand">
            {materialLabel(product.material)}
          </p>
          <p className="mt-4 max-w-prose text-muted">{product.description}</p>

          <h2 className="mt-8 text-lg font-semibold">Choose a pack</h2>

          {notice && (
            <div className="mt-3">
              <Alert kind={notice.kind}>
                {notice.text}{' '}
                {notice.kind === 'success' && (
                  <Link to="/cart" className="font-semibold underline">
                    View cart
                  </Link>
                )}
              </Alert>
            </div>
          )}

          <div className="mt-3 space-y-3">
            {product.variants.length === 0 && (
              <p className="text-muted">No packs available right now.</p>
            )}

            {product.variants.map((v) => (
              <div
                key={v.id}
                className="card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-semibold">{packLabel(v.pack_size)}</p>
                  <p className="text-xs text-muted">
                    SKU {v.sku}
                    {v.expiry_date && ` · Expires ${v.expiry_date}`}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-semibold">{money(v.price)}</p>
                  <p
                    className={`text-xs ${
                      v.stock === 0 ? 'text-danger' : 'text-muted'
                    }`}
                  >
                    {v.stock === 0
                      ? 'Out of stock'
                      : v.stock <= 5
                        ? `Only ${v.stock} left`
                        : 'In stock'}
                  </p>
                </div>

                <button
                  onClick={() => handleAddToCart(v.id)}
                  disabled={v.stock === 0 || addingId === v.id}
                  className="btn btn-primary"
                >
                  {addingId === v.id ? 'Adding...' : 'Add to cart'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;
