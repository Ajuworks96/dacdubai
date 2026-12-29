import { getServerPageBySlug } from '../../lib/wpServer';
import { buildPageMetadata, ORGANIZATION_LD } from '../../lib/seoConfig';
import { decodeHtmlEntities } from '../../utils/wpContentParser';
import AboutView from '../../views/AboutView';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getServerPageBySlug('about-us');
  const title = decodeHtmlEntities(page?.seo?.title || 'About Us – DAC Dubai');
  return buildPageMetadata({
    title,
    description:
      page?.seo?.description ||
      'About DAC (Dubai Advertising Company) — LED screen suppliers, signage experts, and visual branding specialists across UAE, Qatar, Oman, and Saudi Arabia.',
    canonicalPath: '/about-us/',
    image: page?.seo?.ogImage || '/wp-content/uploads/2025/10/ledscreen.png',
    noindex: page?.seo?.noindex,
  });
}

export default async function AboutUsPage() {
  const page = await getServerPageBySlug('about-us');

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(ORGANIZATION_LD).replace(/</g, '\\u003c'),
        }}
      />
      <AboutView page={page} />
    </>
  );
}
