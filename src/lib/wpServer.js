import fs from 'node:fs';
import path from 'node:path';
import { ensureServerDomParser } from './serverDom';
import { decodeHtmlEntities, parseWpHtmlToSections } from '../utils/wpContentParser';
import { toMirroredAssetUrl } from '../utils/wpUrl';

const SNAPSHOT_CUTOFF_MS = Date.parse('2026-11-25T12:00:00Z');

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

export function getServerWpBaseUrl() {
  const envUrl =
    process.env.WP_BASE_URL ||
    process.env.NEXT_PUBLIC_WP_BASE_URL ||
    process.env.VITE_WP_BASE_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');

  try {
    const cfgPath = path.join(process.cwd(), 'public', 'wp-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (cfg?.wpBaseUrl) return String(cfg.wpBaseUrl).replace(/\/$/, '');
    }
  } catch {
    // Fallback cleanly
  }
  return 'https://dacdubai.com';
}

async function wpServerFetchJson(endpoint, { revalidate = 60, timeoutMs = 6000, skipNextCache = false } = {}) {
  const baseUrl = getServerWpBaseUrl();
  const targetUrl = `${baseUrl}${endpoint}`;
  const res = await fetch(targetUrl, {
    ...(skipNextCache ? { cache: 'no-store' } : { next: { revalidate } }),
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!res.ok || ct.includes('text/html')) {
    throw new Error(`WP HTTP ${res.status}`);
  }
  return await res.json();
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

  const candidateTitle = ds.title || yh.title || '';
  const safeSeoTitle =
    lp?.slug === 'home' && candidateTitle.trim().toLowerCase() === 'home'
      ? ''
      : candidateTitle;

  return {
    title: safeSeoTitle,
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

export async function getServerAllPages() {
  ensureServerDomParser();
  const structuredMap = await loadStructuredPages();
  const tablesByKey = await loadTablesFallback();
  const list = Object.values(structuredMap);

  try {
    const live = await wpServerFetchJson('/wp-json/wp/v2/pages?per_page=100', {
      skipNextCache: true,
    });
    if (Array.isArray(live) && live.length > 0) {
      const merged = new Map(list.map((p) => [p.slug, { ...p }]));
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
            modified: lp.modified_gmt || lp.modified || '',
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
          existing.modified = lp.modified_gmt || lp.modified || '';
          existing.seo = extractWpSeo(lp, { title: existing.title });
        }
      }
      return [...merged.values()];
    }
  } catch {
    // Verified static snapshot fallback
  }
  return list;
}

export async function getServerPageBySlug(slug) {
  ensureServerDomParser();
  const cleanSlug = (slug || 'home').replace(/^\/+|\/+$/g, '');
  const structuredMap = await loadStructuredPages();
  const existing = structuredMap[cleanSlug] ? { ...structuredMap[cleanSlug] } : null;

  try {
    const liveArr = await wpServerFetchJson(
      `/wp-json/wp/v2/pages?slug=${encodeURIComponent(cleanSlug)}&_embed=1`
    );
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
    // Verified static snapshot fallback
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

export async function getServerAllProjects() {
  ensureServerDomParser();
  const fallback = await loadProjectsFallback();
  try {
    const [live, mediaBatch] = await Promise.all([
      wpServerFetchJson('/wp-json/wp/v2/project?per_page=100&_embed=1'),
      wpServerFetchJson('/wp-json/wp/v2/media?per_page=100&_fields=id,post,source_url').catch(() => []),
    ]);

    if (Array.isArray(live) && live.length > 0) {
      const bySlug = new Map(fallback.map((p) => [p.slug, p]));
      const mediaByPostId = new Map();
      if (Array.isArray(mediaBatch)) {
        for (const m of mediaBatch) {
          if (m?.post && m?.source_url) {
            const arr = mediaByPostId.get(m.post) || [];
            arr.push(m.source_url);
            mediaByPostId.set(m.post, arr);
          }
        }
      }

      const items = await Promise.all(
        live.map(async (lp) => {
          const fb = bySlug.get(lp.slug) || {};
          const htmlSource = lp.dac_project_meta?.rendered_html || lp.content?.rendered || '';
          const doc = htmlSource ? new globalThis.DOMParser().parseFromString(htmlSource, 'text/html') : null;
          const htmlImgs = doc
            ? [...doc.querySelectorAll('img')]
                .map((img) => img.getAttribute('src') || '')
                .filter(Boolean)
            : [];
          const bridgeImgs = Array.isArray(lp.dac_project_meta?.attachments)
            ? lp.dac_project_meta.attachments
            : [];
          const batchImgs = mediaByPostId.get(lp.id) || [];
          let attachedImgs = [...new Set([...htmlImgs, ...bridgeImgs, ...batchImgs])];

          if (!attachedImgs.length && !fb.images?.length) {
            try {
              const singleMedia = await wpServerFetchJson(
                `/wp-json/wp/v2/media?parent=${lp.id}&per_page=12&_fields=source_url`,
                { timeoutMs: 3500 }
              );
              if (Array.isArray(singleMedia)) {
                attachedImgs = singleMedia.map((m) => m.source_url).filter(Boolean);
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
            modified: lp.modified_gmt || lp.modified || lp.date || fb.date || '',
            paragraphs: paras.length ? paras : fb.paragraphs || [],
            images: rawImages.map(resolveImg),
            featuredImage: resolveImg(mediaImg),
          };
        })
      );
      return items;
    }
  } catch {
    // Verified projects snapshot fallback
  }
  return fallback.map((p) => ({
    ...p,
    featuredImage: toMirroredAssetUrl(p.featuredImage),
    images: (p.images || []).map(toMirroredAssetUrl),
  }));
}

export async function getServerProjectBySlug(slug) {
  const clean = (slug || '').replace(/^\/+|\/+$/g, '');
  const list = await getServerAllProjects();
  return {
    project: list.find((p) => p.slug === clean) || null,
    others: list.filter((p) => p.slug !== clean).slice(0, 3),
  };
}

function normalizeServerWpPost(lp) {
  const rawTitle = decodeHtmlEntities((lp.title?.rendered || '').replace(/<[^>]+>/g, '').trim());
  const rawExcerpt = decodeHtmlEntities(
    (lp.excerpt?.rendered || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  );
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
    seoTitle: seo.title || '',
    seoDescription: seo.description || excerptText,
    seoImage: seo.ogImage || mediaUrl,
    seoNoindex: seo.noindex,
    date: lp.date || '',
    modified: lp.modified_gmt || lp.modified || lp.date || '',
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

export async function getServerBlogsState() {
  ensureServerDomParser();
  const wpBaseUrl = getServerWpBaseUrl();
  try {
    const live = await wpServerFetchJson('/wp-json/wp/v2/posts?per_page=100&_embed=1');
    if (Array.isArray(live)) {
      const posts = live.map(normalizeServerWpPost);
      return { posts, status: posts.length ? 'ok' : 'empty', wpBaseUrl };
    }
    return { posts: [], status: 'empty', wpBaseUrl };
  } catch (err) {
    return { posts: [], status: 'error', error: err?.message || 'Unable to connect to WordPress', wpBaseUrl };
  }
}

export async function getServerSitemapData() {
  ensureServerDomParser();
  const structuredMap = await loadStructuredPages();
  const fallbackPages = Object.values(structuredMap).map((p) => ({
    slug: p.slug,
    modified: p.modified || '',
    noindex: Boolean(p.seo?.noindex),
  }));

  let pages = fallbackPages;
  try {
    const livePages = await wpServerFetchJson(
      '/wp-json/wp/v2/pages?per_page=100&_fields=id,slug,modified,modified_gmt,dac_seo,yoast_head_json'
    );
    if (Array.isArray(livePages) && livePages.length > 0) {
      const bySlug = new Map(fallbackPages.map((p) => [p.slug, p]));
      for (const lp of livePages) {
        if (!lp?.slug) continue;
        const seo = extractWpSeo(lp, { title: lp.slug });
        bySlug.set(lp.slug, {
          slug: lp.slug,
          modified: lp.modified_gmt || lp.modified || '',
          noindex: seo.noindex,
        });
      }
      pages = [...bySlug.values()];
    }
  } catch {
    // Static snapshot fallback
  }

  const fallbackProjects = await loadProjectsFallback();
  let projects = fallbackProjects.map((p) => ({
    slug: p.slug,
    modified: p.modified || p.date || '',
    noindex: Boolean(p.seo?.noindex),
  }));
  try {
    const liveProjects = await wpServerFetchJson(
      '/wp-json/wp/v2/project?per_page=100&_fields=id,slug,date,modified,modified_gmt,dac_seo,yoast_head_json'
    );
    if (Array.isArray(liveProjects) && liveProjects.length > 0) {
      projects = liveProjects.map((lp) => {
        const seo = extractWpSeo(lp, { title: lp.slug });
        return {
          slug: lp.slug,
          modified: lp.modified_gmt || lp.modified || lp.date || '',
          noindex: seo.noindex,
        };
      });
    }
  } catch {
    // Static snapshot fallback
  }

  const blogsRes = await getServerBlogsState();
  return { pages, projects, posts: blogsRes.posts || [] };
}

export async function getServerBlogBySlug(slug) {
  ensureServerDomParser();
  const clean = (slug || '').replace(/^\/+|\/+$/g, '').replace(/\.html$/i, '');
  if (!clean) return { post: null, related: [] };
  try {
    const [{ posts }, arr] = await Promise.all([
      getServerBlogsState(),
      wpServerFetchJson(`/wp-json/wp/v2/posts?slug=${encodeURIComponent(clean)}&_embed=1`),
    ]);
    const post = Array.isArray(arr) && arr[0] ? normalizeServerWpPost(arr[0]) : null;
    const related = posts.filter((b) => b.slug !== post?.slug).slice(0, 3);
    return { post, related };
  } catch {
    return { post: null, related: [] };
  }
}
