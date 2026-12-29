import { getServerPageBySlug } from '../../lib/wpServer';
import { buildPageMetadata, ORGANIZATION_LD } from '../../lib/seoConfig';
import { decodeHtmlEntities } from '../../utils/wpContentParser';
import ContactView from '../../views/ContactView';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getServerPageBySlug('contact-us');
  const title = decodeHtmlEntities(page?.seo?.title || 'Contact Us – DAC Dubai');
  return buildPageMetadata({
    title,
    description:
      page?.seo?.description ||
      'Contact DAC LED Advertising L.L.C in Dubai, Oman, Qatar, and Saudi Arabia for indoor & outdoor LED screens, signage, and exhibition quotes.',
    canonicalPath: '/contact-us/',
    image: page?.seo?.ogImage || '/wp-content/uploads/2025/10/ledscreen.png',
    noindex: page?.seo?.noindex,
  });
}

export default async function ContactUsPage() {
  const wpPage = await getServerPageBySlug('contact-us');

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(ORGANIZATION_LD).replace(/</g, '\\u003c'),
        }}
      />
      <ContactView wpPage={wpPage} />
    </>
  );
}
