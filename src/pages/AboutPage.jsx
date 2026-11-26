import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BROCHURE_URL } from '../data/navigation';
import { fetchPageBySlug } from '../services/wpApi';
import SectionRenderer from '../components/sections/SectionRenderer';

export default function AboutPage() {
  const [page, setPage] = useState(null);

  useEffect(() => {
    document.title = 'About Us – DAC Dubai | Digital Advertising Company';
    let mounted = true;
    fetchPageBySlug('about-us').then((res) => {
      if (mounted && res) setPage(res);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const sections = page?.sections || [];
  // Keep sections 0..5 via universal parser; render section 6 (ISO 9001 certificate) as crisp balanced 2-column split
  const mainSections = sections.slice(0, 6);
  const isoSection = sections[6];
  const isoImg =
    isoSection?.blocks.find((b) => b.type === 'image')?.src ||
    '/wp-content/uploads/2026/03/ISO-9001-2015_page-0001-725x1024.jpg';

  const pillars = [
    { icon: 'fas fa-hand-pointer', title: 'Interactive LED Display' },
    { icon: 'fas fa-bullhorn', title: 'LED Digital Signage' },
    { icon: 'fas fa-tv', title: 'LED Display' },
    { icon: 'fas fa-border-all', title: 'LED Video Wall' },
  ];

  return (
    <>
      <SectionRenderer sections={mainSections} pageTitle={page?.title || 'About Us'} />

      <section className="dac-section">
        <div className="dac-container">
          <div className="dac-split">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div className="dac-media-frame" style={{ maxWidth: '380px' }}>
                <img src={isoImg} alt="ISO 9001:2015 Certified Quality Assurance" loading="eager" decoding="async" />
              </div>
            </div>

            <div className="dac-split-col">
              <span className="dac-badge">ASSURANCE</span>
              <h2 className="dac-section-heading">WE PROVIDE BEST QUALITY</h2>
              <p>
                Every DAC Dubai installation follows ISO 9001:2015 quality assurance workflows—spanning structural CAD validation, brightness calibration, weatherproof verification, and preventative maintenance across the UAE.
              </p>

              <div className="dac-grid-2">
                {pillars.map((p) => (
                  <div key={p.title} className="dac-feature-card">
                    <div className="dac-feature-icon" aria-hidden="true">
                      <i className={p.icon} />
                    </div>
                    <h3>{p.title}</h3>
                  </div>
                ))}
              </div>

              <div className="dac-btn-group" style={{ marginTop: '12px' }}>
                <Link to="/contact-us/" className="dac-btn dac-btn-primary">
                  Request Consultation
                </Link>
                <a href={BROCHURE_URL} target="_blank" rel="noreferrer" className="dac-btn dac-btn-outline">
                  Download Company Brochure
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
