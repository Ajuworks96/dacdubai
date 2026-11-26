# DAC Dubai — React.js Frontend + Headless WordPress Backend

Pure React.js + Vite frontend for **[DAC Dubai](https://dacdubai.com/)** connected to WordPress as a live headless CMS backend (`/wp-json/wp/v2/...`), replacing Elementor DOM markup with clean semantic React components, interactive Swiper carousels, spec tables, photo lightboxes, and dynamic blog/project rendering.

## Project Structure

- `src/services/wpApi.js` — Headless WordPress REST API client (`/wp-json/wp/v2/pages`, `/wp-json/wp/v2/project`, `/wp-json/wp/v2/posts`) with runtime `/wp-config.json` loading and fallback snapshots.
- `src/components/Navbar.jsx` & `src/components/Footer.jsx` — Interactive desktop MegaMenu, mobile navigation drawer, Google Map embed, and regional presence footer.
- `src/components/sections/` — Reusable UI modules (`SectionRenderer.jsx`, `ClientLogoCarousel.jsx`, `FlipCardGrid.jsx`, `FaqAccordion.jsx`, `SpecTable.jsx`, `PhotoGallery.jsx`, `ProcessSteps.jsx`, `StatCounters.jsx`).
- `src/pages/` — Route pages (`HomePage.jsx`, `AboutPage.jsx`, `ServicesPage.jsx`, `ServiceDetailPage.jsx`, `ProjectsPage.jsx`, `ProjectDetailPage.jsx`, `BlogListPage.jsx`, `BlogDetailPage.jsx`, `ContactPage.jsx`, `VehicleGraphicPage.jsx`).
- `public/.htaccess` & `vercel.json` — SPA fallback routing for Apache/Hostinger and Vercel.
- `public/wp-config.json` — Runtime backend domain config (`wpBaseUrl`, editable after deploy without rebuilding JS).
- `wordpress-companion/` — WordPress plugin (`dac-headless-bridge.php`) and subdomain transfer guide (`README.md`).

## Quick Start

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` or set `VITE_WP_BASE_URL` / `public/wp-config.json` to your WordPress domain (`https://dacdubai.com` or your WordPress backend subdomain).

## Production Build

```bash
npm run build
npm run preview
```
