/** @type {import('next').NextConfig} */
const securityHeaders = [
  // Stop the app from being embedded in iframes (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Never let browsers guess content types.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Don't leak full URLs to third parties.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // We don't use these browser APIs — lock them off.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Force HTTPS on repeat visits.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Report-only first: watch the reports before switching to enforcing.
  // Monaco needs 'unsafe-eval' + blob: workers; Next injects inline styles.
  {
    key: "Content-Security-Policy-Report-Only",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://cdn.jsdelivr.net",
      "worker-src 'self' blob:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://avatars.githubusercontent.com https://lh3.googleusercontent.com",
      "connect-src 'self' https://leetcode.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig = {
  // Files read while running, which the bundler can't see.
  outputFileTracingIncludes: {
    // The spare copy of the question data, which any page may need (lib/catalog.ts).
    "/**": ["./src/data/catalog.txt"],
    "/companies/*/opengraph-image*": ["./src/assets/share.jpg", "./src/assets/*.ttf", "./public/logos/*.png"],
    "/problems/*/opengraph-image*": ["./src/assets/share.jpg", "./src/assets/*.ttf"],
  },
  // Send these crawlers a finished <head> (title, description, address) instead of
  // streaming it in later. This is Next's own list, plus Googlebot.
  htmlLimitedBots:
    /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/i,
  images: {
    // 85 is for the full-screen photos, which look soft at the usual 75.
    qualities: [75, 85],
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
