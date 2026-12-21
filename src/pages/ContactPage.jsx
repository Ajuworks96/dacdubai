import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchPageBySlug, submitContactInquiry } from '../services/wpApi';
import { applyPageSeo } from '../utils/seo';

const GLOBAL_OFFICES = [
  {
    title: 'Dubai - Head Office',
    address: 'DAC LED Advertising L.L.C, Office 4, P.O Box: 380170, 25th Street, Al Khabaisi, Abu Hail – Dubai',
    email: 'sales@dacdubai.com',
    phones: '+971 5666 28833 | +971 5664 17000',
  },
  {
    title: 'Oman',
    address: 'Dar Al Raqmia LLC, PO Box 188, PC 101, Al Mabela, Near Badr Al Sema Muscat, Sultanate Of Oman',
    email: 'daciedoman@gmail.com, sales@dacdubai.com',
    phones: '+968 9856 8381',
  },
  {
    title: 'Doha-Qatar',
    address: 'Dubai Advertising Company W.L.L, Building No. 65, Street No. 3083, Zone No. 91, Birkat Al Awamer, Doha-Qatar',
    email: 'sales@dacqatar.com',
    phones: '+974 4468 4262, +974 665 664 29',
  },
  {
    title: 'Saudi Arabia',
    address: 'MPCJ+P3W, Al Mutanabbi, Al Malaz, Riyadh 12831, Kingdom of Saudi Arabia',
    email: 'sales@dacqatar.com',
    phones: '+966 566 41 7000',
  },
];

const FALLBACK_UAE_BRANCHES = [
  {
    title: 'DAC LED Advertising LLC.',
    description:
      'DAC LED Advertising L.L.C, Office 4, P.O Box: 380170, 25th Street, Al Khabaisi, Abu Hail – Dubai. Email: sales@dacdubai.com | +971 5666 28833 | +971 5664 17000',
  },
  {
    title: 'DAC Vision Advertising',
    description:
      'DAC Vision Advertising Req.Trdg. L.L.C, Opp. Dubai Residential Oasis, Al Qusais, Dubai, UAE. Email: d.vision@dacdubai.com | +971 5666 28833',
  },
  {
    title: 'DAC Signage Solutions',
    description:
      'Custom 2D/3D Signage, Wayfinding & Architectural Branding Hub, Al Qusais, Dubai, UAE. Email: sales@dacdubai.com | +971 5666 28833',
  },
  {
    title: 'DAC Fujairah',
    description:
      'Regional LED Display & Digital Signage Sales & Maintenance Team, Fujairah, UAE. Email: sales@dacdubai.com | +971 5664 17000',
  },
];

const SOCIAL_LINKS = [
  { label: 'Facebook', icon: 'fab fa-facebook-f', href: 'https://www.facebook.com/dacdubai/' },
  { label: 'Email', icon: 'far fa-envelope', href: 'mailto:sales@dacdubai.com' },
  { label: 'YouTube', icon: 'fab fa-youtube', href: 'https://www.youtube.com/@dacdubai' },
  { label: 'Instagram', icon: 'fab fa-instagram', href: 'https://www.instagram.com/dacdubai/' },
  { label: 'WhatsApp', icon: 'fab fa-whatsapp', href: 'https://api.whatsapp.com/send?phone=971566628833' },
];

