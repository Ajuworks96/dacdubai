export const SITE_ORIGIN = 'https://dacdubai.com';
export const DEFAULT_TITLE = 'DAC Dubai - Trusted Indoor & Outdoor LED Screen Supplier in Dubai';
export const DEFAULT_DESC =
  'Trusted indoor and outdoor LED screen supplier in Dubai & UAE. Custom LED video walls, digital signage, transparent & flexible displays, rental screens, and exhibition branding by DAC Dubai.';
export const DEFAULT_IMAGE = '/wp-content/uploads/2025/10/ledscreen.png';

export const ORGANIZATION_LD = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'DAC LED Advertising L.L.C',
  alternateName: 'DAC Dubai',
  url: SITE_ORIGIN,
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

function toAbsoluteSeoUrl(pathOrUrl = '/') {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const clean = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_ORIGIN}${clean}`;
}

export function buildPageMetadata({
  title,
  description,
  canonicalPath = '/',
  image,
  type = 'website',
  noindex = false,
} = {}) {
  const cleanTitle = (title || DEFAULT_TITLE).trim();
  const cleanDesc = (description || DEFAULT_DESC).replace(/\s+/g, ' ').trim().slice(0, 165);
  const canonical = toAbsoluteSeoUrl(canonicalPath);
  const ogImg = toAbsoluteSeoUrl(image || DEFAULT_IMAGE);

  return {
    title: cleanTitle,
    description: cleanDesc,
    alternates: { canonical },
    robots: noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      type,
      siteName: 'DAC LED Advertising Dubai',
      title: cleanTitle,
      description: cleanDesc,
      url: canonical,
      images: [{ url: ogImg }],
    },
    twitter: {
      card: 'summary_large_image',
      title: cleanTitle,
      description: cleanDesc,
      images: [ogImg],
    },
  };
}
