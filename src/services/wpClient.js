import { decodeHtmlEntities } from '../utils/wpContentParser';
import { getWpBaseUrl, loadRuntimeWpConfig, shouldUseSameOriginProxy } from '../utils/wpUrl';

async function wpClientJson(endpoint, { method = 'GET', body = null, timeoutMs = 8000 } = {}) {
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

export function normalizeClientWpPost(lp) {
  const ds = lp?.dac_seo || {};
  const yh = lp?.yoast_head_json || {};
  const rawTitle = decodeHtmlEntities((lp.title?.rendered || '').replace(/<[^>]+>/g, '').trim());
  const rawExcerpt = decodeHtmlEntities((lp.excerpt?.rendered || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const rawContent = lp.content?.rendered || '';
  const plainWords = rawContent.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(plainWords / 200));

  const mediaUrl =
    lp._embedded?.['wp:featuredmedia']?.[0]?.source_url ||
    ds.og_image ||
    yh.og_image?.[0]?.url ||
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

  const excerpt =
    rawExcerpt || decodeHtmlEntities(rawContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 180);

  return {
    id: lp.id,
    slug: lp.slug,
    title: rawTitle || lp.slug,
    seoTitle: ds.title || yh.title || rawTitle,
    seoDescription: ds.description || yh.description || excerpt,
    seoImage: ds.og_image || yh.og_image?.[0]?.url || mediaUrl,
    seoNoindex: Boolean(ds.noindex || yh.robots?.index === 'noindex'),
    date: lp.date || '',
    formattedDate,
    author: lp._embedded?.author?.[0]?.name || 'DAC Editorial Team',
    readingMinutes,
    categories,
    tags: [...new Set([...wpCategories, ...wpTags])],
    excerpt,
    featuredImage: mediaUrl,
    contentHtml: rawContent,
  };
}

export async function fetchBlogsStateClient() {
  await loadRuntimeWpConfig();
  const wpBaseUrl = getWpBaseUrl();
  try {
    const live = await wpClientJson('/wp-json/wp/v2/posts?per_page=100&_embed=1');
    if (Array.isArray(live)) {
      const posts = live.map(normalizeClientWpPost);
      return { posts, status: posts.length ? 'ok' : 'empty', wpBaseUrl };
    }
    return { posts: [], status: 'empty', wpBaseUrl };
  } catch (err) {
    return { posts: [], status: 'error', error: err?.message || 'Unable to connect to WordPress', wpBaseUrl };
  }
}

export async function submitContactInquiry(payload) {
  return wpClientJson('/wp-json/dac/v1/contact', {
    method: 'POST',
    body: payload,
    timeoutMs: 9000,
  });
}
