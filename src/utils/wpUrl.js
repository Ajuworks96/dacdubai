const ENV_WP_URL = (
  process.env.NEXT_PUBLIC_WP_BASE_URL ||
  process.env.VITE_WP_BASE_URL ||
  'https://dacdubai.com'
).replace(/\/$/, '');

let runtimeWpBaseUrl = ENV_WP_URL;
let runtimeUseSameOriginProxy = true;
let configPromise = null;

export async function loadRuntimeWpConfig() {
  if (typeof window === 'undefined') {
    return { wpBaseUrl: runtimeWpBaseUrl, useSameOriginProxy: runtimeUseSameOriginProxy };
  }
  if (!configPromise) {
    configPromise = fetch('/wp-config.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => {
        if (cfg?.wpBaseUrl) {
          runtimeWpBaseUrl = String(cfg.wpBaseUrl).replace(/\/$/, '');
        }
        if (typeof cfg?.useSameOriginProxyInProd === 'boolean') {
          runtimeUseSameOriginProxy = cfg.useSameOriginProxyInProd;
        }
        return { wpBaseUrl: runtimeWpBaseUrl, useSameOriginProxy: runtimeUseSameOriginProxy };
      })
      .catch(() => ({ wpBaseUrl: runtimeWpBaseUrl, useSameOriginProxy: runtimeUseSameOriginProxy }));
  }
  return configPromise;
}

export function getWpBaseUrl() {
  return runtimeWpBaseUrl || ENV_WP_URL;
}

export const WP_BASE_URL = ENV_WP_URL;

function getKnownOrigins() {
  const dynamicOrigin = getWpBaseUrl();
  const base = [
    dynamicOrigin,
    'https://dacdubai.com',
    'http://dacdubai.com',
    'https://www.dacdubai.com',
    'http://www.dacdubai.com',
    'https://dacdubai.velvetbyte.com',
  ].filter(Boolean);
  return [...new Set(base)];
}

export function shouldUseSameOriginProxy() {
  if (typeof window === 'undefined') return false;
  if (runtimeUseSameOriginProxy) return true;
  return window.location.origin === getWpBaseUrl();
}

/**
 * Resolve media asset paths cleanly: maps mirrored WP uploads to local `/wp-content/...`,
 * while allowing failover to live WordPress when a newly uploaded asset isn't mirrored yet.
 */
export function toMirroredAssetUrl(url) {
  if (!url || typeof url !== 'string') return url;
  const trimmed = url.trim();
  for (const origin of getKnownOrigins()) {
    if (trimmed.startsWith(`${origin}/wp-content/`) || trimmed.startsWith(`${origin}/assets/`)) {
      return trimmed.slice(origin.length);
    }
  }
  return trimmed;
}

export function toRemoteWpUrl(pathOrUrl) {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl;
  const base = getWpBaseUrl();
  if (pathOrUrl.startsWith('/')) return `${base}${pathOrUrl}`;
  return `${base}/${pathOrUrl}`;
}

export function handleWpImageError(e, originalSrc = '') {
  const img = e?.currentTarget || e?.target;
  if (!img || img.dataset.wpFallbackTried) return;
  img.dataset.wpFallbackTried = '1';
  const candidate = toRemoteWpUrl(originalSrc || img.getAttribute('src') || '');
  if (candidate && candidate !== img.src) {
    img.src = candidate;
  }
}

/**
 * Stack local mirrored image path over live remote WordPress URL for CSS backgroundImage,
 * so newly uploaded subdomain images render seamlessly even before local asset re-sync.
 */
export function toCssBgFallback(url) {
  if (!url) return undefined;
  const mirrored = toMirroredAssetUrl(url);
  const remote = toRemoteWpUrl(url);
  if (remote && mirrored && remote !== mirrored && !remote.startsWith('/')) {
    return `url("${mirrored}"), url("${remote}")`;
  }
  return `url("${mirrored || url}")`;
}

/**
 * Attach live-WordPress fallback handlers to raw HTML `<img>` elements rendered via
 * `dangerouslySetInnerHTML` (e.g., WordPress blog body or rich-text sections).
 */
export function attachWpImageFallbacks(containerEl) {
  if (!containerEl || typeof window === 'undefined') return;
  containerEl.querySelectorAll('img').forEach((img) => {
    if (img.dataset.wpListenerAttached) return;
    img.dataset.wpListenerAttached = '1';
    const rawSrc = img.getAttribute('data-wp-src') || img.getAttribute('src') || '';
    img.addEventListener('error', (evt) => handleWpImageError(evt, rawSrc), { once: true });
    if (img.complete && img.naturalWidth === 0 && rawSrc) {
      handleWpImageError({ currentTarget: img }, rawSrc);
    }
  });
}