function SocialPills({ email }) {
  return (
    <div className="contact-social-row">
      {SOCIAL_LINKS.map((s) => (
        <a
          key={s.label}
          href={s.label === 'Email' && email ? `mailto:${email.split(',')[0].trim()}` : s.href}
          target={s.label === 'Email' ? undefined : '_blank'}
          rel={s.label === 'Email' ? undefined : 'noopener noreferrer'}
          aria-label={s.label}
          className="contact-social-btn"
        >
          <i className={s.icon} aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

export default function ContactPage() {
  const [wpPage, setWpPage] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMode, setSubmitMode] = useState('wordpress');
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    service: 'Indoor LED Screen',
    message: '',
  });

  useEffect(() => {
    applyPageSeo({
      title: wpPage?.seo?.title || 'Contact Us – DAC Dubai | Connect with Dubai LED Experts',
      description:
        wpPage?.seo?.description ||
        'Contact DAC LED Advertising in Dubai, Abu Hail, UAE, Qatar, Oman & Saudi Arabia for LED screen quotes, site surveys, and digital signage support.',
      canonicalPath: '/contact-us/',
      image: wpPage?.seo?.ogImage || '/wp-content/uploads/2026/02/mK8mASroNbtE7c4lnz-pd-1.png',
    });
  }, [wpPage]);

  useEffect(() => {
    let mounted = true;
    fetchPageBySlug('contact-us').then((res) => {
      if (mounted && res) setWpPage(res);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const heroTitle =
    wpPage?.sections?.[0]?.blocks.find((b) => b.type === 'heading')?.text ||
    "Contact DAC LED Advertising: Connect with Dubai's Premier LED Experts";
  const heroLead =
    wpPage?.sections?.[0]?.blocks.find((b) => b.type === 'richText' && b.text && !/lorem\s+ipsum/i.test(b.text))?.text ||
    'Ready to transform your brand\u2019s visibility with cutting-edge LED advertising? Our expert team in Dubai is here to bring your vision to life with innovative solutions tailored to your unique needs.';
  const wpBranches = wpPage?.sections?.[2]?.blocks.find((b) => b.type === 'featureGrid')?.items;
  const uaeBranches = wpBranches?.length ? wpBranches : FALLBACK_UAE_BRANCHES;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await submitContactInquiry(formState);
      if (res?.ok) {
        setSubmitMode('wordpress');
      } else {
        setSubmitMode('handoff');
      }
    } catch {
      setSubmitMode('handoff');
    } finally {
      setSubmitting(false);
      setSubmitted(true);
    }
  };

  return (
    <>
      {/* Hero Banner with dark overlay */}
      <section
        className="page-hero dac-animate-up"
        style={{ backgroundImage: 'url("/wp-content/uploads/2026/02/mK8mASroNbtE7c4lnz-pd-1.png")' }}
      >
        <div className="dac-container page-hero-inner">
          <div className="dac-breadcrumb">
            <Link to="/">Home</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <span>Contact Us</span>
          </div>
          <h1>{heroTitle}</h1>
          <p className="page-hero-lead">{heroLead}</p>
          <div className="dac-btn-group">
            <a href="#inquiry-form" className="dac-btn dac-btn-white">
              Request Consultation
            </a>
            <a href="tel:+971566628833" className="dac-btn dac-btn-outline-light">
              Call +971 5666 28833
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 1: OUR GLOBAL PRESENCE (Desktop GCC 3D Map Bg, hidden cleanly on Mobile) */}
      <section
        className="contact-map-section"
        style={{
          backgroundImage: 'url("/wp-content/uploads/2026/11/Gemini_Generated_Image_r8k8hhr8k8hhr8k8.jpg.jpeg")',
        }}
      >
        <div className="dac-container contact-map-inner">
          <div className="contact-map-intro">
            <h2>Our Global presence</h2>
            <p>
              Expanding beyond the UAE, DAC LED Advertising brings world-class LED solutions to international markets. Connect with our global offices for regional expertise and support.
            </p>
          </div>

          <div className="contact-map-panel">
            <div className="contact-map-grid">
              {GLOBAL_OFFICES.map((office) => (
                <article key={office.title} className="contact-office-col">
                  <div className="contact-office-pin" aria-hidden="true">
                    <i className="fas fa-map-marker-alt" />
                  </div>
                  <h3>{office.title}</h3>
                  <p>{office.address}</p>
                  <p className="contact-office-meta">
                    Email: <a href={`mailto:${office.email.split(',')[0].trim()}`}>{office.email}</a>
                  </p>
                  <p className="contact-office-meta">Contact: {office.phones}</p>
                  <SocialPills email={office.email} />
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: OUR BRANCHES ACROSS UAE (Desktop UAE 3D Map Bg, hidden cleanly on Mobile) */}
      <section
        className="contact-map-section is-uae"
        style={{
          backgroundImage: 'url("/wp-content/uploads/2026/03/Gemini_Generated_Image_uft5i1uft5i1uft5-1-scaled.png")',
        }}
      >
        <div className="dac-container contact-map-inner">
          <div className="contact-map-intro">
            <h2>Our Branches Across UAE</h2>
            <p>
              DAC LED Advertising LLC, Al Khabaisi Dubai, is our headquarters. We have established a strong presence across the United Arab Emirates. Visit our regional offices for personalized consultations and local support.
            </p>
          </div>

          <div className="contact-map-panel">
            <div className="contact-map-grid">
              {uaeBranches.map((b, idx) => (
                <article key={idx} className="contact-office-col">
                  <div className="contact-office-pin" aria-hidden="true">
                    <i className="fas fa-map-marker-alt" />
                  </div>
                  <h3>{b.title}</h3>
                  <p>{b.description}</p>
                  <SocialPills email="sales@dacdubai.com" />
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CONSULTATION REQUEST FORM + VISUAL */}
      <section id="inquiry-form" className="dac-section is-muted">
        <div className="dac-container">
          <div className="dac-split">
            <div className="dac-split-col">
              <h2 className="dac-section-heading">Request a Free Consultation</h2>
              <p>
                Share your display size, indoor or outdoor location, pixel pitch requirements, or rental dates. Our engineers reply with site survey options and tailored pricing within one business day.
              </p>
              <div className="dac-media-frame">
                <img
                  src="/wp-content/uploads/2026/03/UlzMYnv1HHwoXtCRMwnOs-1024x1024.png"
                  alt="DAC Dubai LED Advertising Support"
                  style={{ maxHeight: '320px' }}
                  loading="eager"
                  decoding="async"
                />
              </div>
            </div>

            <div className="dac-contact-form">
              {submitted ? (
                <div style={{ textAlign: 'center', padding: '24px 12px' }}>
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '50%',
                      background: 'var(--dac-blue-soft)',
                      color: 'var(--dac-green)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                      marginBottom: '14px',
                    }}
                  >
                    <i className="fas fa-check" />
                  </div>
                  <h3>Thank You, {formState.name || 'Friend'}!</h3>
                  <p style={{ marginBottom: '20px' }}>
                    {submitMode === 'wordpress'
                      ? 'Your consultation request has been received and logged in our Dubai office system. Need an immediate response? Reach us directly on WhatsApp or +971 5666 28833.'
                      : 'Your request details are ready. Click below to send directly via WhatsApp or email sales@dacdubai.com (+971 5666 28833).'}
                  </p>
                  <div className="dac-btn-group" style={{ justifyContent: 'center' }}>
                    <a
                      href={`https://api.whatsapp.com/send?phone=971566628833&text=${encodeURIComponent(
                        `Hello DAC Dubai, I am ${formState.name}. Interested in ${formState.service}: ${formState.message}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="dac-btn dac-btn-primary"
                    >
                      Send via WhatsApp
                    </a>
                    <button
                      type="button"
                      className="dac-btn dac-btn-outline"
                      onClick={() => setSubmitted(false)}
                    >
                      New Inquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <h3 style={{ marginBottom: '18px' }}>Send Us a Message</h3>
                  <div className="dac-form-grid">
                    <div className="dac-field">
                      <label htmlFor="dac-name">Full Name</label>
                      <input
                        id="dac-name"
                        required
                        value={formState.name}
                        onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        placeholder="Your Name"
                      />
                    </div>
                    <div className="dac-field">
                      <label htmlFor="dac-phone">Phone / WhatsApp</label>
                      <input
                        id="dac-phone"
                        required
                        value={formState.phone}
                        onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                        placeholder="+971 50 000 0000"
                      />
                    </div>
                    <div className="dac-field">
                      <label htmlFor="dac-email">Email Address</label>
                      <input
                        id="dac-email"
                        type="email"
                        required
                        value={formState.email}
                        onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                        placeholder="you@company.ae"
                      />
                    </div>
                    <div className="dac-field">
                      <label htmlFor="dac-service">Service Requirement</label>
                      <select
                        id="dac-service"
                        value={formState.service}
                        onChange={(e) => setFormState({ ...formState, service: e.target.value })}
                      >
                        <option>Indoor LED Screen</option>
                        <option>Outdoor LED Screen</option>
                        <option>Transparent / Flexible LED Screen</option>
                        <option>LCD Video Wall / Interactive Kiosk</option>
                        <option>Rental LED Screen</option>
                        <option>2D / 3D / Pylon Signage</option>
                        <option>Large Format Printing / Vehicle Graphics</option>
                      </select>
                    </div>
                    <div className="dac-field dac-form-full">
                      <label htmlFor="dac-msg">Project Details</label>
                      <textarea
                        id="dac-msg"
                        rows={4}
                        value={formState.message}
                        onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                        placeholder="Tell us approximate screen dimensions, indoor/outdoor site, and timeline..."
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="dac-btn dac-btn-primary"
                    style={{ marginTop: '18px', width: '100%' }}
                  >
                    {submitting ? 'Sending Inquiry…' : 'Submit Consultation Request'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
