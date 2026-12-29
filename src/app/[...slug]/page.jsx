import { notFound, permanentRedirect } from 'next/navigation';
import { getServerPageBySlug } from '../../lib/wpServer';
import { buildPageMetadata, SITE_ORIGIN } from '../../lib/seoConfig';
import { decodeHtmlEntities } from '../../utils/wpContentParser';
import ServiceDetailView from '../../views/ServiceDetailView';

export const revalidate = 60;

function extractSlugFromParams(params) {
  const parts = Array.isArray(params?.slug) ? params.slug : [];
  if (parts.length === 0) return { rawLast: '', slug: '' };
  const rawLast = parts[parts.length - 1] || '';
  const slug = rawLast.replace(/\.html$/i, '').replace(/^\/+|\/+$/g, '');
  return { rawLast, slug };
}

export async function generateMetadata({ params }) {
  const resolved = await params;
  const { slug } = extractSlugFromParams(resolved);
  if (!slug || slug.includes('.')) {
    return buildPageMetadata({
      title: 'Page Not Found – DAC Dubai',
      noindex: true,
    });
  }

  const page = await getServerPageBySlug(slug);
  if (!page) {
    return buildPageMetadata({
      title: 'Page Not Found – DAC Dubai',
      noindex: true,
    });
  }

  const cleanTitle = decodeHtmlEntities(page.seo?.title || `${page.title} – DAC Dubai`);
  const firstPara = page.sections
    ?.flatMap((s) => s.blocks || [])
    .find((b) => b.type === 'richText' || b.type === 'lead')?.text;

  return buildPageMetadata({
    title: cleanTitle,
    description:
      decodeHtmlEntities(page.seo?.description || firstPara || '') ||
      `${decodeHtmlEntities(page.title)} solutions by DAC Dubai – LED Screens, LCD Displays, Signage & Branding across the UAE.`,
    canonicalPath: `/${page.slug}/`,
    image:
      page.seo?.ogImage ||
      page.sections?.find((s) => s.bgImg)?.bgImg ||
      '/wp-content/uploads/2025/10/ledscreen.png',
    noindex: page.seo?.noindex,
  });
}

export default async function WordPressServiceDetailPage({ params }) {
  const resolved = await params;
  const { rawLast, slug } = extractSlugFromParams(resolved);
  if (!slug) {
    notFound();
  }

  if (rawLast.toLowerCase().endsWith('.html')) {
    const page = await getServerPageBySlug(slug);
    if (page) {
      permanentRedirect(`/${page.slug}/`);
    }
    notFound();
  }

  if (slug.includes('.')) {
    notFound();
  }

  const page = await getServerPageBySlug(slug);
  if (!page) {
    notFound();
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_ORIGIN}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Services',
        item: `${SITE_ORIGIN}/services/`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: decodeHtmlEntities(page.title),
        item: `${SITE_ORIGIN}/${page.slug}/`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbLd).replace(/</g, '\\u003c'),
        }}
      />
      <ServiceDetailView page={page} />
    </>
  );
}
