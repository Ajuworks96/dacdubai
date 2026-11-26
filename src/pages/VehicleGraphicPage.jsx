import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { applyPageSeo } from '../utils/seo';

export default function VehicleGraphicPage() {
  useEffect(() => {
    applyPageSeo({
      title: 'Vehicle Graphic Service in Dubai | DAC Dubai',
      description:
        'Turn your fleet into moving billboards across Dubai and the UAE with custom vehicle graphics and vinyl wrapping by DAC Dubai.',
      canonicalPath: '/services/vehicle-graphic-service.html',
      image: '/services/images/vehicle-graphics-service.jpg',
    });
    document.body.className = 'dac-page-vehicle';
  }, []);

  return (
    <main>
      <section className="dac-blog-hero">
        <div className="dac-blog-hero__eyebrow">Our Services</div>
        <h1 className="dac-blog-hero__title">Vehicle Graphic Service</h1>
        <nav className="dac-blog-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/services/">Our Services</Link>
          <span>/</span>
          <span>Vehicle Graphic Service</span>
        </nav>
      </section>

      <section className="dac-blog-article">
        <img
          src="/services/images/vehicle-graphics-service.jpg"
          alt="Vehicle Graphic Service in Dubai"
          className="dac-blog-article__cover"
        />
        <h2
          style={{
            fontFamily: 'Gilroy, DM Sans, sans-serif',
            fontSize: '30px',
            fontWeight: 600,
            color: '#0531A0',
            marginBottom: '16px',
          }}
        >
          Vehicle Graphic Service
        </h2>
        <div className="dac-blog-article__content">
          <p>
            Turn your vehicles into moving billboards with our vehicle graphic services, effectively reaching
            your target audience on the go and maximizing brand exposure. Harness the power of mobile
            advertising with our vehicle graphic services, transforming your fleet into eye-catching moving
            billboards that effortlessly capture attention, ensuring your brand message travels far and wide.
          </p>
        </div>

        <div className="dac-blog-cta">
          <h2>WE&apos;LL HELP YOUR BUSINESS TO GET ON A NEW STAGE!</h2>
          <Link to="/contact-us/" className="dac-cta-btn">
            Contact Us <i className="fas fa-paper-plane" />
          </Link>
        </div>
      </section>
    </main>
  );
}
