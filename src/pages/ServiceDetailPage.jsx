import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchPageBySlug } from '../services/wpApi';
import { applyPageSeo } from '../utils/seo';
import SectionRenderer from '../components/sections/SectionRenderer';

export default function ServiceDetailPage({ slugOverride = '' }) {
  const { slug: paramSlug, '*': wildcardSlug } = useParams();
  const rawSlug = (slugOverride || paramSlug || wildcardSlug || '').replace(/^\/+|\/+$/g, '');
  const slug = rawSlug.includes('/') ? rawSlug.split('/').pop() : rawSlug;
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPageBySlug(slug).then((res) => {
      if (!active) return;
      setPage(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (page?.title) {
      const firstRich = page.sections?.flatMap((s) => s.blocks || []).find((b) => b.type === 'richText' && b.text)?.text || '';
      const heroBg = page.sections?.[0]?.bgImg || '';
      applyPageSeo({
        title: page.seo?.title || `${page.title} – DAC Dubai`,
        description: page.seo?.description || firstRich,
        canonicalPath: slug ? `/${slug}/` : '/',
        image: page.seo?.ogImage || heroBg,
        noindex: page.seo?.noindex,
      });
    } else if (!loading) {
      applyPageSeo({
        title: 'Page Not Found – DAC Dubai',
        noindex: true,
      });
    }
  }, [page, loading, slug]);

  if (loading) {
    return (
      <section className="dac-section" style={{ textAlign: 'center', minHeight: '420px' }}>
        <div className="dac-container">
          <p style={{ color: 'var(--dac-blue)', fontWeight: 600 }}>Loading content…</p>
        </div>
      </section>
    );
  }

  if (!page) {
    return (
      <section className="dac-section" style={{ textAlign: 'center', minHeight: '420px' }}>
        <div className="dac-container">
          <h1>Page Not Found</h1>
          <p>The page you requested could not be found.</p>
          <a href="/" className="dac-btn dac-btn-primary">
            Back to Home
          </a>
        </div>
      </section>
    );
  }

  return <SectionRenderer sections={page.sections || []} pageTitle={page.title} />;
}
