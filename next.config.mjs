import fs from 'node:fs';
import path from 'node:path';
import { LEGACY_REDIRECTS } from './src/data/legacyRedirects.js';

function resolveWpTarget() {
  const envUrl =
    process.env.WP_BASE_URL ||
    process.env.NEXT_PUBLIC_WP_BASE_URL ||
    process.env.VITE_WP_BASE_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');

  try {
    const cfgPath = path.join(process.cwd(), 'public', 'wp-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (cfg?.wpBaseUrl) return String(cfg.wpBaseUrl).replace(/\/$/, '');
    }
  } catch {
    // Fallback cleanly
  }
  return 'https://dacdubai.com';
}

const WP_TARGET = resolveWpTarget();

const SECURITY_HEADERS = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  {
    key: 'Content-Security-Policy',
    value:
      "default-src 'self'; script-src 'self' 'unsafe-inline' https://vercel.live; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://vercel.live; font-src 'self' data: https://fonts.gstatic.com https://vercel.live https://assets.vercel.com; img-src 'self' data: blob: https:; connect-src 'self' https://dacdubai.com https://*.dacdubai.com https://vercel.live wss://ws-us3.pusher.com; frame-src 'self' https://maps.google.com https://www.google.com https://www.youtube.com https://www.youtube-nocookie.com https://vercel.live; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: SECURITY_HEADERS,
      },
      {
        source: '/.well-known/security.txt',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=3600' },
        ],
      },
    ];
  },
  async redirects() {
    return LEGACY_REDIRECTS;
  },
  async rewrites() {
    return [
      {
        source: '/wp-json/:path*',
        destination: `${WP_TARGET}/wp-json/:path*`,
      },
    ];
  },
};

export default nextConfig;
