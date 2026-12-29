'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function VehicleGraphicView() {
  useEffect(() => {
    document.body.className = 'dac-page-vehicle';
  }, []);

  return (
    <>
      <section
        className="page-hero dac-animate-up"
        style={{ backgroundImage: 'url("/services/images/vehicle-graphics-service.jpg")' }}
      >
        <div className="dac-container page-hero-inner">
          <div className="dac-breadcrumb">
            <Link href="/">Home</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <Link href="/services/">Services</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <span>Vehicle Graphic Service</span>
          </div>
          <h1>Vehicle Graphic Service</h1>
          <p className="page-hero-lead">
            Transform commercial fleets, delivery vans, and corporate vehicles into high-impact mobile billboards across Dubai and the UAE.
          </p>
        </div>
      </section>

      <section className="dac-section">
        <div className="dac-container">
          <div className="dac-split">
            <div className="dac-media-frame">
              <img
                src="/services/images/vehicle-graphics-service.jpg"
                alt="Vehicle Graphic Service in Dubai"
                loading="eager"
                decoding="async"
              />
            </div>

            <div className="dac-split-col">
              <h2 className="dac-section-heading">Mobile Fleet Branding &amp; Vinyl Wrapping</h2>
              <p>
                Turn your vehicles into moving billboards with our vehicle graphic services, effectively reaching your target audience on the go and maximizing brand exposure. Harness the power of mobile advertising with weatherproof cast vinyl wraps engineered for GCC heat and outdoor durability.
              </p>
              <div className="dac-btn-group">
                <Link href="/contact-us/" className="dac-btn dac-btn-primary">
                  Request Quote
                </Link>
                <Link href="/printing/" className="dac-btn dac-btn-outline">
                  Explore Printing Services
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
