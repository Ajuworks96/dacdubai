import { getServerBlogsState } from '../../lib/wpServer';
import { buildPageMetadata } from '../../lib/seoConfig';
import BlogListView from '../../views/BlogListView';

export const revalidate = 60;

export async function generateMetadata() {
  return buildPageMetadata({
    title: 'Blogs & Industry Insights – DAC Dubai',
    description:
      'Expert articles on indoor & outdoor LED video walls, digital signage strategy, retail displays, and large-format printing in Dubai & UAE.',
    canonicalPath: '/blog/',
    image: '/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png',
  });
}

export default async function BlogPage() {
  const initialState = await getServerBlogsState();
  return <BlogListView initialState={initialState} />;
}
