'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toCssBgFallback } from '../../utils/wpUrl';

function IconBadge({ iconKey }) {
  const iconMap = {
    check: 'fas fa-check',
    shield: 'fas fa-shield-alt',
    bolt: 'fas fa-bolt',
    cogs: 'fas fa-cogs',
    sun: 'fas fa-sun',
    headset: 'fas fa-headset',
    award: 'fas fa-award',
    mail: 'fas fa-envelope',
    map: 'fas fa-map-marker-alt',
    layers: 'fas fa-layer-group',
  };
  const cls = iconMap[iconKey] || 'fas fa-desktop';
  return (
    <div className="dac-flip-icon" aria-hidden="true">
      <i className={cls} />
    </div>
  );
}

export default function FlipCardGrid({ items = [] }) {
  const [flippedMap, setFlippedMap] = useState({});
  if (!items.length) return null;

  const gridClass = items.length === 2 || items.length === 4 ? 'dac-grid-2' : 'dac-grid-3';

  const toggle = (key) => {
    setFlippedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className={gridClass}>
      {items.map((item, idx) => {
        const key = item.id || idx;
        const isFlipped = Boolean(flippedMap[key]);
        return (
          <div
            key={key}
            className={`dac-flip-card ${isFlipped ? 'is-flipped' : ''}`}
            tabIndex={0}
            role="button"
            aria-pressed={isFlipped}
            onClick={() => toggle(key)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle(key);
              }
            }}
          >
            <div className="dac-flip-inner">
              <div
                className="dac-flip-face dac-flip-front"
                style={item.frontImg ? { backgroundImage: toCssBgFallback(item.frontImg) } : undefined}
              >
                {!item.frontImg ? <IconBadge iconKey={item.iconKey} /> : null}
                <h3>{item.frontTitle || item.backTitle}</h3>
                {item.frontDesc ? (
                  <p style={{ marginTop: '8px', fontSize: '13.5px', opacity: 0.92 }}>{item.frontDesc}</p>
                ) : null}
              </div>

              <div className="dac-flip-face dac-flip-back">
                {item.backTitle || item.frontTitle ? <h4>{item.backTitle || item.frontTitle}</h4> : null}
                <p>{item.backDesc || item.frontDesc}</p>
                {item.href && item.href !== '/services/' ? (
                  <Link
                    href={item.href}
                    className="dac-btn dac-btn-white dac-btn-sm"
                    style={{ marginTop: '14px' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    Learn More
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
