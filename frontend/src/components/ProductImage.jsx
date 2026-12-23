import { useState } from 'react';

function ProductImage({ src, alt, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`${alt} (no photo yet)`}
      className={`grid place-items-center bg-brand-soft ${className}`}
    >
      <span className="font-display text-5xl font-bold text-brand/30">
        {alt?.charAt(0).toUpperCase()}
      </span>
    </div>
  );
}

export default ProductImage;