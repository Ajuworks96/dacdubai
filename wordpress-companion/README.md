# DAC Dubai Headless WordPress Companion

This React.js application runs on **`https://dacdubai.com/`** while using **WordPress** (on a subdomain such as `https://cms.dacdubai.com` or `https://wp.dacdubai.com`) as its live headless CMS backend.

---

## Deploying React on `https://dacdubai.com/` & Moving WordPress to a Subdomain (Zero Data Loss)

Follow these exact steps to move WordPress to a subdomain **without losing or altering any WordPress pages, projects, blog posts, or media uploads**:

### Step 1: Take a Backup First
- In Hostinger / cPanel (**Files → Backups** or **File Manager** + **phpMyAdmin → Export**), save a copy of your WordPress files and MySQL database.

### Step 2: Move Existing WordPress to Your Subdomain (Same Database = Zero Data Loss!)
1. Create a subdomain in your hosting panel — for example **`cms.dacdubai.com`** (or `wp.dacdubai.com`).
2. Copy all existing WordPress files from `dacdubai.com/public_html/` (`wp-admin/`, `wp-includes/`, `wp-content/`, `wp-config.php`, `index.php`, `.htaccess`) into the subdomain's root folder (e.g., `cms.dacdubai.com`).
3. Keep `wp-config.php` connected to the **exact same MySQL database** (`DB_NAME`, `DB_USER`, `DB_PASSWORD`).
   - Because the database tables (`wp_posts`, `wp_postmeta`, `wp_terms`, Elementor data, Projects CPT, Media metadata) and `wp-content/uploads/` stay completely untouched, **zero WordPress data is modified or lost**.
4. Add these 2 lines near the top of your subdomain's `wp-config.php` (above `/* That's all, stop editing! */`):
   ```php
   define('WP_HOME', 'https://cms.dacdubai.com');
   define('WP_SITEURL', 'https://cms.dacdubai.com');
   ```
   *(Replace `cms.dacdubai.com` with your chosen subdomain.)*
5. Enable Free SSL for the subdomain and log in at **`https://cms.dacdubai.com/wp-admin/`** to verify all your Pages, Projects, Posts, and Media Library appear intact.

### Step 3: Activate the Headless Bridge Plugin on WordPress Subdomain (or Current WP)
1. In WordPress Admin (**Plugins → Add New → Upload Plugin**), upload **`dac-headless-bridge.zip`** from this folder (or copy `dac-headless-bridge.php` manually to `/wp-content/plugins/dac-headless-bridge/dac-headless-bridge.php`) and click **Activate Plugin**.
   - Sends proper CORS headers (`Access-Control-Allow-Origin` + `Vary: Origin` + `OPTIONS` preflight) so React on `https://dacdubai.com` (or Vercel preview URLs) reads live REST API data cleanly.
   - Exposes `dac_ue_tables`, `dac_project_meta` (including Elementor single-project HTML & attached images), `dac_elementor_css`, and `/wp-json/dac/v1/site-data`.
   - Captures Contact Us submissions (`POST /wp-json/dac/v1/contact`) directly into **WP Admin → Lead Inquiries** and notifies `sales@dacdubai.com`.

### Step 4: Deploy React Build (`dist/`) to `https://dacdubai.com/`
1. Run `npm run build` in this project (already generates `dist/.htaccess` for Apache/LiteSpeed SPA routing).
2. Remove the old WordPress PHP files from `dacdubai.com/public_html/` (only **after** verifying Step 2 & Step 3 on `cms.dacdubai.com`!).
3. Upload everything inside **`dist/`** (including the hidden **`.htaccess`** file, `index.html`, `assets/`, `wp-content/`, `services/`, and **`wp-config.json`**) into `dacdubai.com/public_html/`.
4. Edit **`wp-config.json`** inside `dacdubai.com/public_html/wp-config.json`:
   ```json
   {
     "wpBaseUrl": "https://cms.dacdubai.com",
     "useSameOriginProxyInProd": false
   }
   ```
   *(You can change `wpBaseUrl` anytime directly in `wp-config.json` without even rebuilding React!)*
   - If you deploy React on **Vercel** instead of Hostinger `public_html`, also update `"destination"` in `vercel.json` to `"https://cms.dacdubai.com/wp-json/:path*"`.

---

## Live Dynamic Updates After Migration
- **Blogs (`/blog/`)**: Every article created in `https://cms.dacdubai.com/wp-admin/` → **Posts** appears live on `https://dacdubai.com/blog/` and `https://dacdubai.com/blogs/<slug>/` via `/wp-json/wp/v2/posts`.
- **Pages & Projects (`/projects/`, Service pages)**: Edits in WordPress Pages / Projects / Media Library update dynamically, while mirrored local `/wp-content/uploads/` assets keep `https://dacdubai.com/` fast and newly uploaded subdomain images fail over automatically to `https://cms.dacdubai.com/wp-content/uploads/...`.
- **Re-importing Old Blogs (Optional)**: Use `WP Admin → Tools → Import → WordPress` with `dac-blogs-import.xml` if needed later.
