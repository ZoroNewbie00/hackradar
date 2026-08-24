// app/manifest.ts
// Next.js's native manifest file convention — automatically served at
// /manifest.webmanifest and linked from <head>, no changes to layout.tsx needed.
// This makes the site installable/add-to-homescreen on mobile, which matters
// given the audience (students checking this on their phones) is exactly who
// benefits most from a one-tap home-screen icon.
//
// Icons: references /icon-192.png and /icon-512.png, which don't exist yet —
// app/icon.tsx (added alongside this file) covers the browser-tab favicon by
// generating one on the fly, but manifest icons for the install prompt/home
// screen need real static PNGs. Easiest path: export the same mark from
// app/icon.tsx at 192 and 512px using an image tool, or design one and drop
// it in /public.
// ═══════════════════════════════════════════════════════════════

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HackRadar — Every Hackathon. Every City. One Pulse.",
    short_name: "HackRadar",
    description: "Discover 247+ hackathons, ideathons, and case competitions across Mumbai & Pune. Live countdowns, verified data.",
    start_url: "/",
    display: "standalone",
    background_color: "#050508",
    theme_color: "#050508",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
    ],
  };
}
