import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BROCHURE_URL, MEGA_MENU_CATEGORIES } from '../data/navigation';
import { fetchPageBySlug } from '../services/wpApi';
import { applyPageSeo } from '../utils/seo';
import PhotoGallery from '../components/sections/PhotoGallery';

const SERVICE_CAT_MEDIA = {
  'LED Screen': '/wp-content/uploads/2025/10/ledscreen.png',
  'LCD Screen': '/wp-content/uploads/2025/10/Lcd-screens.png',
  Signage: '/wp-content/uploads/2025/10/signage.png',
  'Rental Screen': '/wp-content/uploads/2025/10/rentalscreen.png',
  'Exhibition & Events': '/wp-content/uploads/2025/10/ExhibitionEventService.png',
  Printing: '/wp-content/uploads/2026/02/banner-printing-service-1.jpg',
};

export default function ServicesPage() {
  const [page, setPage] = useState(null);

  useEffect(() => {
    applyPageSeo({
      title: page?.seo?.title || 'Services – DAC Dubai | LED Screens, Signage, Rental & Printing',
      description:
        page?.seo?.description ||
        'Complete LED display screens, LCD video walls, architectural 2D/3D signage, rental screens, exhibition stands, and large-format printing across Dubai & UAE.',
      canonicalPath: '/services/',
      image: page?.seo?.ogImage || '/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png',
    });
  }, [page]);

  useEffect(() => {
    let mounted = true;
    fetchPageBySlug('services').then((res) => {
      if (mounted && res) setPage(res);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const wpGallery =
    page?.sections
      ?.flatMap((s) => s.blocks)
      .find((b) => b.type === 'gallery')?.items || [];

  return (
    <>
      <section
        className="page-hero dac-animate-up"
        style={{ backgroundImage: 'url("/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png")' }}
      >
        <div className="dac-container page-hero-inner">
          <div className="dac-breadcrumb">
            <Link to="/">Home</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <span>Services</span>
          </div>
          <h1>WHAT WE DO</h1>
          <p className="page-hero-lead">
            End-to-end digital display systems, turnkey architectural signage, short-term rental LED screens, exhibition stands, and large-format printing delivered across Dubai and the UAE.
          </p>
          <div className="dac-btn-group">
            <Link to="/contact-us/" className="dac-btn dac-btn-white">
              Request a Quote
            </Link>
            <a href={BROCHURE_URL} target="_blank" rel="noopener noreferrer" className="dac-btn dac-btn-outline-light">
              Download Catalogue
            </a>
          </div>
        </div>
      </section>

      <section className="dac-section is-muted">
        <div className="dac-container">
          <h2 className="dac-section-heading is-centered">Complete Service Portfolio</h2>
          <div className="services-overview-grid">
            {MEGA_MENU_CATEGORIES.map((cat) => (
              <article key={cat.title} className="service-overview-card">
                <div className="service-overview-thumb">
                  <img src={SERVICE_CAT_MEDIA[cat.title]} alt={cat.title} loading="eager" decoding="async" />
                </div>
                <h3>{cat.title}</h3>
                <ul className="service-overview-list">
                  {cat.items.map((sub) => (
                    <li key={sub.label}>
                      <Link to={sub.to} style={{ textDecoration: 'none', color: 'inherit', fontWeight: 500 }}>
                        {sub.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link to={cat.to} className="dac-btn dac-btn-primary dac-btn-sm">
                  Explore {cat.title}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {wpGallery.length > 0 ? (
        <section className="dac-section">
          <div className="dac-container">
            <h2 className="dac-section-heading is-centered">Installation Showcase Gallery</h2>
            <PhotoGallery items={wpGallery} columns={4} />
          </div>
        </section>
      ) : null}

      <section className="dac-section is-blue">
        <div className="dac-container">
          <div className="dac-split">
            <div>
              <h2>Download Our Complete Product Catalogue</h2>
              <p>
                Review cabinet specs, pixel pitch comparisons, outdoor brightness ratings, and custom fabrication options across all DAC LED &amp; Signage lines.
              </p>
            </div>
            <div className="dac-btn-group" style={{ justifyContent: 'flex-end' }}>
              <a href={BROCHURE_URL} target="_blank" rel="noopener noreferrer" className="dac-btn dac-btn-white">
                Download Catalogue
              </a>
              <Link to="/contact-us/" className="dac-btn dac-btn-outline-light">
                Contact Our Team
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
