import { permanentRedirect } from 'next/navigation';

export default async function LegacySingleBlogRedirect({ params }) {
  const resolved = await params;
  const slug = (resolved?.slug || '').replace(/\.html$/i, '').replace(/^\/+|\/+$/g, '');
  if (!slug) {
    permanentRedirect('/blog/');
  }
  permanentRedirect(`/blogs/${slug}/`);
}