export function normalizeInternalPath(href) {
  if (!href || typeof href !== 'string') return null;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;

  if (trimmed.includes('pexels-nic-scrollstoppingphotos-6432056-scaled')) {
    return '/contact-us/';
  }

  let pathname = null;
  if (trimmed.startsWith('/')) {
    pathname = trimmed;
  } else {
    for (const origin of getKnownOrigins()) {
      if (trimmed === origin || trimmed === `${origin}/`) {
        return '/';
      }
      if (trimmed.startsWith(`${origin}/`)) {
        pathname = trimmed.slice(origin.length);
        break;
      }
    }
  }

  if (!pathname) return null;

  if (/\.(pdf|png|jpe?g|webp|avif|svg|gif|mp4|zip)(\?.*)?$/i.test(pathname)) {
    return null;
  }

  return pathname;
}

const DANGEROUS_URL_SCHEME_RE = /^\s*(?:javascript|vbscript|data\s*:\s*text\/html):/i;
const ALLOWED_IFRAME_HOSTS = ['maps.google.com', 'www.google.com', 'www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'];

/**
 * Strip dangerous script/event vectors from WordPress HTML fragments before DOM insertion.
 */
export function sanitizeHtmlFragment(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  if (typeof globalThis.DOMParser !== 'undefined') {
    const parser = new globalThis.DOMParser();
    const doc = parser.parseFromString(`<body>${rawHtml}</body>`, 'text/html');
    doc.querySelectorAll('script, style, object, embed, applet, base, meta, form, link[rel="stylesheet"], link[type="text/css"]').forEach((el) => {
      el.remove();
    });
    doc.querySelectorAll('iframe').forEach((iframe) => {
      const src = iframe.getAttribute('src') || '';
      try {
        const parsed = new URL(src, 'https://dacdubai.com');
        if (!['https:', 'http:'].includes(parsed.protocol) || !ALLOWED_IFRAME_HOSTS.includes(parsed.hostname)) {
          iframe.remove();
        }
      } catch {
        iframe.remove();
      }
    });
    doc.querySelectorAll('*').forEach((el) => {
      for (const attr of [...el.attributes]) {
        const name = attr.name.toLowerCase();
        const val = attr.value || '';
        if (name.startsWith('on') || name === 'srcdoc') {
          el.removeAttribute(attr.name);
        } else if (['href', 'src', 'xlink:href', 'action', 'formaction'].includes(name) && DANGEROUS_URL_SCHEME_RE.test(val)) {
          el.removeAttribute(attr.name);
        }
      }
      if (el.tagName === 'A' && el.getAttribute('target') === '_blank') {
        el.setAttribute('rel', 'noopener noreferrer');
      }
    });
    return doc.body.innerHTML;
  }

  return rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(?:object|embed|applet|base|meta|form)[^>]*>(?:[\s\S]*?<\/(?:object|embed|applet|form)>)?/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*(?:javascript|vbscript):[\s\S]*?\2/gi, '$1=$2#$2');
}

export function prepareWpHtml(rawHtml, { isHeader = false } = {}) {
  if (!rawHtml) return '';
  let html = rawHtml;

  html = html.replace(/<link[^>]+rel=['"]stylesheet['"][^>]*>/gi, '');
  html = html.replace(/<link[^>]+type=['"]text\/css['"][^>]*>/gi, '');

  for (const origin of getKnownOrigins()) {
    const escaped = origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    html = html.replace(new RegExp(`${escaped}/(wp-content|assets)/`, 'g'), '/$1/');
  }

  html = html.replace(/\sloading=['"]lazy['"]/gi, ' loading="eager"');
  html = html.replace(/https?:\/\/(?:www\.)?dacdubai\.com\/outdoor-led-screen\/pexels-nic-scrollstoppingphotos-6432056-scaled\/?/g, '/contact-us/');
  html = html.replace(/mailto:contact@mysite\.com/g, 'mailto:sales@dacdubai.com');
  html = html.replace(/tel:123-456-7890/g, 'tel:+971566628833');

  if (isHeader) {
    html = html.replace(
      /(<a\s+href=")https?:\/\/(?:www\.)?dacdubai\.com\/about-us\/("[^>]*>\s*Blogs\s*<\/a>)/gi,
      '$1/blog/$2'
    );
  }

  return sanitizeHtmlFragment(html);
}
