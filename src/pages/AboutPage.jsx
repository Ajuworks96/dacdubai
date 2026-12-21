import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BROCHURE_URL } from '../data/navigation';
import { fetchPageBySlug } from '../services/wpApi';
import { applyPageSeo } from '../utils/seo';
import { handleWpImageError, toMirroredAssetUrl } from '../utils/wpUrl';
import SectionRenderer from '../components/sections/SectionRenderer';

export default function AboutPage() {
  const [page, setPage] = useState(null);

  useEffect(() => {
    applyPageSeo({
      title: page?.seo?.title || 'About Us – DAC Dubai | Digital Advertising Company',
      description:
        page?.seo?.description ||
        'Learn about DAC LED Advertising Dubai — ISO 9001:2015 certified supplier of LED screens, LCD walls, digital signage, and exhibition branding across the UAE & GCC.',
      canonicalPath: '/about-us/',
      image: page?.seo?.ogImage || '/wp-content/uploads/2025/10/About-Us-Section-Image.png',
    });
  }, [page]);

  useEffect(() => {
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
  const isoHeadings = (isoSection?.blocks || []).filter((b) => b.type === 'heading').map((b) => b.text);
  const isoBadge = isoHeadings[0] || 'ASSURANCE';
  const isoHeading = isoHeadings[1] || 'WE PROVIDE BEST QUALITY';
  const isoDesc =
    isoSection?.blocks.find((b) => b.type === 'richText' && b.text && !/lorem\s+ipsum/i.test(b.text))?.text ||
    'Every DAC Dubai installation follows ISO 9001:2015 quality assurance workflows\u2014spanning structural CAD validation, brightness calibration, weatherproof verification, and preventative maintenance across the UAE.';

  const defaultPillars = [
    { icon: 'fas fa-hand-pointer', title: 'Interactive LED Display' },
    { icon: 'fas fa-bullhorn', title: 'LED Digital Signage' },
    { icon: 'fas fa-tv', title: 'LED Display' },
    { icon: 'fas fa-border-all', title: 'LED Video Wall' },
  ];
  const wpPillars = isoSection?.blocks.find((b) => b.type === 'featureGrid')?.items;
  const pillars = wpPillars?.length
    ? wpPillars.map((item, i) => ({
        icon: defaultPillars[i]?.icon || 'fas fa-check-circle',
        title: item.title || defaultPillars[i]?.title || 'LED Display',
      }))
    : defaultPillars;

  return (
    <>
      <SectionRenderer sections={mainSections} pageTitle={page?.title || 'About Us'} />

      <section className="dac-section">
        <div className="dac-container">
          <div className="dac-split">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div className="dac-media-frame" style={{ maxWidth: '380px' }}>
                <img
                  src={toMirroredAssetUrl(isoImg)}
                  alt="ISO 9001:2015 Certified Quality Assurance"
                  loading="eager"
                  decoding="async"
                  onError={(e) => handleWpImageError(e, isoImg)}
                />
              </div>
            </div>

            <div className="dac-split-col">
              <span className="dac-badge">{isoBadge}</span>
              <h2 className="dac-section-heading">{isoHeading}</h2>
              <p>{isoDesc}</p>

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
                <a href={BROCHURE_URL} target="_blank" rel="noopener noreferrer" className="dac-btn dac-btn-outline">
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
