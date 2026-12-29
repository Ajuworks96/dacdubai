import { getServerPageBySlug } from '../../lib/wpServer';
import { buildPageMetadata } from '../../lib/seoConfig';
import { decodeHtmlEntities } from '../../utils/wpContentParser';
import ServicesView from '../../views/ServicesView';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getServerPageBySlug('services');
  const title = decodeHtmlEntities(page?.seo?.title || 'Services & LED Solutions – DAC Dubai');
  return buildPageMetadata({
    title,
    description:
      page?.seo?.description ||
      'Complete range of DAC LED screens, LCD displays, architectural signages, rental screens, exhibition stands, and large-format printing services in Dubai.',
    canonicalPath: '/services/',
    image: page?.seo?.ogImage || '/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png',
    noindex: page?.seo?.noindex,
  });
}

export default async function ServicesPage() {
  const page = await getServerPageBySlug('services');
  return <ServicesView page={page} />;
}
