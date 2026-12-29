import { getServerAllProjects, getServerPageBySlug } from '../../lib/wpServer';
import { buildPageMetadata } from '../../lib/seoConfig';
import { decodeHtmlEntities } from '../../utils/wpContentParser';
import ProjectsView from '../../views/ProjectsView';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getServerPageBySlug('projects');
  const title = decodeHtmlEntities(page?.seo?.title || 'Projects & Portfolio – DAC Dubai');
  return buildPageMetadata({
    title,
    description:
      page?.seo?.description ||
      'Explore 30+ flagship indoor, outdoor, flexible, curved, and transparent LED video wall installations delivered by DAC across Dubai and the GCC.',
    canonicalPath: '/projects/',
    image: page?.seo?.ogImage || '/wp-content/uploads/2025/10/ledscreen.png',
    noindex: page?.seo?.noindex,
  });
}

export default async function ProjectsPage() {
  const [projects, page] = await Promise.all([
    getServerAllProjects(),
    getServerPageBySlug('projects'),
  ]);
  const intro = page?.sections
    ?.flatMap((s) => s.blocks || [])
    .find((b) => b.type === 'richText')?.text;

  return <ProjectsView projects={projects} intro={intro} />;
}
