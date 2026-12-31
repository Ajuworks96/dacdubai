# DAC Dubai Headless WordPress + Hostinger Business Web Hosting Companion

This **Next.js 15 App Router** application runs on **`https://dacdubai.com/`** while using **WordPress** (on a subdomain such as `https://cms.dacdubai.com` or `https://wp.dacdubai.com`) as its live headless CMS backend inside the same **Hostinger Business Web Hosting** plan (or external Node.js/Vercel host).

---

## Deploying Next.js + Moving WordPress to a Subdomain on Hostinger Business Web Hosting (Zero Data Loss & Zero Downtime)

Follow these exact steps in order to avoid any port error, missing file, or `/wp-json` redirect loop:

### Step 1: Take a Full Backup First
- In Hostinger hPanel (**Files → Backups** or **File Manager** + **Databases → phpMyAdmin → Export**), save a copy of your existing `dacdubai.com` WordPress files and MySQL database.

### Step 2: Move / Clone WordPress to Your Subdomain (`cms.dacdubai.com`, Same Database = Zero Data Loss!)
1. In Hostinger hPanel (**Domains → Subdomains**), create **`cms.dacdubai.com`** (or `wp.dacdubai.com`).
2. Copy all existing WordPress files from `dacdubai.com/public_html/` (`wp-admin/`, `wp-includes/`, `wp-content/`, `wp-config.php`, `index.php`, `.htaccess`) into `domains/cms.dacdubai.com/public_html/`.
   - **Important**: Do **not** delete `dacdubai.com` yet so your live site has zero downtime during setup.
3. Keep `cms.dacdubai.com`'s `wp-config.php` connected to the **exact same MySQL database** (`DB_NAME`, `DB_USER`, `DB_PASSWORD`).
   - All `wp_posts`, `wp_postmeta`, Elementor pages, Projects CPT, Media metadata, and `wp-content/uploads/` stay completely untouched.
4. Add these 2 lines near the top of `cms.dacdubai.com`'s `wp-config.php` (above `/* That's all, stop editing! */`):
   ```php
   define('WP_HOME', 'https://cms.dacdubai.com');
   define('WP_SITEURL', 'https://cms.dacdubai.com');
   ```
5. Enable Free SSL for `cms.dacdubai.com` and log in at **`https://cms.dacdubai.com/wp-admin/`** to verify all Pages, Projects, Posts, and Media Library load cleanly.

### Step 3: Activate the Headless Bridge Plugin on `https://cms.dacdubai.com`
1. In `https://cms.dacdubai.com/wp-admin/` (**Plugins → Add New → Upload Plugin**), upload **`dac-headless-bridge.zip`** from this folder (or copy `dac-headless-bridge.php` manually to `wp-content/plugins/dac-headless-bridge/dac-headless-bridge.php`) and click **Activate Plugin**.
   - Sends CORS headers for live blog/client sync & `/wp-json/dac/v1/...` endpoints.
   - Exposes `dac_ue_tables`, `dac_project_meta`, `dac_seo`, and Contact Us form storage under **WP Admin → Lead Inquiries**.
   - Also review **`HOSTINGER_WP_SECURITY_CHECKLIST.md`** in this folder for WordPress hardening steps.

### Step 4: Deploy the Next.js Web App on Hostinger Business Web Hosting
1. In Hostinger **hPanel → Websites → Add website → I need a new site → Web app**:
   - First test using a temporary Hostinger preview domain or staging subdomain (e.g., `next.dacdubai.com`) before switching `dacdubai.com`.
2. Choose **Import Git Repository** and select **`https://github.com/Ajuworks96/dacdubai`** (`main` branch).
   - **Runtime**: Node.js `20.x` or `22.x` (`engines.node >= 20.0.0` in `package.json`)
   - **Build command**: `npm run build`
   - **Start script**: `npm start` (`next start` binds dynamically to Hostinger's assigned `$PORT`)
3. In Hostinger **Deployments → Environment Variables**, add:
   ```env
   NEXT_PUBLIC_WP_BASE_URL=https://cms.dacdubai.com
   WP_BASE_URL=https://cms.dacdubai.com
   ```
   *(You can also keep `public/wp-config.json` updated to `"wpBaseUrl": "https://cms.dacdubai.com"`.)*
4. Click **Deploy** and test your preview URL thoroughly (`/`, `/about-us/`, `/indoor-led-screen/`, `/projects/`, `/blog/`, `/contact-us/`, `/sitemap.xml`, `/robots.txt`, and `/who-we-are.html` redirect).
5. **Final Domain Cutover**: Once verified, move/assign **`dacdubai.com`** to this Node.js Web App in Hostinger hPanel and enable SSL. Never point `WP_BASE_URL` to `https://dacdubai.com` after `dacdubai.com` points to Next.js — always point it to `https://cms.dacdubai.com`!

---

## Live Dynamic Updates After Migration
- **Blogs (`/blog/`)**: Every article published in `https://cms.dacdubai.com/wp-admin/` → **Posts** appears live on `https://dacdubai.com/blog/` and `https://dacdubai.com/blogs/<slug>/` via SSR/ISR & `/wp-json/wp/v2/posts`.
- **Pages & Projects (`/projects/`, Service pages)**: WordPress updates sync live (`60s` ISR revalidation + client failover), while local `/wp-content/uploads/` assets serve fast and newly uploaded WordPress images automatically fall back to `https://cms.dacdubai.com/wp-content/uploads/...`.
- **Re-importing Old Blogs (Optional)**: Use `WP Admin → Tools → Import → WordPress` with `dac-blogs-import.xml` if needed later.
