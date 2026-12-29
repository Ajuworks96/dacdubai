'use client';

import { useEffect, useRef, useState } from 'react';

function AnimatedCounterCard({ item }) {
  const target = Number(item.value) || 0;
  const [display, setDisplay] = useState(target);
  const startedRef = useRef(false);
  const elRef = useRef(null);

  useEffect(() => {
    const node = elRef.current;
    if (!node || startedRef.current) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || target === 0) {
      setDisplay(target);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || startedRef.current) return;
        startedRef.current = true;
        const duration = 1200;
        const start = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setDisplay(Math.round(eased * target));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [target]);

  return (
    <div ref={elRef} className="dac-counter-card">
      <div className="dac-counter-val">
        {item.prefix}
        {display.toLocaleString()}
        {item.suffix}
      </div>
      {item.title ? <div className="dac-counter-title">{item.title}</div> : null}
      {item.subtitle ? <div className="dac-counter-sub">{item.subtitle}</div> : null}
    </div>
  );
}

export default function StatCounters({ items = [] }) {
  if (!items.length) return null;
  const gridClass =
    items.length === 2 ? 'dac-grid-2' : items.length === 4 ? 'dac-grid-4' : 'dac-grid-3';

  return (
    <div className={gridClass}>
      {items.map((item, idx) => (
        <AnimatedCounterCard key={idx} item={item} />
      ))}
    </div>
  );
}
