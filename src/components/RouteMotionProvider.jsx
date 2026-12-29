'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { initScrollReveal } from '../utils/scrollAnimations';

export default function RouteMotionProvider({ children }) {
  const pathname = usePathname() || '/';
  const stageRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return initScrollReveal(stageRef.current);
  }, [pathname]);

  return (
    <main id="content" ref={stageRef}>
      <div key={pathname} className="dac-route-stage">
        {children}
      </div>
    </main>
  );
}
