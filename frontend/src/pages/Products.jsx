import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { materialLabel, money } from '../format';

/* ─────────────────────────────────────────
   3-D condom illustration (pure SVG)
───────────────────────────────────────── */
const CONDOM_PALETTES = [
  { body: '#5fa8a0', tip: '#7fc0b8', shine: '#c9ebe6', shadow: '#2f6560', wrap: '#f2d9a6' },
  { body: '#6f9fd1', tip: '#8db6e0', shine: '#d3e5f7', shadow: '#35618f', wrap: '#f4c7b8' },
  { body: '#9a8cc9', tip: '#b3a7da', shine: '#e2dcf3', shadow: '#5a4d8a', wrap: '#f2d9a6' },
  { body: '#ace7ba', tip: '#9cc5a6', shine: '#d6ebdb', shadow: '#3f6b4a', wrap: '#f4d6b0' },
  { body: '#d9a679', tip: '#e6bd96', shine: '#f6e2cf', shadow: '#8a5a35', wrap: '#8fb8c4' },
];

function Condom3D({ index = 0, soldOut = false }) {
  const p = CONDOM_PALETTES[index % CONDOM_PALETTES.length];
  const id = `cg-${index}`;
  return (
    <svg
      viewBox="0 0 120 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ filter: soldOut ? 'grayscale(0.7) opacity(0.5)' : 'none' }}
      className="h-full w-full"
    >
      <defs>
        <linearGradient id={`${id}-body`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={p.shadow} />
          <stop offset="28%" stopColor={p.body} />
          <stop offset="55%" stopColor={p.shine} stopOpacity="0.9" />
          <stop offset="75%" stopColor={p.body} />
          <stop offset="100%" stopColor={p.shadow} />
        </linearGradient>
        <linearGradient id={`${id}-tip`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={p.shadow} />
          <stop offset="35%" stopColor={p.tip} />
          <stop offset="60%" stopColor={p.shine} stopOpacity="0.8" />
          <stop offset="100%" stopColor={p.shadow} />
        </linearGradient>
        <linearGradient id={`${id}-wrap`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.wrap} />
          <stop offset="100%" stopColor={p.body} />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="3" dy="6" stdDeviation="4" floodColor={p.shadow} floodOpacity="0.6" />
        </filter>
      </defs>

      {/* Wrapper / packet at bottom */}
      <rect x="30" y="155" width="60" height="38" rx="6"
        fill={`url(#${id}-wrap)`}
        filter={`url(#${id}-shadow)`}
        stroke={p.wrap} strokeWidth="0.8" strokeOpacity="0.4"
      />
      <rect x="35" y="160" width="20" height="8" rx="3" fill="white" fillOpacity="0.18" />
      <line x1="30" y1="170" x2="90" y2="170" stroke="white" strokeWidth="0.6" strokeOpacity="0.2" />
      <line x1="30" y1="177" x2="90" y2="177" stroke="white" strokeWidth="0.4" strokeOpacity="0.15" />
      <circle cx="75" cy="167" r="4" fill="white" fillOpacity="0.25" />

      {/* Shaft */}
      <g filter={`url(#${id}-shadow)`}>
        <rect x="42" y="55" width="36" height="105" rx="18" fill={`url(#${id}-body)`} />
        <ellipse cx="60" cy="155" rx="18" ry="5" fill={p.shadow} fillOpacity="0.5" />
        <ellipse cx="60" cy="155" rx="16" ry="3.5" fill={p.body} fillOpacity="0.6" />
        <rect x="50" y="65" width="8" height="85" rx="4" fill="white" fillOpacity="0.18" />
        {[85, 100, 115, 130].map((y) => (
          <ellipse key={y} cx="60" cy={y} rx="17" ry="1.5" fill={p.shadow} fillOpacity="0.2" />
        ))}
      </g>

      {/* Tip */}
      <g filter={`url(#${id}-shadow)`}>
        <ellipse cx="60" cy="58" rx="18" ry="10" fill={`url(#${id}-tip)`} />
        <path d="M 52,58 Q 60,20 68,58" fill={`url(#${id}-tip)`} />
        <ellipse cx="55" cy="42" rx="4" ry="7" fill="white" fillOpacity="0.22" />
        <ellipse cx="60" cy="22" rx="5" ry="3" fill={p.shine} fillOpacity="0.6" />
      </g>

      {/* Floor shadow */}
      <ellipse cx="60" cy="192" rx="22" ry="4" fill="black" fillOpacity="0.25" />
    </svg>
  );
}

/* ─────────────────────────────────────────
   Package box illustration (hero)
───────────────────────────────────────── */
function PlainBox({ slotRef }) {
  const anchorRef = useRef(null)
  const boxRef = useRef(null);
  const labelRef = useRef(null)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    let raf = 0;
    const update = () => {
      const anchor = anchorRef.current;
      const slot = slotRef.current;
      const box = boxRef.current;
      if (!anchor || !slot || !box) return;

      const a = anchor.getBoundingClientRect(); // anchor transform nahi hota, to ye box ki original jagah hai
      const s = slot.getBoundingClientRect();
      if (a.width === 0) return;
      const sy = window.scrollY;

      // dono ke centers (page coordinates mein)
      const aCx = a.left + a.width / 2;
      const aCy = a.top + sy + a.height / 2;
      const sCx = s.left + s.width / 2;
      const sCy = s.top + sy + s.height / 2;

      // jab slot screen ke ~60% height pe aaye, tab animation complete
      const end = Math.max(1, sCy - window.innerHeight * 0.6);
      const p = Math.min(1, Math.max(0, sy / end));

      const dx = (sCx - aCx) * p;
      const dy = (sCy - aCy) * p;
      const scale = 1 + (s.width / a.width - 1) * p;
      const rotate = Math.sin(p * Math.PI) * -6; // beech mein tilt, end mein seedha


      box.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rotate}deg) scale(${scale})`;
      if (labelRef.current) {
        labelRef.current.style.opacity = String(Math.max(0, 1 - p * 2.5));
      }

    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [slotRef]);
  return (
    <div
      ref={anchorRef}
      aria-hidden="true"
      className="relative w-[96px] shrink-0 md:w-[170px]"
    >
      <div
        ref={boxRef}
        className="pointer-events-none relative z-20 will-change-transform"
      >
        <div className="absolute -inset-2 rounded-2xl bg-amber-200/20 blur-xl md:-inset-3 md:rounded-3xl md:blur-2xl" />
        <div className="relative aspect-[4/3] rounded-lg bg-gradient-to-br from-[#CFA573] to-[#A97C4E] shadow-2xl ring-1 ring-amber-900/20 md:rounded-xl">
          <div className="absolute inset-x-0 top-0 h-3 rounded-t-lg bg-[#8F6A42]/50 backdrop-blur-sm md:h-5 md:rounded-t-xl" />
          {/* bich wali patti */}
          <div className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-[#E8D3A8]/45 md:w-5" />
          <div className="absolute -top-1 left-1/2 h-2.5 w-6 -translate-x-1/2 rounded-sm bg-[#E8D3A8]/50 backdrop-blur-sm md:-top-1.5 md:h-3.5 md:w-10" />
          <div
            ref={labelRef}
            className="absolute bottom-1.5 left-1.5 rounded-md bg-[#3b2a18]/75 px-1.5 py-0.5 text-[7px] leading-tight text-white shadow-md backdrop-blur-sm ring-1 ring-white/10 md:bottom-2.5 md:left-2.5 md:rounded-lg md:px-2 md:py-1 md:text-[10px]"
          >
            <p className="font-semibold text-white">Personal care item</p>
            <p className="text-amber-200">1 parcel · discreet</p>
          </div>
        </div>
      </div>
    </div>
  );
}
/* ─────────────────────────────────────────
   Image fallback (soft mint)
───────────────────────────────────────── */
function DarkProductImage({ src, alt, className = '', condomIndex = 0, soldOut = false }) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`object-cover ${className} ${soldOut ? 'opacity-50' : ''}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`${alt} (no photo yet)`}
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#E6F1EE] to-[#CFE5E0] ${className}`}
    >
      <div className="absolute inset-0 bg-white/30" />
      <div className="relative h-3/4 w-1/2">
        <Condom3D index={condomIndex} soldOut={soldOut} />
      </div>
    </div>
  );
}

