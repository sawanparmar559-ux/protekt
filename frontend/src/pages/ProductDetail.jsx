import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api';
import Alert from '../components/Alert';
import ProductImage from '../components/ProductImage';
import { errorMessage, materialLabel, money, packLabel } from '../format';

function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState({ key: null, product: null, reviews: [], error: '' });
  const [addingId, setAddingId] = useState(null);
  const [notice, setNotice] = useState(null); // { kind, text }
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewNotice, setReviewNotice] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSummary, setReviewSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryVersion, setSummaryVersion] = useState(0);

  useEffect(() => {
    let ignore = false;

    const fetchReviewSummary = async () => {
      setLoadingSummary(true);
      setReviewSummary(null);

      try {
        const res = await api.get(`/products/${slug}/review-summary/`);

        if (!ignore) {
          setReviewSummary(res.data.summary);
        }
      } catch {
        if (!ignore) {
          setReviewSummary(null);
        }
      } finally {
        if (!ignore) {
          setLoadingSummary(false);
        }
      }
    };

    fetchReviewSummary();

    return () => {
      ignore = true;
    };
  }, [slug, summaryVersion]);

  // Loading is derived: while the current slug has no result yet, we are loading.
  const loading = result.key !== slug;
  const product = result.product;
  const reviews = result.reviews;
  const error = result.error;
  const isLoggedIn = !!localStorage.getItem('access');

  useEffect(() => {
    let ignore = false;

    Promise.all([
      api.get(`/products/${slug}/`),
      api.get(`/products/${slug}/reviews/`).catch(() => ({ data: [] })),
    ])
      .then(([prodRes, revRes]) => {
        if (!ignore) {
          setResult({
            key: slug,
            product: prodRes.data,
            reviews: Array.isArray(revRes.data) ? revRes.data : [],
            error: '',
          });
        }
      })
      .catch((err) => {
        if (ignore) return;
        const message =
          err.response?.status === 404
            ? 'Product not found.'
            : 'Failed to load product.';
        setResult({ key: slug, product: null, reviews: [], error: message });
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

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewNotice(null);
    setSubmittingReview(true);

    try {
      const res = await api.post(`/products/${slug}/reviews/`, {
        rating: Number(rating),
        comment,
      });
      setResult((prev) => ({
        ...prev,
        reviews: [res.data, ...prev.reviews],
      }));
      setComment('');
      setRating(5);
      setSummaryVersion((v) => v + 1);
      setReviewNotice({ kind: 'success', text: 'Thanks for your review!' });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('access');
        localStorage.removeItem('refresh');
        navigate('/login');
        return;
      }
      setReviewNotice({
        kind: 'error',
        text: errorMessage(err.response?.data, 'Could not submit review.'),
      });
    } finally {
      setSubmittingReview(false);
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
          <h1 className="text-gold mt-1 w-fit text-3xl font-bold">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand">
              {materialLabel(product.material)}
            </span>
            {reviews.length > 0 && (
              <span className="text-sm text-muted">
                ★ {(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)}{' '}
                ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
              </span>
            )}
          </div>
          <p className="mt-4 max-w-prose text-muted">{product.description}</p>

          <h2 className="text-gold mt-8 w-fit text-lg font-semibold">Choose a pack</h2>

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
                      v.is_expired || v.stock === 0 ? 'text-danger' : 'text-muted'
                    }`}
                  >
                    {v.is_expired
                      ? 'Expired'
                      : v.stock === 0
                        ? 'Out of stock'
                        : v.stock <= 5
                          ? `Only ${v.stock} left`
                          : 'In stock'}
                  </p>
                </div>

                <button
                  onClick={() => handleAddToCart(v.id)}
                  disabled={v.is_expired || v.stock === 0 || addingId === v.id}
                  className="btn btn-primary"
                >
                  {addingId === v.id ? 'Adding...' : 'Add to cart'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="mt-12 border-t border-line pt-8" aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="text-gold w-fit text-2xl font-bold">
          Reviews
        </h2>

        {reviews.length > 0 && (loadingSummary || reviewSummary) && (
          <div className="card mt-4 p-4">
            <h3 className="text-sm font-semibold">AI Review Summary</h3>
            <p className="mt-1 text-sm text-muted">
              {loadingSummary ? 'Summarizing reviews...' : reviewSummary}
            </p>
          </div>
        )}

        {isLoggedIn ? (
          <form onSubmit={handleReviewSubmit} className="card mt-4 space-y-4 p-5">
            <h3 className="text-base font-semibold">Write a review</h3>
            {reviewNotice && (
              <Alert kind={reviewNotice.kind}>{reviewNotice.text}</Alert>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="review-rating" className="label mb-0">
                Rating
              </label>
              <select
                id="review-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="input w-auto"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {'★'.repeat(n)} ({n}/5)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="review-comment" className="label">
                Comment (optional)
              </label>
              <textarea
                id="review-comment"
                rows={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience..."
                className="input"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="btn btn-primary"
            >
              {submittingReview ? 'Submitting...' : 'Submit review'}
            </button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-muted">
            <Link to="/login" className="font-semibold text-brand underline">
              Log in
            </Link>{' '}
            to leave a review (verified buyers only).
          </p>
        )}

        <div className="mt-6 space-y-3">
          {reviews.length === 0 ? (
            <p className="text-muted">No reviews yet.</p>
          ) : (
            reviews.map((r) => (
              <article key={r.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{r.reviewer}</span>
                    <span className="text-sm text-brand" aria-label={`${r.rating} out of 5 stars`}>
                      {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                    </span>
                  </div>
                  <span className="text-xs text-muted">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
                {r.comment && <p className="mt-2 text-sm text-ink/90">{r.comment}</p>}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export default ProductDetail;
