'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MEGA_MENU_CATEGORIES, SITE_LOGO, TOP_NAV_LINKS } from '../data/navigation';

function isRouteActive(pathname, to, megaOpen) {
  if (to === '/') return pathname === '/';
  if (to === '/blog/') return pathname === '/blog' || pathname === '/blog/' || pathname.startsWith('/blogs');
  if (to === '/services/' && megaOpen) return true;
  return pathname === to || pathname === to.replace(/\/$/, '');
}

export default function Navbar() {
  const pathname = usePathname() || '/';
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const openMega = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setMegaOpen(true);
  };

  const scheduleCloseMega = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setMegaOpen(false), 160);
  };

  return (
    <>
      <header
        className={`dac-header ${scrolled ? 'is-scrolled' : ''}`}
        onMouseLeave={scheduleCloseMega}
      >
        <div className="dac-container dac-header-inner">
          <Link href="/" className="dac-logo-link" aria-label="DAC Dubai Home">
            <img src={SITE_LOGO} alt="DAC LED Advertising Dubai" className="dac-logo-img" />
          </Link>

          <nav className="dac-desktop-nav" aria-label="Primary Navigation">
            {TOP_NAV_LINKS.map((item) =>
              item.hasMegaMenu ? (
                <div
                  key={item.label}
                  className="dac-nav-item"
                  onMouseEnter={openMega}
                >
                  <button
                    type="button"
                    className={`dac-nav-link ${isRouteActive(pathname, item.to, megaOpen) ? 'is-active' : ''}`}
                    aria-haspopup="true"
                    aria-expanded={megaOpen}
                    onClick={() => setMegaOpen((prev) => !prev)}
                  >
                    <span>{item.label}</span>
                    <i className={`fas fa-angle-down dac-nav-chevron ${megaOpen ? 'is-open' : ''}`} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <Link
                  key={item.label}
                  href={item.to}
                  className={`dac-nav-link ${isRouteActive(pathname, item.to, false) ? 'is-active' : ''}`}
                  onMouseEnter={() => setMegaOpen(false)}
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          <div className="dac-header-cta">
            <Link href="/contact-us/" className="dac-btn dac-btn-primary dac-btn-sm">
              Contact Us
            </Link>
          </div>

          <button
            type="button"
            className="dac-burger"
            aria-label="Open mobile menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <i className="fas fa-bars" aria-hidden="true" />
          </button>
        </div>

        {/* Full-Width Categorized Desktop MegaMenu */}
        <div
          className={`dac-megamenu ${megaOpen ? 'is-open' : ''}`}
          role="region"
          aria-label="Services Mega Menu"
          onMouseEnter={openMega}
        >
          <div className="dac-container">
            <div className="dac-megamenu-grid">
              {MEGA_MENU_CATEGORIES.map((cat) => (
                <div key={cat.title} className="dac-mega-col">
                  <Link
                    href={cat.to}
                    className="dac-mega-heading"
                    onClick={() => setMegaOpen(false)}
                  >
                    <span>{cat.title}</span>
                    <i className="fas fa-arrow-right" style={{ fontSize: '12px' }} aria-hidden="true" />
                  </Link>
                  {cat.description ? <p className="dac-mega-promo">{cat.description}</p> : null}
                  <ul className="dac-mega-list">
                    {cat.items.map((sub) => (
                      <li key={sub.label}>
                        <Link
                          href={sub.to}
                          className={`dac-mega-link ${isRouteActive(pathname, sub.to, false) ? 'is-active' : ''}`}
                          onClick={() => setMegaOpen(false)}
                        >
                          {sub.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>

      {megaOpen ? (
        <div
          className="dac-mega-backdrop"
          aria-hidden="true"
          onClick={() => setMegaOpen(false)}
        />
      ) : null}

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div
          className="dac-mobile-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="dac-mobile-drawer">
            <div className="dac-mobile-head">
              <Link href="/" className="dac-logo-link" onClick={() => setMobileOpen(false)}>
                <img src={SITE_LOGO} alt="DAC Dubai" className="dac-logo-img" />
              </Link>
              <button
                type="button"
                className="dac-mobile-close"
                aria-label="Close mobile menu"
                onClick={() => setMobileOpen(false)}
              >
                <i className="fas fa-times" aria-hidden="true" />
              </button>
            </div>

            <nav className="dac-mobile-body" aria-label="Mobile links">
              {TOP_NAV_LINKS.map((item) =>
                item.hasMegaMenu ? (
                  <div key={item.label}>
                    <button
                      type="button"
                      className={`dac-mobile-link ${mobileServicesOpen ? 'is-active' : ''}`}
                      aria-expanded={mobileServicesOpen}
                      onClick={() => setMobileServicesOpen((prev) => !prev)}
                    >
                      <span>Services</span>
                      <i
                        className={`fas fa-angle-down dac-nav-chevron ${mobileServicesOpen ? 'is-open' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {mobileServicesOpen ? (
                      <div className="dac-mobile-services">
                        {MEGA_MENU_CATEGORIES.map((cat) => (
                          <div key={cat.title}>
                            <Link
                              href={cat.to}
                              className="dac-mobile-cat-title"
                              onClick={() => setMobileOpen(false)}
                            >
                              {cat.title}
                            </Link>
                            {cat.items.map((sub) => (
                              <Link
                                key={sub.label}
                                href={sub.to}
                                className="dac-mobile-sublink"
                                onClick={() => setMobileOpen(false)}
                              >
                                {sub.label}
                              </Link>
                            ))}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <Link
                    key={item.label}
                    href={item.to}
                    className={`dac-mobile-link ${isRouteActive(pathname, item.to, false) ? 'is-active' : ''}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </Link>
                )
              )}

              <div style={{ paddingTop: '16px' }}>
                <Link
                  href="/contact-us/"
                  className="dac-btn dac-btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => setMobileOpen(false)}
                >
                  Request Consultation
                </Link>
              </div>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
