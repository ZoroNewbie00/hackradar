// ════════════════════════════════════════════════════════════════
// tailwind.config.ts
// ════════════════════════════════════════════════════════════════

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        void:    "#050508",
        surface: { DEFAULT:"#0A0B12", alt:"#0F1018" },
        border:  "#1C1E2E",
        laser:   { DEFAULT:"#00D4FF", dim:"rgba(0,212,255,0.13)" },
        pulse:   { DEFAULT:"#7B2FBE", dim:"rgba(123,47,190,0.13)" },
        warn:    "#FF6B35",
        success: "#00E676",
        text:    { primary:"#F0F4FF", secondary:"#6B7A99", tertiary:"#3D4466" },
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        body:    ["Inter",          "sans-serif"],
        mono:    ["JetBrains Mono", "monospace"],
      },
      animation: {
        scan:   "scan 6s linear infinite",
        bfly:   "bfly 9s ease-in-out infinite",
        np:     "np 2s ease-in-out infinite alternate",
        fup:    "fup 0.5s ease both",
        gblink: "gblink 2s ease-in-out infinite",
        swp:    "swp 0.65s ease forwards",
      },
      keyframes: {
        scan:   { to: { strokeDashoffset: "-80" } },
        bfly:   {
          "0%":   { strokeDashoffset:"2200", opacity:"0" },
          "8%":   { opacity:"0.5" },
          "88%":  { opacity:"0.25" },
          "100%": { strokeDashoffset:"0", opacity:"0" },
        },
        np:     { "0%,100%":{ opacity:"0.2" }, "50%":{ opacity:"0.7" } },
        fup:    { from:{ opacity:"0", transform:"translateY(18px)" }, to:{ opacity:"1", transform:"translateY(0)" } },
        gblink: {
          "0%,100%":{ boxShadow:"0 0 0 1px rgba(0,230,118,0.3)" },
          "50%":    { boxShadow:"0 0 0 1px rgba(0,230,118,0.6), 0 0 10px rgba(0,230,118,0.2)" },
        },
        swp:    { from:{ left:"-65%" }, to:{ left:"165%" } },
      },
      boxShadow: {
        laser:       "0 0 0 1px #00D4FF, 0 0 20px rgba(0,212,255,0.2)",
        "laser-lg":  "0 0 0 1px #00D4FF, 0 0 32px rgba(0,212,255,0.3), 0 8px 32px rgba(0,0,0,0.5)",
        "card":      "0 0 0 1px rgba(0,212,255,0.15), 0 4px 16px rgba(0,0,0,0.4)",
        "card-hover":"0 0 0 1px rgba(0,212,255,0.4), 0 0 28px rgba(0,212,255,0.12), 0 8px 32px rgba(0,0,0,0.6)",
      },
      backdropBlur: { xs:"2px" },
      borderRadius: { card:"8px" },
    },
  },
  plugins: [],
};

export default config;


// ════════════════════════════════════════════════════════════════
// next.config.js
// ════════════════════════════════════════════════════════════════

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

  // Rewrites for Meilisearch health check (admin only)
  async rewrites() {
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


// ════════════════════════════════════════════════════════════════
// middleware.ts  (root of Next.js project)
// ════════════════════════════════════════════════════════════════

import { authMiddleware } from "@clerk/nextjs";
import { NextResponse, type NextRequest } from "next/server";

export default authMiddleware({
  // Public routes — no auth required
  publicRoutes: [
    "/",
    "/hackathons",
    "/hackathons/(.*)",
    "/ideathons",
    "/case-studies",
    "/datathons",
    "/design",
    "/discover",
    "/map",
    "/calendar",
    "/colleges",
    "/colleges/(.*)",
    "/search",
    "/api/hackathons",
    "/api/hackathons/(.*)",
    "/api/search",
    "/api/notify",
    // Vercel Cron (auth checked inside the handler)
    "/api/scraper/trigger",
  ],

  // Protect admin routes — Clerk redirects to sign-in
  afterAuth(auth, req) {
    const url  = req.nextUrl;
    const isAdmin = url.pathname.startsWith("/admin");

    if (isAdmin && !auth.userId) {
      const signIn = new URL("/sign-in", req.url);
      signIn.searchParams.set("redirect_url", url.pathname);
      return NextResponse.redirect(signIn);
    }

    // Admin role check (set in Clerk dashboard under user metadata)
    if (isAdmin && auth.sessionClaims?.metadata?.role !== "admin") {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  },
});

export const config = {
  matcher: [
    // Match all routes except Next.js internals and static files
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};


// ════════════════════════════════════════════════════════════════
// lib/prisma.ts  — Singleton Prisma client
// ════════════════════════════════════════════════════════════════

import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var _prisma: PrismaClient | undefined;
}

/**
 * In development, Next.js hot-reload creates a new module instance on
 * every reload — which would exhaust PgBouncer connection slots fast.
 * We attach the client to `globalThis` to reuse it across reloads.
 * In production, module-level singletons work correctly.
 */
export const prisma =
  global._prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development"
      ? ["query", "warn", "error"]
      : ["error"],
    errorFormat: "pretty",
  });

if (process.env.NODE_ENV !== "production") {
  global._prisma = prisma;
}


// ════════════════════════════════════════════════════════════════
// app/providers.tsx  — TanStack Query + Clerk + Sonner
// ════════════════════════════════════════════════════════════════

"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  // Each browser tab gets its own QueryClient — no shared state across tabs
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime:  5 * 60 * 1000,   // 5 min
            gcTime:     30 * 60 * 1000,  // 30 min
            retry:      (failureCount, error) => {
              // Don't retry 404s
              if ((error as any)?.message?.includes("404")) return false;
              return failureCount < 2;
            },
            refetchOnWindowFocus:      true,
            refetchOnReconnect:        true,
            refetchIntervalInBackground: false,
          },
          mutations: {
            retry: 1,
          },
        },
      })
  );

  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!}
      appearance={{
        variables: {
          colorPrimary:       "#00D4FF",
          colorBackground:    "#0A0B12",
          colorText:          "#F0F4FF",
          colorTextSecondary: "#6B7A99",
          colorInputBackground:"#050508",
          borderRadius:       "6px",
        },
      }}
    >
      <QueryClientProvider client={queryClient}>
        {children}
        <ReactQueryDevtools initialIsOpen={false} />
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background:  "#0F1018",
              border:      "1px solid #1C1E2E",
              color:       "#F0F4FF",
              borderRadius:"8px",
            },
          }}
        />
      </QueryClientProvider>
    </ClerkProvider>
  );
}
