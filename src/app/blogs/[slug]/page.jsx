import { notFound } from 'next/navigation';
import { getServerBlogBySlug } from '../../../lib/wpServer';
import { buildPageMetadata, SITE_ORIGIN } from '../../../lib/seoConfig';
import { decodeHtmlEntities } from '../../../utils/wpContentParser';
import BlogDetailView from '../../../views/BlogDetailView';

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const resolved = await params;
  const slug = resolved?.slug || '';
  const { post } = await getServerBlogBySlug(slug);
  if (!post) {
    return buildPageMetadata({
      title: 'Article Not Found – DAC Dubai',
      noindex: true,
    });
  }

  return buildPageMetadata({
    title: decodeHtmlEntities(post.seoTitle || `${post.title} – DAC Dubai`),
    description: decodeHtmlEntities(post.seoDescription || post.excerpt || ''),
    canonicalPath: `/blogs/${post.slug}/`,
    image: post.seoImage || post.featuredImage,
    type: 'article',
    noindex: post.seoNoindex,
  });
}

export default async function BlogDetailPage({ params }) {
  const resolved = await params;
  const slug = resolved?.slug || '';
  const { post, related } = await getServerBlogBySlug(slug);
  if (!post) {
    notFound();
  }

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: decodeHtmlEntities(post.title),
    description: decodeHtmlEntities(post.excerpt || ''),
    datePublished: post.date || undefined,
    dateModified: post.modified || post.date || undefined,
    author: {
      '@type': 'Organization',
      name: decodeHtmlEntities(post.author || 'DAC Editorial Team'),
    },
    publisher: {
      '@type': 'Organization',
      name: 'DAC LED Advertising L.L.C',
      url: SITE_ORIGIN,
    },
    mainEntityOfPage: `${SITE_ORIGIN}/blogs/${post.slug}/`,
    image: post.featuredImage
      ? post.featuredImage.startsWith('http')
        ? post.featuredImage
        : `${SITE_ORIGIN}${post.featuredImage}`
      : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleLd).replace(/</g, '\\u003c'),
        }}
      />
      <BlogDetailView post={post} related={related} />
    </>
  );
}
