import { SITE_ORIGIN } from '../lib/seoConfig';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
    ],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
