import { getServerAllProjects, getServerPageBySlug } from '../lib/wpServer';
import { buildPageMetadata, ORGANIZATION_LD } from '../lib/seoConfig';
import HomeView from '../views/HomeView';

export const revalidate = 60;

export async function generateMetadata() {
  const home = await getServerPageBySlug('home');
  return buildPageMetadata({
    title: home?.seo?.title || 'DAC Dubai - Trusted Indoor & Outdoor LED Screen Supplier in Dubai',
    description:
      home?.seo?.description ||
      'Trusted indoor & outdoor LED screen supplier in Dubai & UAE. Fine pixel pitch COB video walls, transparent displays, outdoor digital billboards, rental screens, and signage.',
    canonicalPath: '/',
    image: home?.seo?.ogImage || '/wp-content/uploads/2025/10/ledscreen.png',
    noindex: home?.seo?.noindex,
  });
}

export default async function HomePage() {
  const [homeData, projects] = await Promise.all([
    getServerPageBySlug('home'),
    getServerAllProjects(),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_LD) }}
      />
      <HomeView initialHomeData={homeData} initialProjects={projects} />
    </>
  );
}
