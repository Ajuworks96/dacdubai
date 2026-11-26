import { Link } from 'react-router-dom';
import { FOOTER_QUICK_LINKS, FOOTER_SERVICES, SITE_LOGO } from '../data/navigation';

export default function Footer() {
  return (
    <footer className="dac-footer">
      <div className="dac-container">
        <div className="dac-footer-main">
          <div>
            <Link to="/" aria-label="DAC Dubai Home">
              <img src={SITE_LOGO} alt="DAC LED Advertising L.L.C" className="dac-footer-logo" />
            </Link>
            <p className="dac-footer-about">
              Trusted supplier of indoor and outdoor LED screens, digital signage, LCD video walls, rental screens, and exhibition display branding in Dubai and across the UAE.
            </p>
          </div>

          <div>
            <h6>Services</h6>
            <ul className="dac-footer-list">
              {FOOTER_SERVICES.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h6>Quick Links</h6>
            <ul className="dac-footer-list">
              {FOOTER_QUICK_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h6>Get In Touch</h6>
            <ul className="dac-footer-list">
              <li>
                <a href="mailto:sales@dacdubai.com">
                  <i className="far fa-envelope" aria-hidden="true" />
                  <span>sales@dacdubai.com</span>
                </a>
              </li>
              <li>
                <a href="tel:+971566628833">
                  <i className="fas fa-phone-alt" aria-hidden="true" />
                  <span>+971 5666 28833</span>
                </a>
              </li>
              <li>
                <span>
                  <i className="far fa-clock" aria-hidden="true" />
                  <span>Mon - Sat (9 am - 7 pm)</span>
                </span>
              </li>
              <li>
                <span>
                  <i className="fas fa-map-marker-alt" aria-hidden="true" />
                  <span>Al Khabaisi, Abu Hail, Dubai</span>
                </span>
              </li>
            </ul>
          </div>

          <div>
            <iframe
              className="dac-footer-map"
              loading="lazy"
              title="DAC LED ADVERTISING L.L.C"
              aria-label="DAC LED ADVERTISING L.L.C"
              src="https://maps.google.com/maps?q=DAC%20LED%20ADVERTISING%20L.L.C&t=m&z=12&output=embed&iwloc=near"
            />
          </div>
        </div>
      </div>

      <div className="dac-footer-bottom">
        <div className="dac-container">
          © 2026 DAC LED Advertising L.L.C — All Rights Reserved.
        </div>
      </div>
    </footer>
  );
}
