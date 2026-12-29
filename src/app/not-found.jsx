import Link from 'next/link';
import { buildPageMetadata } from '../lib/seoConfig';

export const metadata = buildPageMetadata({
  title: 'Page Not Found – DAC Dubai',
  noindex: true,
});

export default function NotFoundPage() {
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
