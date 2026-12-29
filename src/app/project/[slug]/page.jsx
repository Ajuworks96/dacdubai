import { notFound } from 'next/navigation';
import { getServerProjectBySlug } from '../../../lib/wpServer';
import { buildPageMetadata, SITE_ORIGIN } from '../../../lib/seoConfig';
import { decodeHtmlEntities } from '../../../utils/wpContentParser';
import ProjectDetailView from '../../../views/ProjectDetailView';

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const resolved = await params;
  const slug = resolved?.slug || '';
  const { project } = await getServerProjectBySlug(slug);
  if (!project) {
    return buildPageMetadata({
      title: 'Project Not Found – DAC Dubai',
      noindex: true,
    });
  }

  const title = decodeHtmlEntities(project.seo?.title || `${project.title} – DAC Dubai Projects`);
  const description =
    decodeHtmlEntities(project.seo?.description || project.paragraphs?.[0] || '') ||
    `Custom LED display project ${decodeHtmlEntities(project.title)} delivered by DAC in Dubai & UAE.`;

  return buildPageMetadata({
    title,
    description,
    canonicalPath: `/project/${project.slug}/`,
    image: project.seo?.ogImage || project.featuredImage,
    noindex: project.seo?.noindex,
  });
}

export default async function ProjectDetailPage({ params }) {
  const resolved = await params;
  const slug = resolved?.slug || '';
  const { project, others } = await getServerProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  const projectLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: decodeHtmlEntities(project.title),
    description: decodeHtmlEntities(project.paragraphs?.[0] || ''),
    url: `${SITE_ORIGIN}/project/${project.slug}/`,
    image: project.featuredImage
      ? project.featuredImage.startsWith('http')
        ? project.featuredImage
        : `${SITE_ORIGIN}${project.featuredImage}`
      : undefined,
    creator: {
      '@type': 'Organization',
      name: 'DAC LED Advertising L.L.C',
      url: SITE_ORIGIN,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(projectLd).replace(/</g, '\\u003c'),
        }}
      />
      <ProjectDetailView project={project} others={others} />
    </>
  );
}
