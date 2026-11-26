import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchBlogsState } from '../services/wpApi';
import { applyPageSeo } from '../utils/seo';
import { handleWpImageError, toMirroredAssetUrl } from '../utils/wpUrl';

export default function BlogListPage() {
  const [blogs, setBlogs] = useState([]);
  const [status, setStatus] = useState('loading');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const loadPosts = useCallback(async () => {
    setStatus('loading');
    const res = await fetchBlogsState();
    setBlogs(res.posts);
    setStatus(res.status);
  }, []);

  useEffect(() => {
    applyPageSeo({
      title: 'Journal & Insights – DAC Dubai | LED Screens & Digital Signage',
      description:
        'Expert insights on indoor and outdoor LED screens, COB/GOB technology, retail video walls, and digital signage engineering in Dubai & UAE.',
      canonicalPath: '/blog/',
      image: '/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png',
    });
    document.body.className = 'dac-page-blog';
    loadPosts();
  }, [loadPosts]);

  const categories = useMemo(() => {
    const counts = new Map();
    for (const post of blogs) {
      for (const c of post.categories?.length ? post.categories : post.tags || []) {
        counts.set(c, (counts.get(c) || 0) + 1);
      }
    }
    return ['All', ...counts.keys()];
  }, [blogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogs.filter((b) => {
      const catList = b.categories?.length ? b.categories : b.tags || [];
      const matchesCat = activeCategory === 'All' || catList.includes(activeCategory);
      const matchesQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        (b.excerpt || '').toLowerCase().includes(q) ||
        catList.some((c) => c.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [blogs, search, activeCategory]);

  const featuredPost = filtered[0] || null;
  const gridPosts = filtered.length > 1 ? filtered.slice(1) : [];

  return (
    <main>
      <section
        className="page-hero dac-animate-up"
        style={{ backgroundImage: 'url("/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png")' }}
      >
        <div className="dac-container page-hero-inner">
          <div className="dac-breadcrumb">
            <Link to="/">Home</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <span>Blogs</span>
          </div>
          <h1>Insights &amp; Industry Journal</h1>
          <p className="page-hero-lead">
            Expert perspectives on fine-pitch LED engineering, outdoor digital signage, retail video walls, and exhibition display branding across the UAE — synced live from WordPress.
          </p>
        </div>
      </section>

      <section className="dac-section is-subtle" style={{ minHeight: '420px' }}>
        <div className="dac-container">
          {status === 'loading' ? (
            <div className="dac-blog-empty-card">
              <div className="dac-blog-empty-icon">
                <i className="fas fa-spinner fa-spin" aria-hidden="true" />
              </div>
              <h2>Loading Latest Articles…</h2>
              <p>Fetching live posts from your WordPress editorial backend.</p>
            </div>
          ) : blogs.length === 0 ? (
            <div className="dac-blog-empty-card">
              <div className="dac-blog-empty-icon">
                <i className="far fa-newspaper" aria-hidden="true" />
              </div>
              <span className="dac-badge">WordPress Headless Sync Active</span>
              <h2>No Published Blog Articles Yet</h2>
              <p>
                {status === 'error'
                  ? 'Could not reach the WordPress REST API from this browser session. Verify your WordPress backend URL and CORS/proxy configuration.'
                  : 'All mock/dummy placeholder blogs have been removed. Every article you publish inside WordPress Posts will appear here dynamically with featured imagery, categories, and reading time.'}
              </p>
              <div className="dac-btn-group" style={{ justifyContent: 'center', marginTop: '20px' }}>
                <button type="button" onClick={loadPosts} className="dac-btn dac-btn-primary">
                  <i className="fas fa-sync-alt" aria-hidden="true" /> Refresh Articles
                </button>
                <Link to="/projects/" className="dac-btn dac-btn-outline">
                  Explore Completed Projects
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Clean Search & Dynamic Category Toolbar */}
              <div className="dac-blog-toolbar-v2">
                <div className="dac-blog-search">
                  <i className="fas fa-search" aria-hidden="true" />
                  <input
                    type="search"
                    placeholder="Search WordPress articles, guides, or topics..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="dac-blog-count">
                  {filtered.length} {filtered.length === 1 ? 'article' : 'articles'}
                </div>
              </div>

              {categories.length > 1 ? (
                <div className="dac-blog-cats-row">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`dac-blog-tag-btn ${activeCategory === cat ? 'active' : ''}`}
                      onClick={() => setActiveCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              ) : null}

              {filtered.length === 0 ? (
                <div className="dac-blog-empty-card">
                  <h2>No Matching Articles</h2>
                  <p>Try clearing your search filter to see all published posts.</p>
                  <button
                    type="button"
                    className="dac-btn dac-btn-primary"
                    onClick={() => {
                      setSearch('');
                      setActiveCategory('All');
                    }}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <>
                  {/* Editorial Featured Lead Card */}
                  {featuredPost ? (
                    <Link to={`/blogs/${featuredPost.slug}/`} className="dac-blog-featured">
                      <div className="dac-blog-featured__media">
                        {featuredPost.featuredImage ? (
                          <img
                            src={toMirroredAssetUrl(featuredPost.featuredImage)}
                            alt={featuredPost.title}
                            loading="eager"
                            decoding="async"
                            onError={(e) => handleWpImageError(e, featuredPost.featuredImage)}
                          />
                        ) : (
                          <div className="dac-blog-fallback-bg">DAC JOURNAL</div>
                        )}
                      </div>

                      <div className="dac-blog-featured__body">
                        <div className="dac-blog-meta-row">
                          <span className="dac-badge">
                            {featuredPost.categories?.[0] || featuredPost.tags?.[0] || 'Featured'}
                          </span>
                          {featuredPost.formattedDate ? <span>{featuredPost.formattedDate}</span> : null}
                          <span>{featuredPost.readingMinutes} min read</span>
                        </div>
                        <h2>{featuredPost.title}</h2>
                        <p>{featuredPost.excerpt}</p>
                        <div className="dac-blog-card__footer" style={{ marginTop: 'auto' }}>
                          <span className="dac-blog-author">By {featuredPost.author}</span>
                          <span className="dac-blog-readmore">
                            Read Article <i className="fas fa-arrow-right" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ) : null}

                  {/* Uniform Equal-Height Card Grid */}
                  {gridPosts.length > 0 ? (
                    <div className="dac-blog-grid-v2">
                      {gridPosts.map((post) => (
                        <Link key={post.slug} to={`/blogs/${post.slug}/`} className="dac-blog-card-v2">
                          <div className="dac-blog-card-v2__media">
                            {post.featuredImage ? (
                              <img
                                src={toMirroredAssetUrl(post.featuredImage)}
                                alt={post.title}
                                loading="eager"
                                decoding="async"
                                onError={(e) => handleWpImageError(e, post.featuredImage)}
                              />
                            ) : (
                              <div className="dac-blog-fallback-bg">DAC INSIGHTS</div>
                            )}
                            <span className="dac-project-card__badge">
                              {post.categories?.[0] || post.tags?.[0] || 'Insights'}
                            </span>
                          </div>

                          <div className="dac-blog-card-v2__body">
                            <div className="dac-blog-meta-row">
                              {post.formattedDate ? <span>{post.formattedDate}</span> : null}
                              <span>{post.readingMinutes} min read</span>
                            </div>
                            <h3>{post.title}</h3>
                            <p>{post.excerpt}</p>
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
                  ) : null}
                </>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
