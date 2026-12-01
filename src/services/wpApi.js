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

// Static snapshot baseline timestamp — any live WP page modified after this re-parses dynamically
const SNAPSHOT_CUTOFF_MS = Date.parse('2026-11-25T12:00:00Z');

async function wpRequestJson(endpoint, { method = 'GET', body = null, timeoutMs = 7000 } = {}) {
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
      const headers = { Accept: 'application/json' };
      const init = { method, signal: controller.signal, headers };
      if (body !== null) {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
      }
      const res = await fetch(targetUrl, init);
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

async function wpFetchJson(endpoint, timeoutMs = 6000) {
  return wpRequestJson(endpoint, { method: 'GET', timeoutMs });
}

function extractWpSeo(lp, { title = '', description = '', image = '' } = {}) {
  const ds = lp?.dac_seo || {};
  const yh = lp?.yoast_head_json || {};
  const rawExcerpt = decodeHtmlEntities(
    (lp?.excerpt?.rendered || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  );
  const ogImg =
    ds.og_image ||
    yh.og_image?.[0]?.url ||
    lp?._embedded?.['wp:featuredmedia']?.[0]?.source_url ||
    image ||
    '';

  return {
    title: ds.title || yh.title || title || '',
    description: ds.description || yh.description || yh.og_description || rawExcerpt || description || '',
    ogImage: ogImg,
    canonical: ds.canonical || yh.canonical || '',
    noindex: Boolean(ds.noindex || yh.robots?.index === 'noindex'),
  };
}

function isLivePageNewer(lp, existing, rawMatch) {
  if (!existing) return true;
  if (lp?.dac_ue_tables && Object.keys(lp.dac_ue_tables).length > 0) return true;
  const baselineMs = rawMatch?.modified ? Date.parse(rawMatch.modified) : SNAPSHOT_CUTOFF_MS;
  const liveMs = lp?.modified_gmt ? Date.parse(`${lp.modified_gmt}Z`) : lp?.modified ? Date.parse(lp.modified) : 0;
  return Number.isFinite(liveMs) && Number.isFinite(baselineMs) && liveMs > baselineMs;
}

const SNAPSHOT_SYNC_LOADER = {
  structured: () => import('../data/pages-structured.json'),
  fallback: () => import('../data/pages-fallback.json'),
  projects: () => import('../data/projects.json'),
  tables: () => import('../data/tables.json'),
};

async function loadStructuredPages() {
  if (!_pagesStructured) _pagesStructured = (await SNAPSHOT_SYNC_LOADER.structured()).default;
  return _pagesStructured;
}

async function loadPagesFallback() {
  if (!_pagesFallback) _pagesFallback = (await SNAPSHOT_SYNC_LOADER.fallback()).default;
  return _pagesFallback;
}

async function loadProjectsFallback() {
  if (!_projectsFallback) _projectsFallback = (await SNAPSHOT_SYNC_LOADER.projects()).default;
  return _projectsFallback;
}

async function loadTablesFallback() {
  if (!_tablesFallback) _tablesFallback = (await SNAPSHOT_SYNC_LOADER.tables()).default;
  return _tablesFallback;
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
        const liveIsNewer = isLivePageNewer(lp, existing, rawMatch);

        if (liveIsNewer && html) {
          const cleanTitle = decodeHtmlEntities(lp.title?.rendered || existing?.title || lp.slug);
          merged.set(lp.slug, {
            id: lp.id,
            slug: lp.slug,
            title: cleanTitle,
            seo: extractWpSeo(lp, { title: cleanTitle }),
            sections: parseWpHtmlToSections(html, {
              slug: lp.slug,
              bgMap: buildBgMapFromStructured(existing),
              tablesByKey,
              liveUeTables: lp.dac_ue_tables || {},
              pageTitle: cleanTitle,
            }),
          });
        } else if (existing) {
          existing.seo = extractWpSeo(lp, { title: existing.title });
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
    const liveArr = await wpFetchJson(`/wp-json/wp/v2/pages?slug=${encodeURIComponent(cleanSlug)}&_embed=1`);
    if (Array.isArray(liveArr) && liveArr[0]) {
      const lp = liveArr[0];
      const tablesByKey = await loadTablesFallback();
      const rawPages = await loadPagesFallback();
      const rawMatch = rawPages.find((p) => p.slug === cleanSlug);
      const html = lp.content?.rendered || '';
      const liveIsNewer = isLivePageNewer(lp, existing, rawMatch);

      if (liveIsNewer) {
        const cleanTitle = decodeHtmlEntities(lp.title?.rendered || existing?.title || cleanSlug);
        let parsedSections = html
          ? parseWpHtmlToSections(html, {
              slug: lp.slug,
              bgMap: buildBgMapFromStructured(existing),
              tablesByKey,
              liveUeTables: lp.dac_ue_tables || {},
              pageTitle: cleanTitle,
            })
          : [];

        // Auto-add DAC Hero banner when a page is created with WordPress Block Editor / Classic Editor
        // (without Elementor container sections) so it matches the site design automatically.
        const hasHeroOrH1 = parsedSections.some(
          (s) => s.variant === 'hero' || s.blocks?.some((b) => b.type === 'heading' && b.level === 'h1')
        );
        if (!hasHeroOrH1) {
          const featuredBg =
            lp._embedded?.['wp:featuredmedia']?.[0]?.source_url ||
            '/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png';
          parsedSections = [
            {
              id: `${lp.slug}-auto-hero`,
              variant: 'hero',
              isDark: true,
              bgImg: toMirroredAssetUrl(featuredBg),
              bgCol: '',
              blocks: [{ type: 'heading', level: 'h1', text: cleanTitle }],
            },
            ...parsedSections,
          ];
        }

        return {
          id: lp.id,
          slug: lp.slug,
          title: cleanTitle,
          seo: extractWpSeo(lp, { title: cleanTitle }),
          sections: parsedSections,
        };
      }
      if (existing) {
        return {
          ...existing,
          seo: extractWpSeo(lp, { title: existing.title }),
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
      const items = await Promise.all(
        live.map(async (lp) => {
          const fb = bySlug.get(lp.slug) || {};
          const htmlSource = lp.dac_project_meta?.rendered_html || lp.content?.rendered || '';
          const doc =
            typeof globalThis.DOMParser !== 'undefined' && htmlSource
              ? new globalThis.DOMParser().parseFromString(htmlSource, 'text/html')
              : null;
          const htmlImgs = doc
            ? [...doc.querySelectorAll('img')]
                .map((img) => img.getAttribute('src') || '')
                .filter(Boolean)
            : [];
          const bridgeImgs = Array.isArray(lp.dac_project_meta?.attachments)
            ? lp.dac_project_meta.attachments
            : [];
          let attachedImgs = [...new Set([...htmlImgs, ...bridgeImgs])];

          // When a brand-new project is published in WP without the bridge plugin active yet,
          // read attached WP Media Library images via parent query so nothing appears blank.
          if (!attachedImgs.length && !fb.images?.length) {
            try {
              const media = await wpFetchJson(`/wp-json/wp/v2/media?parent=${lp.id}&per_page=12&_fields=source_url`, 3500);
              if (Array.isArray(media)) {
                attachedImgs = media.map((m) => m.source_url).filter(Boolean);
              }
            } catch {
              // Optional media lookup
            }
          }

          const acfValues =
            lp.dac_project_meta?.acf && typeof lp.dac_project_meta.acf === 'object'
              ? Object.values(lp.dac_project_meta.acf).filter((v) => typeof v === 'string' && v.trim())
              : [];
          const liveParas = doc
            ? [...doc.querySelectorAll('p, .elementor-widget-text-editor')]
                .map((n) => n.textContent.replace(/\s+/g, ' ').trim())
                .filter(Boolean)
            : [];
          const cleanTitle = decodeHtmlEntities((lp.title?.rendered || fb.title || '').replace(/<[^>]+>/g, '').trim());
          const combinedLiveParas = [...new Set([...liveParas, ...acfValues])];
          const hasMeaningfulLive = combinedLiveParas.some(
            (p) => p.length > 32 && p.toLowerCase() !== cleanTitle.toLowerCase()
          );
          const paras = hasMeaningfulLive ? combinedLiveParas : fb.paragraphs || combinedLiveParas;
          const mediaImg =
            lp._embedded?.['wp:featuredmedia']?.[0]?.source_url ||
            lp.dac_project_meta?.featured_url ||
            attachedImgs[0] ||
            fb.featuredImage ||
            '';
          const rawImages = attachedImgs.length ? attachedImgs : fb.images || (mediaImg ? [mediaImg] : []);
          const resolveImg = (u) => (fb.slug ? toMirroredAssetUrl(u) : u);
          return {
            ...fb,
            id: lp.id,
            slug: lp.slug,
            title: cleanTitle,
            seo: extractWpSeo(lp, {
              title: `${cleanTitle} – Projects – DAC Dubai`,
              description: paras[0] || '',
              image: mediaImg,
            }),
            date: lp.date || fb.date,
            paragraphs: paras.length ? paras : fb.paragraphs || [],
            images: rawImages.map(resolveImg),
            featuredImage: resolveImg(mediaImg),
          };
        })
      );
      return items;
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

  const excerptText =
    rawExcerpt || decodeHtmlEntities(rawContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 180);
  const seo = extractWpSeo(lp, {
    title: rawTitle || lp.slug,
    description: excerptText,
    image: mediaUrl,
  });

  return {
    id: lp.id,
    slug: lp.slug,
    title: rawTitle || lp.slug,
    seoTitle: seo.title || rawTitle,
    seoDescription: seo.description || excerptText,
    seoImage: seo.ogImage || mediaUrl,
    seoNoindex: seo.noindex,
    date: lp.date || '',
    formattedDate,
    author: lp._embedded?.author?.[0]?.name || 'DAC Editorial Team',
    readingMinutes,
    categories,
    tags: [...new Set([...wpCategories, ...wpTags])],
    excerpt: excerptText,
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

/**
 * Submit a consultation inquiry to the WordPress REST endpoint (`dac/v1/contact`).
 */
export async function submitContactInquiry(payload) {
  return wpRequestJson('/wp-json/dac/v1/contact', {
    method: 'POST',
    body: payload,
    timeoutMs: 9000,
  });
}
