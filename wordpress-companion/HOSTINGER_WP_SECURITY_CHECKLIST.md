# DAC Dubai Security Audit Hardening Checklist (December 2026)

This guide tracks every finding from **`DAC Website Security Audit - December 2026.docx`** (`C1`–`L4`), separating what is already fixed in this React/Vercel codebase from actions you must run inside **Hostinger hPanel / WordPress Admin (`dacdubai.com`)** and **DNS**.

---

## Part A — Already Implemented in React + Vercel Repo
- **M2 (Security Headers)**: Added `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and enforced `Content-Security-Policy` in `vercel.json` and `public/.htaccess`.
- **L3 (`security.txt`)**: Published RFC 9116 `/.well-known/security.txt` (`public/.well-known/security.txt`) and configured clean `text/plain` delivery on both Vercel and Apache/Hostinger.
- **C2 / Stored XSS & Link Defense**: Upgraded `prepareWpHtml` (`src/utils/wpUrl.js`) and `sanitizeRichHtml` (`src/utils/wpContentParser.js`) to strip `<script>`, `<style>`, unsafe `<iframe>`, `<object>`, `<embed>`, inline `on*` event attributes, and `javascript:` URLs; enforced `rel="noopener noreferrer"` on all external links.
- **H1 / H2 / M4 Code Hardening Prepared**:
  - Updated `wordpress-companion/dac-headless-bridge.zip` (`v1.2.0`) and created `wordpress-companion/dac-hardening.php` (`wp-content/mu-plugins/dac-hardening.php`) to disable XML-RPC, strip `X-Pingback` & `X-Powered-By`, remove WP version meta, scrub `author_name`/`author_url` from oEmbed, block `?author=` enumeration, and rate-limit contact form submissions.

---

## Part B — Urgent Actions Required on Hostinger / WordPress (`dacdubai.com`)

> Because PHP plugins and WP Admin run directly on your Hostinger server, these fixes **must** be performed inside Hostinger hPanel / WordPress Admin even when using React on the frontend.

### 1. Today (0–24 Hours) — CRITICAL
1. **Take a Full Backup first**:
   - Hostinger hPanel → **Files → Backups** (files + MySQL database).
2. **[C1] Update Elementor Pro (`3.32.1` → `4.x` latest)** (`CVE-2026-32475`, CVSS 9.8 actively exploited):
   - Renew Elementor Pro license if expired, then update in **WP Admin → Plugins**.
   - **Compromise Check**: Open Hostinger File Manager or SSH and verify there are NO `.php` files inside:
     - `wp-content/uploads/elementor/forms/`
     - `wp-content/uploads/` (any folder inside uploads!)
   - Run **Hostinger Malware Scanner** (or Wordfence scan) and inspect **WP Admin → Users** for unknown administrators.
3. **[C2] Update Unlimited Elements Premium (`2.0.2` → `2.0.28+` latest)**:
   - Update immediately in **WP Admin → Plugins** to patch unauthenticated stored XSS, file write, and SQLi advisories.
4. **[H3] Remove WP File Manager (`8.0.7`)**:
   - Deactivate and delete **WP File Manager** in **WP Admin → Plugins** (use Hostinger hPanel File Manager or SFTP instead).
5. **Upload & Activate Headless Hardening Plugin (`v1.2.0`)**:
   - **WP Admin → Plugins → Add New → Upload Plugin** → upload **`wordpress-companion/dac-headless-bridge.zip`** and activate/update it.
   - Optionally also upload **`wordpress-companion/dac-hardening.php`** to `wp-content/mu-plugins/dac-hardening.php` via hPanel File Manager so hardening cannot be accidentally deactivated.
6. **[H1 & H2] Protect WP Login & Block `xmlrpc.php`**:
   - Install **Wordfence** or **Solid Security**; enable **2FA for all admins** + login rate limiting / CAPTCHA on `wp-login.php`.
   - Apply the Hostinger `.htaccess` snippet below above `# BEGIN WordPress` in `public_html/.htaccess`.

### 2. This Week — MEDIUM / HIGH
7. **[M1] Update WordPress Core (`7.1.5` → `7.2.x`), Elementor (`4.4.2+`), and Hello Elementor Theme**; enable minor/security auto-updates.
8. **[H2] Retire `admindac` Username**:
   - Create a new administrator with a non-obvious username (e.g., `dac_ops_mgr_...`).
   - Reassign existing posts/pages when deleting `admindac`.
   - Set a public **Nickname / Display Name** distinct from the login username (`Users → Profile`).
9. **[M5] Audit Elementor AI / MCP & Application Passwords**:
   - Review `Users → Profile → Application Passwords` and revoke any unused tokens.
   - Disable unused Elementor AI / MCP features in Elementor settings if not actively used.
10. **Hostinger `public_html/.htaccess` (above `# BEGIN WordPress` on WP origin)** & **`wp-config.php`**:
    ```apache
    # ---- DAC WordPress origin hardening ----
    <IfModule mod_headers.c>
      Header always set Strict-Transport-Security "max-age=31536000"
      Header always set X-Content-Type-Options "nosniff"
      Header always set X-Frame-Options "SAMEORIGIN"
      Header always set Referrer-Policy "strict-origin-when-cross-origin"
      Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=()"
      Header always unset X-Powered-By
      Header unset X-Powered-By
    </IfModule>

    <Files xmlrpc.php>
      Require all denied
    </Files>

    <FilesMatch "^(readme\.html|license\.txt|wp-config-sample\.php)$">
      Require all denied
    </FilesMatch>

    <IfModule mod_rewrite.c>
      RewriteEngine On
      RewriteCond %{QUERY_STRING} (^|&)author=[0-9]+ [NC]
      RewriteRule ^ - [F]
      RewriteRule ^wp-content/plugins/[^/]+/readme\.txt$ - [F,NC]
    </IfModule>
    # ---- end DAC hardening ----
    ```
    In Hostinger **hPanel → Advanced → PHP Configuration**, set `expose_php = Off`.
    In `wp-config.php` (above `/* That's all, stop editing! */`):
    ```php
    define('DISALLOW_FILE_EDIT', true);
    ```
    Also upload **`public/.well-known/security.txt`** to Hostinger `public_html/.well-known/security.txt` while `dacdubai.com` still points to Hostinger.

### 3. Within 30 Days — DNS, Email & Cron
11. **[M3] Email Authentication (DMARC + DKIM)**:
    - Monitor DMARC reports arriving at `younus@dacdubai.com` for 2–4 weeks across Zoho, Brevo, and website mail.
    - Stage 2: update `_dmarc` TXT to `v=DMARC1; p=quarantine; rua=mailto:younus@dacdubai.com; adkim=r; aspf=r`.
    - Stage 3: update `_dmarc` TXT to `p=reject` once 100% of legitimate mail passes.
    - Upgrade Zoho DKIM key from 1024-bit to **2048-bit**.
12. **[L1 & L2] DNS CAA & DNSSEC**:
    - Check the live TLS issuer on `dacdubai.com` and add a `@ CAA 0 issue "<CA>"` DNS record.
    - Enable **DNSSEC** in your domain registrar / DNS panel if supported.
13. **[L4] Replace WP-Cron with hPanel Cron**:
    - Add a 5–15 minute cron job in Hostinger **hPanel → Advanced → Cron Jobs** hitting `wp-cron.php`, then add `define('DISABLE_WP_CRON', true);` in `wp-config.php`.
