'use client';

import { useState } from 'react';
import { handleWpImageError } from '../../utils/wpUrl';
import Lightbox from '../Lightbox';

export default function PhotoGallery({ items = [], columns = 3 }) {
  const [lightboxIdx, setLightboxIdx] = useState(null);
  if (!items.length) return null;

  const lightboxImages = items.map((x) => ({ src: x.fullUrl || x.thumbUrl, alt: x.title || 'DAC Dubai Project' }));
  const colClass = columns >= 4 ? 'dac-gallery-grid cols-4' : 'dac-gallery-grid';

  return (
    <>
      <div className={colClass}>
        {items.map((item, idx) => (
          <button
            key={idx}
            type="button"
            className="dac-gallery-item"
            aria-label={`View ${item.title || `gallery image ${idx + 1}`}`}
            onClick={() => setLightboxIdx(idx)}
          >
            <img
              src={item.thumbUrl || item.fullUrl}
              alt={item.title || `DAC Showcase ${idx + 1}`}
              loading="eager"
              decoding="async"
              onError={(e) => handleWpImageError(e, item.fullUrl || item.thumbUrl)}
            />
          </button>
        ))}
      </div>

      <Lightbox
        images={lightboxImages}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChange={setLightboxIdx}
      />
    </>
  );
}
