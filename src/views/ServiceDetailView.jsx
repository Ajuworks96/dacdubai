'use client';

import Link from 'next/link';
import SectionRenderer from '../components/sections/SectionRenderer';

export default function ServiceDetailView({ page = null }) {
  if (!page) {
    return (
      <section className="dac-section" style={{ textAlign: 'center', minHeight: '420px' }}>
        <div className="dac-container">
          <h1>Page Not Found</h1>
          <p>The page you requested could not be found.</p>
          <Link href="/" className="dac-btn dac-btn-primary">
            Back to Home
          </Link>
        </div>
      </section>
    );
  }

  return <SectionRenderer sections={page.sections || []} pageTitle={page.title} />;
}
