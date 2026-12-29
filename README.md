# DAC Dubai — Next.js App Router Frontend + Headless WordPress Backend

Server-rendered **Next.js 15 App Router (SSR + ISR)** frontend for **[DAC Dubai](https://dacdubai.com/)** connected to WordPress as a headless CMS backend (`/wp-json/wp/v2/...`), replacing Elementor DOM markup with semantic React components, full pre-rendered SEO metadata, Open Graph cards, JSON-LD structured data, dynamic XML sitemap, interactive Swiper carousels, spec tables, photo lightboxes, and 301 permanent redirects for legacy `.html` URLs.

## Project Structure

- `src/app/` — Next.js App Router pages (`page.jsx`, `about-us/`, `services/`, `projects/`, `project/[slug]/`, `blog/`, `blogs/[slug]/`, `contact-us/`, `vehicle-graphic-service/`, `[...slug]/`, `sitemap.js`, `robots.js`, `not-found.jsx`).
- `src/lib/wpServer.js` & `src/services/wpClient.js` — Server-side ISR (`revalidate = 60`) and client-side headless WordPress REST API sync (`/wp-json/wp/v2/pages`, `/wp-json/wp/v2/project`, `/wp-json/wp/v2/posts`) with runtime `/wp-config.json` and `.env` support plus snapshot fallbacks.
- `src/lib/seoConfig.js` — Server metadata helper (`buildPageMetadata`), canonical URLs, and Organization JSON-LD.
- `src/data/legacyRedirects.js` — Permanent 301/308 redirects preserving legacy `.html` URLs from `sitemap.xml`.
- `src/components/` & `src/views/` — Interactive MegaMenu `Navbar`, `Footer`, `SectionRenderer`, `ClientLogoCarousel`, `FlipCardGrid`, `FaqAccordion`, `SpecTable`, `PhotoGallery`, `StatCounters`, `RouteMotionProvider`, and route views.
- `next.config.mjs` & `vercel.json` — Security headers (CSP, HSTS, X-Frame-Options), WordPress `/wp-json` proxy rewrites, trailing slash normalization, and legacy redirects.
- `wordpress-companion/` — WordPress plugins (`dac-headless-bridge.php`, `dac-hardening.php`) and host security checklist.

## Quick Start

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` or update `NEXT_PUBLIC_WP_BASE_URL` / `public/wp-config.json` to your WordPress backend URL (`https://dacdubai.com` or your WordPress backend subdomain).

## Production Build

```bash
npm run build
npm run start
```
