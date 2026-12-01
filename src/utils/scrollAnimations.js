const REVEAL_SELECTOR = [
  '.dac-section-heading',
  '.dac-section-intro',
  '.dac-split',
  '.home-blue-band-grid > div',
  '.home-tech-grid > div',
  '.services-overview-grid > article',
  '.service-detail-row',
  '.service-mini-card',
  '.attention-media',
  '.attention-copy',
  '.growth-banner-top',
  '.growth-subhead',
  '.expo-card',
  '.dac-flip-card',
  '.dac-feature-card',
  '.dac-image-box',
  '.dac-counter-card',
  '.dac-diamond-step',
  '.dac-table-card',
  '.dac-gallery-item',
  '.dac-project-card',
  '.dac-blog-featured',
  '.dac-blog-card-v2',
  '.dac-faq-item',
  '.contact-map-intro',
  '.contact-office-col',
  '.dac-contact-form',
  '.dac-media-frame',
].join(', ');

const STAGGER_STEP_MS = 65;
const MAX_STAGGER_MS = 325;

/**
 * Registers newly mounted sections/cards inside `rootEl` for smooth GPU-accelerated
 * scroll entrance animations while guaranteeing elements already in view or above
 * never sit hidden at `opacity: 0`.
 */
export function initScrollReveal(rootEl) {
  if (!rootEl || typeof window === 'undefined') return () => {};

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const observed = new WeakSet();
  let maxSeenBottom = (window.scrollY || 0) + (window.innerHeight || 900);

  const revealEl = (el) => {
    el.classList.add('is-revealed');
    el.classList.remove('is-pending-reveal');
  };

  const updateMaxSeen = () => {
    maxSeenBottom = Math.max(maxSeenBottom, (window.scrollY || 0) + (window.innerHeight || 900));
  };

  const intersectionObserver =
    !prefersReduced && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            updateMaxSeen();
            entries.forEach((entry) => {
              const docTop = entry.boundingClientRect.top + (window.scrollY || 0);
              if (entry.isIntersecting || docTop <= maxSeenBottom) {
                revealEl(entry.target);
                intersectionObserver.unobserve(entry.target);
              }
            });
          },
          { rootMargin: '0px 0px -36px 0px', threshold: 0.04 }
        )
      : null;

  const registerNodes = () => {
    updateMaxSeen();
    const nodes = rootEl.querySelectorAll(REVEAL_SELECTOR);
    const parentCounts = new WeakMap();

    nodes.forEach((el) => {
      if (observed.has(el)) return;
      observed.add(el);

      if (prefersReduced || el.closest('.home-hero, .page-hero, .swiper')) {
        revealEl(el);
        return;
      }

      const parent = el.parentElement;
      const siblingIdx = parent ? parentCounts.get(parent) || 0 : 0;
      if (parent) parentCounts.set(parent, siblingIdx + 1);
      el.style.setProperty('--dac-reveal-delay', `${Math.min(siblingIdx * STAGGER_STEP_MS, MAX_STAGGER_MS)}ms`);
      el.classList.add('dac-reveal');

      const docTop = el.getBoundingClientRect().top + (window.scrollY || 0);
      if (docTop <= maxSeenBottom + 40 || !intersectionObserver) {
        requestAnimationFrame(() => revealEl(el));
      } else {
        el.classList.add('is-pending-reveal');
        intersectionObserver.observe(el);
      }
    });
  };

  let scrollScheduled = false;
  const sweepVisible = () => {
    scrollScheduled = false;
    updateMaxSeen();
    rootEl.querySelectorAll('.dac-reveal.is-pending-reveal').forEach((el) => {
      const docTop = el.getBoundingClientRect().top + (window.scrollY || 0);
      if (docTop <= maxSeenBottom + 40) {
        revealEl(el);
        intersectionObserver?.unobserve(el);
      }
    });
  };

  const onScrollOrResize = () => {
    if (scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(sweepVisible);
  };

  registerNodes();
  const mutationObserver =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => registerNodes())
      : null;
  mutationObserver?.observe(rootEl, { childList: true, subtree: true });

  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });

  return () => {
    mutationObserver?.disconnect();
    intersectionObserver?.disconnect();
    window.removeEventListener('scroll', onScrollOrResize);
    window.removeEventListener('resize', onScrollOrResize);
  };
}