function Swimmer({ top, delay, duration, size }) {
  return (
    <svg
      viewBox="0 0 40 16"
      aria-hidden="true"
      style={{ top, width: size, animationDelay: delay, animationDuration: duration }}
      className="swimmer pointer-events-none absolute left-0 opacity-0"
    >
      {/* head on the right, tail trailing behind */}
      <circle cx="32" cy="8" r="5" fill="white" fillOpacity="0.85" />
      <path
        d="M27 8 Q 21 2, 15 8 T 3 8"
        fill="none"
        stroke="white"
        strokeOpacity="0.85"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ShopButton() {
  return (
    <a
      href="#catalog"
      className="shop-btn group relative inline-flex items-center gap-2 overflow-hidden rounded-md bg-ink-dark px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-ink-dark/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-action-dark hover:shadow-xl active:translate-y-0"
    >
      <Swimmer top="2px" size="28px" delay="0s" duration="2.2s" />
      <Swimmer top="14px" size="22px" delay="0.5s" duration="2.6s" />
      <Swimmer top="24px" size="26px" delay="1.1s" duration="2.4s" />

      <span className="relative z-10 inline-flex items-center gap-2">
        Shop now
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
      </span>
    </a>
  );
}
/* ─────────────────────────────────────────
   Main Products page
───────────────────────────────────────── */
function Products() {

  const [result, setResult] = useState({ key: null, products: [], error: '' });
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [material, setMaterial] = useState('');
  const [category, setCategory] = useState('');
  const slotRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Loading is derived: results belong to a query key, and while the
  // current key has no result yet, we are loading.
  const key = `${debouncedSearch}|${material}|${category}`;
  const loading = result.key !== key;
  const products = result.products;
  const error = result.error;

  useEffect(() => {
    api.get('/products/categories/')
      .then((res) => setCategories(res.data))
      .catch(() => { });
  }, []);

  useEffect(() => {
    let ignore = false;

    api.get('/products/', { params: { search: debouncedSearch, material, category__slug: category } })
      .then((res) => {
        if (!ignore) setResult({ key, products: res.data, error: '' });
      })
      .catch(() => {
        if (!ignore) setResult({ key, products: [], error: 'Failed to load products.' });
      });

    return () => {
      ignore = true;
    };
  }, [key, debouncedSearch, material, category]);

  const startingPrice = (variants) => {
    if (!variants || variants.length === 0) return null;
    return Math.min(...variants.map((v) => Number(v.price)));
  };

  return (
    <div className="space-y-3 bg-[#EBD5D3] px-3 py-3 text-ink-dark md:space-y-4 md:px-6 md:py-4">

      {/* HERO */}
      <section className="relative z-10 overflow-x-clip rounded-2xl bg-[#EBD5D3] px-4 py-8 md:py-20">

        <div className="relative z-10 mx-auto flex max-w-6xl flex-col-reverse gap-5 md:grid md:grid-cols-[1.3fr_1fr] md:items-center md:gap-10">
          <div>
            <span className="border-gold inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-wide text-ink-dark uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-ink-dark" />
              100% discreet packaging
            </span>
            <h1 className="text-gold mt-4 w-fit text-3xl font-bold leading-tight sm:text-4xl md:mt-5 md:text-5xl lg:text-6xl">
              Shop in{' '}
              <span className="underline decoration-[#96690A]/50 underline-offset-4">
                private.
              </span>
              <br />Ship in a plain box.
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-dark/80 sm:text-base md:mt-5">
              Condoms and sexual wellness essentials. Choose discreet packaging
              at checkout — nothing on the outside says what's inside.
            </p>

            <div className="mt-6 flex flex-wrap gap-3 md:mt-8">
           <ShopButton />
<a
  href="#catalog"
  className="inline-flex items-center gap-2 rounded-md border border-ink-dark/20 bg-control px-5 py-2.5 text-sm font-semibold text-ink-dark shadow-lg shadow-ink-dark/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-control/85 hover:shadow-xl active:translate-y-0"
>
  View all products
</a>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-dark/80 md:mt-8 md:gap-5">
              {['Plain box delivery', 'No branding outside', 'Secure checkout', 'FDA approved'].map((b) => (
                <span key={b} className="flex items-center gap-1.5">
                  <svg className="h-3.5 w-3.5 shrink-0 text-ink-dark" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  {b}
                </span>
              ))}
            </div>
          </div>

          <div className="flex h-[150px] w-[150px] shrink-0 items-center justify-center self-end rounded-full bg-[#5A949E] shadow-xl shadow-ink-dark/30 md:h-[260px] md:w-[260px] md:self-auto md:justify-self-center">
            <PlainBox slotRef={slotRef} />
          </div>
        </div>
      </section>

      {/* CATALOG */}
      <section
        id="catalog"
        aria-labelledby="catalog-title"
        className="relative overflow-hidden rounded-2xl bg-[#EBD5D3] px-3 pb-14 pt-8 sm:px-4 md:pb-20 md:pt-14"
      >
        <div aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-72 w-72 rounded-full bg-white/30 blur-3xl" />

        <div className="relative mx-auto max-w-6xl">

          {/* Heading row */}
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-ink-dark/75">Our collection</p>
              <div className="mt-1 flex items-center gap-2">
                <h2 id="catalog-title" className="relative z-10 inline-flex items-center gap-2">
                  All products
                </h2>
                {/* box yahan land karega */}
                <div ref={slotRef} aria-hidden="true" className="h-9 w-12 shrink-0" />
              </div>
            </div>
            <span className="text-sm font-medium text-ink-dark/75">{products.length} items</span>
          </div>

          <div className="mt-4 h-px w-full bg-gradient-to-r from-ink-dark/25 via-ink-dark/10 to-transparent" />

          {/* Filters */}
          <div className="mt-5 flex items-center gap-1.5 sm:mt-6 sm:gap-3">
            <div className="min-w-0 flex-1">
              <label htmlFor="search" className="sr-only">Search products</label>
              <div className="relative">
                <svg className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-dark/70 sm:left-3 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
                </svg>
                <input
                  id="search"
                  className="w-full rounded-lg border border-ink-dark/15 bg-white py-2 pl-7 pr-2 text-xs text-ink-dark shadow-md shadow-ink-dark/15 placeholder:text-ink-dark/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-dark/40 sm:py-2.5 sm:pl-9 sm:pr-3 sm:text-sm"
                  placeholder="Search products…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="shrink-0">
              <label htmlFor="material" className="sr-only">Material</label>
              <select
                id="material"
                className="max-w-[96px] rounded-lg border border-ink-dark/15 bg-white px-1.5 py-2 text-xs text-ink-dark shadow-md shadow-ink-dark/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-dark/40 sm:max-w-none sm:px-2.5 sm:py-2.5 sm:text-sm"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
              >
                <option value="">All materials</option>
                <option value="latex">Latex</option>
                <option value="non_latex">Non-latex</option>
              </select>
            </div>

            <div className="shrink-0">
              <label htmlFor="category" className="sr-only">Category</label>
              <select
                id="category"
                className="max-w-[104px] rounded-lg border border-ink-dark/15 bg-white px-1.5 py-2 text-xs text-ink-dark shadow-md shadow-ink-dark/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-dark/40 sm:max-w-none sm:px-3 sm:py-2.5 sm:text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Product grid */}
          <div className="mt-6 sm:mt-8">
            {loading && <p className="text-ink-dark/75">Loading products…</p>}
            {error && (
              <p className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
            )}
            {!loading && !error && products.length === 0 && (
              <p className="text-ink-dark/75">No products match your filters.</p>
            )}

            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
              {products.map((p, i) => {
                const price = startingPrice(p.variants);
                const soldOut = p.variants.length > 0 && p.variants.every((v) => v.stock === 0);
                return (
                  <Link
                    key={p.id}
                    to={`/products/${p.slug}`}
                    className="group relative overflow-hidden rounded-2xl border border-ink-dark/15 bg-white shadow-lg shadow-ink-dark/20 transition-all duration-300 hover:-translate-y-1 hover:border-ink-dark/35 hover:shadow-xl hover:shadow-ink-dark/30 focus-visible:outline-2 focus-visible:outline-ink-dark"
                  >
                    <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-mint/0 to-footer/0 opacity-0 transition-opacity duration-300 group-hover:from-mint/15 group-hover:to-footer/15 group-hover:opacity-100" />

                    <div className="relative aspect-square w-full overflow-hidden rounded-t-2xl">
                      <DarkProductImage
                        src={p.image}
                        alt={p.name}
                        className="aspect-square w-full"
                        condomIndex={i}
                        soldOut={soldOut}
                      />
                      {soldOut && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/50">
                          <span className="rounded-full bg-ink-dark/90 px-3 py-1 text-xs font-semibold text-white ring-1 ring-ink-dark/20">
                            Out of stock
                          </span>
                        </div>
                      )}
                      <span className="absolute right-2 top-2 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-ink-dark ring-1 ring-ink-dark/15 backdrop-blur-sm sm:right-3 sm:top-3 sm:px-2.5 sm:text-xs">
                        {materialLabel(p.material)}
                      </span>
                    </div>

                    <div className="p-2.5 sm:p-4">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-ink-dark/70 sm:text-[11px]">
                        {p.category?.name}
                      </p>
                      <h3 className="mt-1 text-sm font-semibold text-ink-dark transition-colors group-hover:text-ink-dark/75 sm:text-base">
                        {p.name}
                      </h3>

                      <div className="mt-2.5 flex items-center justify-between border-t border-ink-dark/10 pt-2.5 sm:mt-3 sm:pt-3">
                        <span className="text-xs font-bold text-ink-dark sm:text-sm">
                          {soldOut
                            ? '—'
                            : price !== null
                              ? `From ${money(price)}`
                              : 'Unavailable'}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-ink-dark/65 transition-colors group-hover:text-ink-dark">
                          View
                          <svg className="h-3.5 w-3.5 translate-x-0 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}

export default Products;