import { parseWpHtmlToSections, decodeHtmlEntities } from '../utils/wpContentParser';
import {
  getWpBaseUrl,
  loadRuntimeWpConfig,
  shouldUseSameOriginProxy,
  toMirroredAssetUrl,
} from '../utils/wpUrl';

let _pagesStructured = null;
let _pagesFallback = null;
let _projectsFallback = null;
let _tablesFallback = null;

async function loadStructuredPages() {
  if (!_pagesStructured) _pagesStructured = (await import('../data/pages-structured.json')).default;
  return _pagesStructured;
}

async function loadPagesFallback() {
  if (!_pagesFallback) _pagesFallback = (await import('../data/pages-fallback.json')).default;
  return _pagesFallback;
}

async function loadProjectsFallback() {
  if (!_projectsFallback) _projectsFallback = (await import('../data/projects.json')).default;
  return _projectsFallback;
}

async function loadTablesFallback() {
  if (!_tablesFallback) _tablesFallback = (await import('../data/tables.json')).default;
  return _tablesFallback;
}

async function wpFetchJson(endpoint, timeoutMs = 6000) {
  await loadRuntimeWpConfig();
  const baseUrl = getWpBaseUrl();
  const useProxy = shouldUseSameOriginProxy();
  const urls = useProxy
    ? [endpoint, ...(baseUrl ? [`${baseUrl}${endpoint}`] : [])]
    : [...(baseUrl ? [`${baseUrl}${endpoint}`] : []), endpoint];

  let lastErr = null;
  for (const targetUrl of [...new Set(urls)]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(targetUrl, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || ct.includes('text/html')) {
        throw new Error(`WP HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr || new Error('WordPress API unavailable');
}

function buildBgMapFromStructured(structuredPage) {
  const map = {};
  if (!structuredPage?.sections) return map;
  for (const s of structuredPage.sections) {
    if (s.id && (s.bgImg || s.bgCol)) {
      map[s.id] = { ...(s.bgImg ? { bgImg: s.bgImg } : {}), ...(s.bgCol ? { bgCol: s.bgCol } : {}) };
    }
    for (const b of s.blocks || []) {
      if (b.type === 'flipGrid') {
        for (const f of b.items || []) {
          if (f.id && f.frontImg) map[f.id] = { bgImg: f.frontImg };
        }
      }
    }
  }
  return map;
}

export async function fetchSiteChrome() {
  try {
    const custom = await wpFetchJson('/wp-json/dac/v1/site-data', 3000);
    if (custom?.headerHtml || custom?.footerHtml) return custom;
  } catch {
    // Pure React Navbar & Footer handle chrome
  }
  return {};
}

export async function fetchAllPages() {
  const structuredMap = await loadStructuredPages();
  const tablesByKey = await loadTablesFallback();
  const list = Object.values(structuredMap);

  try {
    const live = await wpFetchJson('/wp-json/wp/v2/pages?per_page=100');
    if (Array.isArray(live) && live.length > 0) {
      const merged = new Map(list.map((p) => [p.slug, p]));
      const rawPages = await loadPagesFallback();
      const rawBySlug = new Map(rawPages.map((r) => [r.slug, r]));

      for (const lp of live) {
        const html = lp.content?.rendered || '';
        const existing = merged.get(lp.slug);
        const rawMatch = rawBySlug.get(lp.slug);
        const liveIsNewer =
          !existing ||
          (lp.modified && rawMatch?.modified && new Date(lp.modified) > new Date(rawMatch.modified)) ||
          (lp.dac_ue_tables && Object.keys(lp.dac_ue_tables).length > 0);

        if (liveIsNewer && html) {
          merged.set(lp.slug, {
            id: lp.id,
            slug: lp.slug,
            title: decodeHtmlEntities(lp.title?.rendered || existing?.title || lp.slug),
            sections: parseWpHtmlToSections(html, {
              slug: lp.slug,
              bgMap: buildBgMapFromStructured(existing),
              tablesByKey,
              liveUeTables: lp.dac_ue_tables || {},
              pageTitle: lp.title?.rendered || existing?.title || lp.slug,
            }),
          });
        }
      }
      return [...merged.values()];
    }
  } catch {
    // Offline fallback snapshot
  }
  return list;
}

export async function fetchPageBySlug(slug) {
  const cleanSlug = (slug || 'home').replace(/^\/+|\/+$/g, '');
  const structuredMap = await loadStructuredPages();
  const existing = structuredMap[cleanSlug] || null;

  try {
    const liveArr = await wpFetchJson(`/wp-json/wp/v2/pages?slug=${encodeURIComponent(cleanSlug)}`);
    if (Array.isArray(liveArr) && liveArr[0]) {
      const lp = liveArr[0];
      const tablesByKey = await loadTablesFallback();
      const rawPages = await loadPagesFallback();
      const rawMatch = rawPages.find((p) => p.slug === cleanSlug);
      const html = lp.content?.rendered || '';
      const liveIsNewer =
        !existing ||
        (lp.modified && rawMatch?.modified && new Date(lp.modified) > new Date(rawMatch.modified)) ||
        (lp.dac_ue_tables && Object.keys(lp.dac_ue_tables).length > 0);

      if (liveIsNewer && html) {
        return {
          id: lp.id,
          slug: lp.slug,
          title: decodeHtmlEntities(lp.title?.rendered || existing?.title || cleanSlug),
          sections: parseWpHtmlToSections(html, {
            slug: lp.slug,
            bgMap: buildBgMapFromStructured(existing),
            tablesByKey,
            liveUeTables: lp.dac_ue_tables || {},
            pageTitle: lp.title?.rendered || existing?.title || cleanSlug,
          }),
        };
      }
    }
  } catch {
    // Offline / static snapshot fallback
  }

  if (existing) return existing;

  const rawPages = await loadPagesFallback();
  const foundRaw = rawPages.find((p) => p.slug === cleanSlug);
  if (!foundRaw) return null;
  const tablesByKey = await loadTablesFallback();
  return {
    id: foundRaw.id,
    slug: foundRaw.slug,
    title: foundRaw.title,
    sections: parseWpHtmlToSections(foundRaw.contentHtml, {
      slug: foundRaw.slug,
      tablesByKey,
      pageTitle: foundRaw.title,
    }),
  };
}

export async function getTablesForPage(slug, liveUeTables = null) {
  const all = await loadTablesFallback();
  const result = {};
  for (const v of Object.values(all)) {
    if (v.slug === slug) result[v.widgetId] = v;
  }
  if (liveUeTables && typeof liveUeTables === 'object') {
    Object.assign(result, liveUeTables);
  }
  return result;
}

export async function fetchAllProjects() {
  const fallback = await loadProjectsFallback();
  try {
    const live = await wpFetchJson('/wp-json/wp/v2/project?per_page=100&_embed=1');
    if (Array.isArray(live) && live.length > 0) {
      const bySlug = new Map(fallback.map((p) => [p.slug, p]));
      return live.map((lp) => {
        const fb = bySlug.get(lp.slug) || {};
        const doc =
          typeof globalThis.DOMParser !== 'undefined' && lp.content?.rendered
            ? new globalThis.DOMParser().parseFromString(lp.content.rendered, 'text/html')
            : null;
        const imgs = doc
          ? [...doc.querySelectorAll('img')].map((img) => toMirroredAssetUrl(img.getAttribute('src') || '')).filter(Boolean)
          : fb.images || [];
        const liveParas = doc
          ? [...doc.querySelectorAll('p, .elementor-widget-text-editor')].map((n) => n.textContent.trim()).filter(Boolean)
          : [];
        const cleanTitle = decodeHtmlEntities((lp.title?.rendered || fb.title || '').replace(/<[^>]+>/g, '').trim());
        const hasMeaningfulLive = liveParas.some(
          (p) => p.length > 32 && p.toLowerCase() !== cleanTitle.toLowerCase()
        );
        const paras = hasMeaningfulLive ? liveParas : fb.paragraphs || liveParas;
        const mediaImg = lp._embedded?.['wp:featuredmedia']?.[0]?.source_url || fb.featuredImage || imgs[0] || '';
        return {
          ...fb,
          id: lp.id,
          slug: lp.slug,
          title: cleanTitle,
          date: lp.date || fb.date,
          paragraphs: paras.length ? paras : fb.paragraphs || [],
          images: imgs.length ? imgs : fb.images || [],
          featuredImage: toMirroredAssetUrl(mediaImg),
        };
      });
    }
  } catch {
    // Verified projects fallback
  }
  return fallback.map((p) => ({
    ...p,
    featuredImage: toMirroredAssetUrl(p.featuredImage),
    images: (p.images || []).map(toMirroredAssetUrl),
  }));
}

export async function fetchProjectBySlug(slug) {
  const clean = (slug || '').replace(/^\/+|\/+$/g, '');
  const list = await fetchAllProjects();
  return list.find((p) => p.slug === clean) || null;
}

function normalizeWpPost(lp) {
  const rawTitle = decodeHtmlEntities((lp.title?.rendered || '').replace(/<[^>]+>/g, '').trim());
  const rawExcerpt = decodeHtmlEntities((lp.excerpt?.rendered || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const rawContent = lp.content?.rendered || '';
  const plainWords = rawContent.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(plainWords / 200));

  const mediaUrl =
    lp._embedded?.['wp:featuredmedia']?.[0]?.source_url ||
    rawContent.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ||
    '';

  const wpCategories = (lp._embedded?.['wp:term']?.[0] || []).map((c) => decodeHtmlEntities(c.name)).filter(Boolean);
  const wpTags = (lp._embedded?.['wp:term']?.[1] || []).map((t) => decodeHtmlEntities(t.name)).filter(Boolean);
  const categories = wpCategories.length ? wpCategories : wpTags;

  let formattedDate = '';
  if (lp.date) {
    const d = new Date(lp.date);
    if (!Number.isNaN(d.getTime())) {
      formattedDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }

  return {
    id: lp.id,
    slug: lp.slug,
    title: rawTitle || lp.slug,
    seoTitle: rawTitle,
    date: lp.date || '',
    formattedDate,
    author: lp._embedded?.author?.[0]?.name || 'DAC Editorial Team',
    readingMinutes,
    categories,
    tags: [...new Set([...wpCategories, ...wpTags])],
    excerpt: rawExcerpt || decodeHtmlEntities(rawContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 180),
    featuredImage: mediaUrl,
    contentHtml: rawContent,
  };
}

/**
 * Fetch Blog Posts strictly from the live WordPress REST API (`wp/v2/posts`).
 * Zero static dummy blogs are injected: when WP has 0 published posts, returns `[]`.
 */
export async function fetchAllBlogs() {
  const res = await fetchBlogsState();
  return res.posts;
}

export async function fetchBlogsState() {
  await loadRuntimeWpConfig();
  const wpBaseUrl = getWpBaseUrl();
  try {
    const live = await wpFetchJson('/wp-json/wp/v2/posts?per_page=100&_embed=1');
    if (Array.isArray(live)) {
      const posts = live.map(normalizeWpPost);
      return { posts, status: posts.length ? 'ok' : 'empty', wpBaseUrl };
    }
    return { posts: [], status: 'empty', wpBaseUrl };
  } catch (err) {
    return { posts: [], status: 'error', error: err?.message || 'Unable to connect to WordPress', wpBaseUrl };
  }
}

export async function fetchBlogBySlug(slug) {
  const clean = (slug || '').replace(/^\/+|\/+$/g, '').replace(/\.html$/i, '');
  if (!clean) return null;
  try {
    const arr = await wpFetchJson(`/wp-json/wp/v2/posts?slug=${encodeURIComponent(clean)}&_embed=1`);
    if (Array.isArray(arr) && arr[0]) return normalizeWpPost(arr[0]);
  } catch {
    // Handled cleanly in BlogDetailPage
  }
  return null;
}
