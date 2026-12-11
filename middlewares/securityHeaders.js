/**
 * Security Headers Middleware
 * Menambahkan HTTP Security Headers termasuk Content Security Policy (CSP)
 * sebagai lapisan pertahanan tambahan (Defense in Depth) terhadap XSS dan clickjacking.
 */

const securityHeaders = (req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://unpkg.com",
      "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://unpkg.com",
      "font-src 'self' https://cdnjs.cloudflare.com data:",
      "img-src 'self' https://images.unsplash.com data:",
      "connect-src 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "base-uri 'self'"
    ].join('; ')
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');

  next();
};

module.exports = securityHeaders;
