import type { NextConfig } from 'next';

// React uses eval to reconstruct stack traces during local development.
const devEval = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';

const securityHeaders = [
  // Cloudflare sets the same header for the whole aki.sh zone (includeSubDomains);
  // this copy matters only when the site is reached without Cloudflare.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  // Enforced since 2026-12-09 after three weeks of report-only with no real violations.
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${devEval} https://challenges.cloudflare.com https://analytics.aki.sh https://adring.net https://ar-cdn.net https://static.cloudflareinsights.com`,
      "style-src 'self' 'unsafe-inline'",
      // Mutual-link banners can live on any site.
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://appwrite.aki.sh wss://appwrite.aki.sh https://analytics.aki.sh https://errors.aki.sh https://ntp-jp.aki.sh https://ar-cdn.net https://*.ar-cdn.net https://cloudflareinsights.com",
      "frame-src https://challenges.cloudflare.com https://tar1090.aki.sh",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      // Violations go to GlitchTip (errors.aki.sh, project portfolio).
      'report-uri https://errors.aki.sh/api/2/security/?glitchtip_key=c7b02c5c499a4f04afdbad2eea747818',
    ].join('; '),
  },
];

const nextConfig: NextConfig = {
  // Only the build wrapper enables maps. It removes them from the public directory before serving.
  productionBrowserSourceMaps: process.env.PRIVATE_SOURCE_MAPS === '1',
  turbopack: { debugIds: true },
  // The Sentry runtime resolves its own hook from Node's package directory.
  serverExternalPackages: ['@sentry/server-runtime-injection'],
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  async redirects() {
    return [
      {
        // The dashboard opens on its first tab. (Paths without a language are sent on by src/proxy.ts.)
        source: '/:locale/admin',
        destination: '/:locale/admin/projects',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
