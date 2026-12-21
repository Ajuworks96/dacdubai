import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchAllBlogs, fetchBlogBySlug } from '../services/wpApi';
import { applyPageSeo } from '../utils/seo';
import { attachWpImageFallbacks, handleWpImageError, prepareWpHtml, toCssBgFallback, toMirroredAssetUrl } from '../utils/wpUrl';

export default function BlogDetailPage() {
  const { slug } = useParams();
  const proseRef = useRef(null);
  const [post, setPost] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchBlogBySlug(slug), fetchAllBlogs()]).then(([current, all]) => {
      if (!active) return;
      setPost(current);
      setRelated((all || []).filter((b) => b.slug !== current?.slug).slice(0, 3));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (post?.title) {
      applyPageSeo({
        title: `${post.seoTitle || post.title} | DAC Dubai Journal`,
        description: post.seoDescription || post.excerpt || '',
        canonicalPath: `/blogs/${post.slug}/`,
        image: post.seoImage || post.featuredImage,
        type: 'article',
        noindex: post.seoNoindex,
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.seoTitle || post.title,
          description: post.seoDescription || post.excerpt || '',
          datePublished: post.date || undefined,
          author: { '@type': 'Organization', name: post.author || 'DAC Editorial Team' },
          publisher: { '@type': 'Organization', name: 'DAC LED Advertising Dubai' },
        },
      });
      document.body.className = 'dac-page-blog-detail';
    }
    if (post?.contentHtml && proseRef.current) {
      attachWpImageFallbacks(proseRef.current);
    }
  }, [post]);

  if (loading) {
    return (
      <section className="dac-section" style={{ textAlign: 'center', minHeight: '420px' }}>
        <div className="dac-container">
          <p style={{ color: 'var(--dac-blue)', fontWeight: 600 }}>Loading article from WordPress…</p>
        </div>
      </section>
    );
  }

  if (!post) {
    return (
      <section className="dac-section is-subtle" style={{ minHeight: '460px' }}>
        <div className="dac-container">
          <div className="dac-blog-empty-card">
            <div className="dac-blog-empty-icon">
              <i className="far fa-file-alt" aria-hidden="true" />
            </div>
            <h1>Article Not Found</h1>
            <p>The requested blog post could not be found in WordPress.</p>
            <Link to="/blog/" className="dac-btn dac-btn-primary">
              Back to All Articles
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const copyLink = () => {
    if (navigator.clipboard && shareUrl) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <main>
      <div className="dac-reading-bar" style={{ width: `${progress}%` }} aria-hidden="true" />

      <section
        className="page-hero dac-animate-up"
        style={
          post.featuredImage
            ? { backgroundImage: toCssBgFallback(post.featuredImage) }
            : undefined
        }
      >
        <div className="dac-container page-hero-inner">
          <div className="dac-breadcrumb">
            <Link to="/">Home</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <Link to="/blog/">Blogs</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <span>{post.title}</span>
          </div>
          <h1>{post.title}</h1>
          <div className="dac-blog-hero-meta">
            {post.categories?.[0] ? <span className="dac-badge">{post.categories[0]}</span> : null}
            {post.author ? (
              <span>
                <i className="far fa-user" aria-hidden="true" /> {post.author}
              </span>
            ) : null}
            {post.formattedDate ? (
              <span>
                <i className="far fa-calendar-alt" aria-hidden="true" /> {post.formattedDate}
              </span>
            ) : null}
            <span>
              <i className="far fa-clock" aria-hidden="true" /> {post.readingMinutes} min read
            </span>
          </div>
        </div>
      </section>

      <article className="dac-blog-reader">
        {post.featuredImage ? (
          <img
            className="dac-blog-reader__cover"
            src={toMirroredAssetUrl(post.featuredImage)}
            alt={post.title}
            loading="eager"
            decoding="async"
            onError={(e) => handleWpImageError(e, post.featuredImage)}
          />
        ) : null}

        <div
          ref={proseRef}
          className="dac-blog-reader__prose"
          dangerouslySetInnerHTML={{ __html: prepareWpHtml(post.contentHtml) }}
        />

        <div className="dac-blog-article__footer">
          <div className="dac-blog-tags">
            {(post.tags || []).map((t) => (
              <span key={t} className="dac-blog-tag-btn" style={{ cursor: 'default' }}>
                {t}
              </span>
            ))}
          </div>

          <div className="dac-blog-share">
            <span>Share Article</span>
            <button type="button" onClick={copyLink} className="dac-blog-share-btn">
              <i className="fas fa-link" aria-hidden="true" /> {copied ? 'Copied' : 'Copy Link'}
            </button>
            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${post.title} — ${shareUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              className="contact-social-btn"
            >
              <i className="fab fa-whatsapp" aria-hidden="true" />
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on LinkedIn"
              className="contact-social-btn"
            >
              <i className="fab fa-linkedin-in" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="dac-blog-cta">
          <div>
            <h2>Need Custom LED Displays or Digital Signage?</h2>
            <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.88)' }}>
              Talk with DAC Dubai&apos;s engineering team for site surveys and tailored technical proposals.
            </p>
          </div>
          <Link to="/contact-us/" className="dac-cta-btn">
            Request Consultation <i className="fas fa-arrow-right" aria-hidden="true" />
          </Link>
        </div>

        {related.length > 0 ? (
          <section style={{ marginTop: '56px' }}>
            <h2 className="dac-section-heading">More From WordPress Journal</h2>
            <div className="dac-blog-grid-v2">
              {related.map((r) => (
                <Link key={r.slug} to={`/blogs/${r.slug}/`} className="dac-blog-card-v2">
                  <div className="dac-blog-card-v2__media">
                    {r.featuredImage ? (
                      <img
                        src={toMirroredAssetUrl(r.featuredImage)}
                        alt={r.title}
                        loading="eager"
                        decoding="async"
                        onError={(e) => handleWpImageError(e, r.featuredImage)}
                      />
                    ) : (
                      <div className="dac-blog-fallback-bg">DAC INSIGHTS</div>
                    )}
                  </div>
                  <div className="dac-blog-card-v2__body">
                    <div className="dac-blog-meta-row">
                      {r.formattedDate ? <span>{r.formattedDate}</span> : null}
                      <span>{r.readingMinutes} min read</span>
                    </div>
                    <h3>{r.title}</h3>
                    <div className="dac-blog-card__footer">
                      <span>Read Article</span>
                      <span className="dac-project-card__arrow" aria-hidden="true">
                        <i className="fas fa-arrow-right" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </main>
  );
}
