import { getServerSitemapData } from '../lib/wpServer';
import { SITE_ORIGIN } from '../lib/seoConfig';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const { pages, projects, posts } = await getServerSitemapData();

  const seen = new Set();
  const entries = [];
  const addEntry = (urlPath, priority = 0.8, lastModified = new Date()) => {
    const clean = urlPath.startsWith('/') ? urlPath : `/${urlPath}`;
    const fullUrl = `${SITE_ORIGIN}${clean}`;
    if (seen.has(fullUrl)) return;
    seen.add(fullUrl);
    const parsedDate = lastModified ? new Date(lastModified) : new Date();
    entries.push({
      url: fullUrl,
      lastModified: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
      changeFrequency: clean === '/' ? 'weekly' : 'monthly',
      priority,
    });
  };

  addEntry('/', 1.0);
  addEntry('/about-us/', 0.9);
  addEntry('/services/', 0.9);
  addEntry('/projects/', 0.9);
  addEntry('/blog/', 0.8);
  addEntry('/contact-us/', 0.9);
  addEntry('/vehicle-graphic-service/', 0.7);

  for (const p of pages) {
    if (!p?.slug || p.slug === 'home' || p.noindex) continue;
    addEntry(`/${p.slug}/`, 0.8, p.modified);
  }

  for (const proj of projects) {
    if (!proj?.slug || proj.noindex) continue;
    addEntry(`/project/${proj.slug}/`, 0.7, proj.modified || proj.date);
  }

  for (const post of posts) {
    if (!post?.slug || post.seoNoindex) continue;
    addEntry(`/blogs/${post.slug}/`, 0.7, post.modified || post.date);
  }

  return entries;
}
