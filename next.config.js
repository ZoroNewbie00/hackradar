/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Image domains
  images: {
    remotePatterns: [
      { protocol:"https", hostname:"unstop.com"         },
      { protocol:"https", hostname:"d8it4huxumps7.cloudfront.net" }, // Unstop CDN
      { protocol:"https", hostname:"avatars.githubusercontent.com" },
      { protocol:"https", hostname:"devfolio.co"         },
      { protocol:"https", hostname:"storage.googleapis.com" },
      { protocol:"https", hostname:"lh3.googleusercontent.com" },
      { protocol:"https", hostname:"*.supabase.co"       },
      { protocol:"https", hostname:"hackerearth.com"     },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400, // 1 day image cache
  },

  // Env vars exposed to client
  env: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? "https://hackradar.in",
  },

  // Headers for security
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key:"X-Frame-Options",           value:"DENY" },
          { key:"X-Content-Type-Options",    value:"nosniff" },
          { key:"Referrer-Policy",           value:"strict-origin-when-cross-origin" },
          { key:"Permissions-Policy",        value:"camera=(), microphone=(), geolocation=()" },
          { key:"X-DNS-Prefetch-Control",    value:"on" },
        ],
      },
      {
        // API routes: CORS (only hackradar.in in prod)
        source: "/api/(.*)",
        headers: [
          {
            key:   "Access-Control-Allow-Origin",
            value: process.env.NODE_ENV === "production" ? "https://hackradar.in" : "*",
          },
          { key:"Access-Control-Allow-Methods", value:"GET, POST, OPTIONS" },
          { key:"Access-Control-Allow-Headers", value:"Content-Type, Authorization" },
        ],
      },
    ];
  },

  // Rewrites for Meilisearch health check (admin only).
  // Skipped when MEILISEARCH_HOST is unset, otherwise the destination
  // interpolates to the literal "undefined/:path*" and the build rejects it.
  async rewrites() {
    if (!process.env.MEILISEARCH_HOST) return [];
    return [
      {
        source:      "/meilisearch/:path*",
        destination: `${process.env.MEILISEARCH_HOST}/:path*`,
      },
    ];
  },

  // Bundle analyzer (run with ANALYZE=true npx next build)
  ...(process.env.ANALYZE === "true"
    ? { webpack: (config) => { require("@next/bundle-analyzer")({ enabled:true })(config); return config; } }
    : {}),
};

module.exports = nextConfig;
