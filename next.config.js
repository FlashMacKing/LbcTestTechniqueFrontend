const getSecurityHeaders = () => {
  // Next.js needs eval in development only
  const scriptSources = process.env.NODE_ENV === 'development' ? "'self' 'unsafe-eval'" : "'self'"
  const contentSecurityPolicy = [
    "default-src 'self'",
    `script-src ${scriptSources}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')

  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'same-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ]
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js 15 now uses app directory by default
  // We're keeping pages directory for backward compatibility
  // but can migrate to app directory later
  eslint: {
    ignoreDuringBuilds: true,
  },
  // French at /, English at /en. The same list is in src/shared/i18n/locales.ts
  i18n: {
    locales: ['fr', 'en'],
    defaultLocale: 'fr',
  },
  poweredByHeader: false,
  // Without locale: false, the rule would only match the addresses that start with a locale
  headers: async () => [{ source: '/:path*', locale: false, headers: getSecurityHeaders() }],
}

module.exports = nextConfig
