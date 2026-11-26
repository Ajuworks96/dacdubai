const DEFAULT_TITLE = 'DAC Dubai - Trusted Indoor & Outdoor LED Screen Supplier in Dubai';
const DEFAULT_DESC =
  'Trusted indoor and outdoor LED screen supplier in Dubai & UAE. Custom LED video walls, digital signage, transparent & flexible displays, rental screens, and exhibition branding by DAC Dubai.';
const DEFAULT_IMAGE = '/wp-content/uploads/2025/10/ledscreen.png';
const PROD_CANONICAL_ORIGIN = 'https://dacdubai.com';

const ORGANIZATION_LD = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'DAC LED Advertising L.L.C',
  alternateName: 'DAC Dubai',
  url: PROD_CANONICAL_ORIGIN,
  telephone: '+971566628833',
  email: 'sales@dacdubai.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Office 4, 25th Street, Al Khabaisi, Abu Hail',
    addressLocality: 'Dubai',
    addressCountry: 'AE',
  },
  sameAs: [
    'https://www.facebook.com/dacdubai/',
    'https://www.instagram.com/dacdubai/',
    'https://www.youtube.com/@dacdubai',
  ],
};

function upsertMeta(attrName, attrValue, content) {
  if (typeof document === 'undefined' || !content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (typeof document === 'undefined' || !href) return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(schemaObj) {
  if (typeof document === 'undefined') return;
  let script = document.getElementById('dac-jsonld');
  if (!script) {
    script = document.createElement('script');
    script.id = 'dac-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schemaObj || ORGANIZATION_LD);
}

function resolveAbsoluteUrl(pathOrUrl = '/') {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const origin =
    typeof window !== 'undefined' &&
    window.location?.origin &&
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('127.0.0.1')
      ? window.location.origin
      : PROD_CANONICAL_ORIGIN;
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalized}`;
}

/**
 * Dynamically updates document `<title>`, meta description, robots, canonical URL,
 * Open Graph, Twitter Card, and JSON-LD structured data for each route and WP entity.
 */
export function applyPageSeo({
  title,
  description,
  canonicalPath,
  image,
  type = 'website',
  noindex = false,
  schema = null,
} = {}) {
  if (typeof document === 'undefined') return;

  const cleanTitle = (title || DEFAULT_TITLE).trim();
  const cleanDesc = (description || DEFAULT_DESC).replace(/\s+/g, ' ').trim().slice(0, 165);
  const path = canonicalPath || (typeof window !== 'undefined' ? window.location.pathname : '/');
  const canonicalUrl = resolveAbsoluteUrl(path);
  const imageUrl = resolveAbsoluteUrl(image || DEFAULT_IMAGE);

  document.title = cleanTitle;
  upsertMeta('name', 'description', cleanDesc);
  upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
  upsertCanonical(canonicalUrl);

  upsertMeta('property', 'og:type', type);
  upsertMeta('property', 'og:site_name', 'DAC LED Advertising Dubai');
  upsertMeta('property', 'og:title', cleanTitle);
  upsertMeta('property', 'og:description', cleanDesc);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', imageUrl);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', cleanTitle);
  upsertMeta('name', 'twitter:description', cleanDesc);
  upsertMeta('name', 'twitter:image', imageUrl);

  upsertJsonLd(schema || ORGANIZATION_LD);
}

export { ORGANIZATION_LD };
