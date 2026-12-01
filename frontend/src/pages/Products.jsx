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
      ;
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
      className="relative mx-auto w-full max-w-xs"
    >
      <div
        ref={boxRef}
        className="pointer-events-none relative z-20 will-change-transform"
      >
        <div className="absolute -inset-4 rounded-3xl bg-amber-200/20 blur-2xl" />
        <div className="relative aspect-[4/3] rounded-xl bg-gradient-to-br from-[#CFA573] to-[#A97C4E] shadow-2xl ring-1 ring-amber-900/20">
          <div className="absolute inset-x-0 top-0 h-7 rounded-t-xl bg-[#8F6A42]/50 backdrop-blur-sm" />
          {/* bich wali patti */}
          <div className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-[#E8D3A8]/45" />
          <div className="absolute -top-2 left-1/2 h-5 w-14 -translate-x-1/2 rounded-sm bg-[#E8D3A8]/50 backdrop-blur-sm" />
          <div
            ref={labelRef}
            className="absolute bottom-4 left-4 rounded-lg bg-[#3b2a18]/75 px-3 py-2 text-xs leading-tight text-white shadow-lg backdrop-blur-sm ring-1 ring-white/10"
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
    <>
      <style>{`
        @keyframes swim {
          0%   { transform: translate(-50px, 0);   opacity: 0; }
          15%  { opacity: 1; }
          30%  { transform: translate(30px, -3px); }
          55%  { transform: translate(90px, 3px); }
          85%  { opacity: 1; }
          100% { transform: translate(190px, -2px); opacity: 0; }
        }
        .shop-btn:hover .swimmer {
          animation-name: swim;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .shop-btn:hover .swimmer { animation: none; }
        }
      `}</style>

      <a
        href="#catalog"
        className="shop-btn group relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-teal-400 to-emerald-400 px-5 py-2.5 text-sm font-semibold text-[#0f2a29] shadow-lg shadow-teal-900/40 transition hover:from-teal-300 hover:to-emerald-300"
      >
        <Swimmer top="2px" size="28px" delay="0s" duration="2.2s" />
        <Swimmer top="14px" size="22px" delay="0.5s" duration="2.6s" />
        <Swimmer top="24px" size="26px" delay="1.1s" duration="2.4s" />

        <span className="relative z-10 inline-flex items-center gap-2">
          Shop now
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </span>
      </a>
    </>
  );
}
/* ─────────────────────────────────────────
   Main Products page
───────────────────────────────────────── */
function Products() {
   
    const [result, setResult] = useState({ key: null, products: [], error: '' });
    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState('');
    const [material, setMaterial] = useState('');
    const [category, setCategory] = useState('');
    const slotRef = useRef(null);

    // Loading is derived: results belong to a query key, and while the
    // current key has no result yet, we are loading.
    const key = `${search}|${material}|${category}`;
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

      api.get('/products/', { params: { search, material, category__slug: category } })
        .then((res) => {
          if (!ignore) setResult({ key, products: res.data, error: '' });
        })
        .catch(() => {
          if (!ignore) setResult({ key, products: [], error: 'Failed to load products.' });
        });

      return () => {
        ignore = true;
      };
    }, [key, search, material, category]);

    const startingPrice = (variants) => {
      if (!variants || variants.length === 0) return null;
      return Math.min(...variants.map((v) => Number(v.price)));
    };

    return (
      <div className="-mx-4">

        {/* HERO */}
        <section className="relative z-10 overflow-x-clip bg-[#1F3B3A] px-4 py-16 md:py-24">

          <div className="pointer-events-none absolute -top-24 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-64 w-64 rounded-full bg-sky-300/15 blur-3xl" />

          <div className="relative mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1.3fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/40 bg-teal-300/10 px-3 py-1 text-xs font-medium text-teal-100 tracking-wide uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
                100% discreet packaging
              </span>

              <h1 className="mt-5 text-4xl font-bold leading-tight text-white md:text-5xl lg:text-6xl">
                Shop in{' '}
                <span className="bg-gradient-to-r from-teal-200 to-sky-300 bg-clip-text text-transparent">
                  private.
                </span>
                <br />Ship in a plain box.
              </h1>

              <p className="mt-5 max-w-md text-base leading-relaxed text-teal-50/80">
                Condoms and sexual wellness essentials. Choose discreet packaging
                at checkout — nothing on the outside says what's inside.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <ShopButton />
                <a href="#catalog"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
                  View all products
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-5 text-xs text-teal-100/80">
                {['Plain box delivery', 'No branding outside', 'Secure checkout', 'FDA approved'].map((b) => (
                  <span key={b} className="flex items-center gap-1.5">
                    <svg className="h-3.5 w-3.5 shrink-0 text-emerald-300" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l6.879-6.879a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    {b}
                  </span>
                ))}
              </div>
            </div>

            <PlainBox slotRef={slotRef} />
          </div>
        </section>

        {/* CATALOG */}
        <section
          id="catalog"
          aria-labelledby="catalog-title"
          className="relative overflow-hidden bg-[#F2F6F3] px-4 pb-20 pt-14"
        >
          <div className="pointer-events-none absolute left-0 top-0 h-72 w-72 rounded-full bg-teal-200/40 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-64 w-64 rounded-full bg-sky-200/40 blur-3xl" />

          <div className="relative mx-auto max-w-6xl">

            {/* Heading row */}
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-teal-600">Our collection</p>
                <div className="mt-1 flex items-center gap-2">
                  <h2 id="catalog-title" className="text-3xl font-bold text-slate-800">
                    All products
                  </h2>
                  {/* box yahan land karega */}
                  <div ref={slotRef} aria-hidden="true" className="h-9 w-12 shrink-0" />
                </div>
              </div>
              <span className="text-sm text-slate-500">{products.length} items</span>
            </div>

            <div className="mt-4 h-px w-full bg-gradient-to-r from-teal-600/30 via-sky-400/20 to-transparent" />

            {/* Filters */}
            <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <div>
                <label htmlFor="search" className="sr-only">Search products</label>
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
                  </svg>
                  <input
                    id="search"
                    className="w-full rounded-lg border border-teal-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
                    placeholder="Search products…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="material" className="sr-only">Material</label>
                <select
                  id="material"
                  className="rounded-lg border border-teal-200 bg-white px-2 py-2.5 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                >
                  <option value="">All materials</option>
                  <option value="latex">Latex</option>
                  <option value="non_latex">Non-latex</option>
                </select>
              </div>

              <div>
                <label htmlFor="category" className="sr-only">Category</label>
                <select
                  id="category"
                  className="rounded-lg border border-teal-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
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
            <div className="mt-8">
              {loading && <p className="text-slate-500">Loading products…</p>}
              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</p>
              )}
              {!loading && !error && products.length === 0 && (
                <p className="text-slate-500">No products match your filters.</p>
              )}

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p, i) => {
                  const price = startingPrice(p.variants);
                  const soldOut = p.variants.length > 0 && p.variants.every((v) => v.stock === 0);
                  return (
                    <Link
                      key={p.id}
                      to={`/products/${p.slug}`}
                      className="group relative overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-xl shadow-teal-900/5 transition-all duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-teal-700/15 focus-visible:outline-2 focus-visible:outline-teal-500"
                    >
                      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-teal-400/0 to-sky-400/0 opacity-0 transition-opacity duration-300 group-hover:from-teal-400/10 group-hover:to-sky-400/10 group-hover:opacity-100" />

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
                            <span className="rounded-full bg-slate-700/90 px-3 py-1 text-xs font-semibold text-slate-100 ring-1 ring-slate-500/50">
                              Out of stock
                            </span>
                          </div>
                        )}
                        <span className="absolute right-3 top-3 rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-medium text-teal-700 ring-1 ring-teal-200 backdrop-blur-sm">
                          {materialLabel(p.material)}
                        </span>
                      </div>

                      <div className="p-4">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-teal-600">
                          {p.category?.name}
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-slate-800 transition-colors group-hover:text-teal-600">
                          {p.name}
                        </h3>

                        <div className="mt-3 flex items-center justify-between border-t border-teal-100 pt-3">
                          <span className="text-sm font-bold text-teal-700">
                            {soldOut
                              ? '—'
                              : price !== null
                                ? `From ${money(price)}`
                                : 'Unavailable'}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-slate-400 transition-colors group-hover:text-teal-600">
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