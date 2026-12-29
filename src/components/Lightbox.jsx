'use client';

import { useEffect } from 'react';

export default function Lightbox({ images, index, onClose, onChange }) {
  useEffect(() => {
    if (index === null || index < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onChange((index - 1 + images.length) % images.length);
      if (e.key === 'ArrowRight') onChange((index + 1) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, images.length, onClose, onChange]);

  if (index === null || index < 0 || !images[index]) return null;
  const current = images[index];

  return (
    <div
      className="dac-lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button type="button" className="dac-lightbox-close" aria-label="Close" onClick={onClose}>
        &times;
      </button>
      {images.length > 1 && (
        <button
          type="button"
          className="dac-lightbox-prev"
          aria-label="Previous image"
          onClick={() => onChange((index - 1 + images.length) % images.length)}
        >
          &#8249;
        </button>
      )}
      <div className="dac-lightbox-inner">
        <img src={current.src} alt={current.alt || 'DAC Dubai Display'} />
      </div>
      {images.length > 1 && (
        <button
          type="button"
          className="dac-lightbox-next"
          aria-label="Next image"
          onClick={() => onChange((index + 1) % images.length)}
        >
          &#8250;
        </button>
      )}
    </div>
  );
}
