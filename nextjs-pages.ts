// ═══════════════════════════════════════════════════════════════
// app/layout.tsx  — Root layout: fonts, metadata, providers
// ═══════════════════════════════════════════════════════════════

import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets:  ["latin"],
  variable: "--font-display",
  weight:   ["500", "700", "800"],
  display:  "swap",
});

const inter = Inter({
  subsets:  ["latin"],
  variable: "--font-body",
  weight:   ["400", "500"],
  display:  "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets:  ["latin"],
  variable: "--font-mono",
  weight:   ["400", "500"],
  display:  "swap",
});

export const metadata: Metadata = {
  title:       { default: "HackRadar", template: "%s · HackRadar" },
  description: "Every hackathon, ideathon, and case competition across Mumbai & Pune — in one live feed. Verified data. Real countdowns.",
  keywords:    ["hackathon", "mumbai", "pune", "ideathon", "datathon", "case study", "college", "tech event"],
  authors:     [{ name: "HackRadar" }],
  creator:     "HackRadar",
  metadataBase: new URL("https://hackradar.in"),
  openGraph: {
    type:        "website",
    siteName:    "HackRadar",
    title:       "HackRadar — Every Hackathon. Every City. One Pulse.",
    description: "247 verified hackathons, ideathons, and case competitions across Mumbai & Pune.",
    url:         "https://hackradar.in",
    images: [{ url:"/og-image.png", width:1200, height:630 }],
  },
  twitter: {
    card:        "summary_large_image",
    title:       "HackRadar",
    description: "Mumbai & Pune hackathon discovery platform.",
    images:      ["/og-image.png"],
  },
  robots: {
    index:  true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  icons: {
    icon:  "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor:    "#050508",
  width:         "device-width",
  initialScale:  1,
  maximumScale:  5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/globals.css  — Minimal globals (tokens, resets)
// ═══════════════════════════════════════════════════════════════

/*
:root {
  --font-display: var(--font-display);
  --font-body:    var(--font-body);
  --font-mono:    var(--font-mono);

  --void:   #050508;
  --srf:    #0A0B12;
  --srf2:   #0F1018;
  --bdr:    #1C1E2E;
  --laser:  #00D4FF;
  --pulse:  #7B2FBE;
  --warn:   #FF6B35;
  --ok:     #00E676;
  --amber:  #F59E0B;
  --t1:     #F0F4FF;
  --t2:     #6B7A99;
  --t3:     #3D4466;
}

*, *::before, *::after { box-sizing: border-box; }

html  { scroll-behavior: smooth; }
body  {
  background: var(--void);
  color:      var(--t1);
  font-family:var(--font-body), system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

::-webkit-scrollbar       { width: 3px; height: 3px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #1C1E2E; border-radius: 2px; }
::-webkit-scrollbar-thumb:hover { background: rgba(0,212,255,0.3); }

*:focus-visible { outline: 2px solid #00D4FF; outline-offset: 2px; }
::selection     { background: rgba(0,212,255,0.18); }

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(18px); }
  to   { opacity: 1; transform: translateY(0); }
}
*/


// ═══════════════════════════════════════════════════════════════
// app/(site)/page.tsx  — Landing page (RSC + TanStack prefetch)
// ═══════════════════════════════════════════════════════════════

import { Suspense }              from "react";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons, hackathonKeys } from "@/lib/hooks/use-hackathons";
import { LandingPageClient }     from "@/components/pages/LandingPageClient";
import { prisma }                from "@/lib/prisma";
import type { Metadata }         from "next";

export const metadata: Metadata = {
  title:       "HackRadar — Every Hackathon. Every City. One Pulse.",
  description: "Discover 247+ hackathons, ideathons, and case competitions across Mumbai & Pune. Live countdowns, verified data.",
};

// ISR: regenerate at most every 30 minutes
export const revalidate = 1800;

export default async function HomePage() {
  const qc = new QueryClient();

  // Prefetch featured events + first page of listing in parallel
  await Promise.all([
    // Featured carousel
    qc.prefetchQuery({
      queryKey: hackathonKeys.featured(),
      queryFn:  async () => {
        const items = await prisma.hackathon.findMany({
          where:   { isFeatured: true, status: { notIn: ["CLOSED","CANCELLED"] } },
          select:  HACKATHON_LIST_SELECT,
          orderBy: { registrationClose: "asc" },
          take:    5,
        });
        return items;
      },
    }),
    // First page of upcoming + open events (for "This Week" sections)
    prefetchHackathons(qc, { sort: "closing" }, 1),
    prefetchHackathons(qc, { cities: ["MUMBAI","NAVI_MUMBAI"], sort: "closing" }, 1),
    prefetchHackathons(qc, { cities: ["PUNE"], sort: "closing" }, 1),
  ]);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <LandingPageClient />
      </Suspense>
    </HydrationBoundary>
  );
}

// Shared select shape used across page RSC prefetches
const HACKATHON_LIST_SELECT = {
  id: true, slug: true, title: true, shortDescription: true,
  genre: true, subGenre: true, organizer: true, organizerLogo: true,
  locationType: true, venueName: true, city: true,
  registrationOpen: true, registrationClose: true,
  eventStartDate: true, eventEndDate: true,
  minTeamSize: true, maxTeamSize: true, soloAllowed: true,
  registrationFee: true, prizePot: true, prizeBreakdown: true,
  registrationUrl: true, tags: true, coverImage: true, thumbnailImage: true,
  status: true, isFeatured: true, isVerified: true,
  rounds: {
    select: { roundNumber:true, name:true, startDate:true, endDate:true, isOnline:true, submissionType:true },
    orderBy: { roundNumber: "asc" as const },
  },
} as const;


// ═══════════════════════════════════════════════════════════════
// app/(site)/hackathons/page.tsx — Discovery listing (RSC)
// ═══════════════════════════════════════════════════════════════

import type { Metadata as HMeta }  from "next";
import { dehydrate as deh2, HydrationBoundary as HB2, QueryClient as QC2 } from "@tanstack/react-query";
import { prefetchHackathons as ph2, hackathonKeys as hk2 } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";

export const metadata2: HMeta = {
  title:       "All Hackathons · HackRadar",
  description: "Browse all hackathons, ideathons, datathons, and case studies across Mumbai & Pune. Filter by city, prize, team size, and more.",
};
export const revalidate2 = 1800;

type SearchParams = { [key: string]: string | string[] | undefined };

export async function HackathonsPage({ searchParams }: { searchParams: SearchParams }) {
  const qc = new QC2();

  // Parse genre filter from URL if present
  const genre   = typeof searchParams.genre === "string" ? searchParams.genre : undefined;
  const city    = typeof searchParams.city  === "string" ? searchParams.city  : undefined;
  const filters = {
    ...(genre  ? { genres:  [genre]  } : {}),
    ...(city   ? { cities:  [city]   } : {}),
    sort: "closing" as const,
  };

  await ph2(qc, filters, 1);

  return (
    <HB2 state={deh2(qc)}>
      <Suspense>
        <DiscoveryPageClient initialFilters={filters} />
      </Suspense>
    </HB2>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/(site)/hackathons/[slug]/page.tsx — Detail page (RSC)
// ═══════════════════════════════════════════════════════════════

import { notFound }              from "next/navigation";
import type { Metadata as DM }   from "next";
import { dehydrate as deh3, HydrationBoundary as HB3, QueryClient as QC3 } from "@tanstack/react-query";
import { hackathonKeys as hk3 }  from "@/lib/hooks/use-hackathons";
import { DetailPageClient }      from "@/components/pages/DetailPageClient";

export const revalidate3 = 600; // 10 min cache for detail pages

// Generate static params for the top 50 upcoming events
// (rest are server-rendered on demand)
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const upcoming = await prisma.hackathon.findMany({
    where:   { status: { notIn: ["CLOSED","CANCELLED"] } },
    select:  { slug: true },
    orderBy: { registrationClose: "asc" },
    take:    50,
  });
  return upcoming.map(h => ({ slug: h.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<DM> {
  const hack = await prisma.hackathon.findUnique({
    where:  { slug: params.slug },
    select: { title:true, shortDescription:true, organizer:true, coverImage:true, genre:true, city:true },
  });

  if (!hack) return { title: "Not Found · HackRadar" };

  return {
    title:       `${hack.title} · HackRadar`,
    description: hack.shortDescription,
    openGraph: {
      title:       hack.title,
      description: `${hack.shortDescription} · Organised by ${hack.organizer}`,
      images:      hack.coverImage ? [hack.coverImage] : ["/og-image.png"],
    },
  };
}

export async function DetailPage({ params }: { params: { slug: string } }) {
  const hack = await prisma.hackathon.findUnique({
    where:  { slug: params.slug },
    select: {
      ...HACKATHON_LIST_SELECT,
      fullDescription: true,
      venueAddress:    true,
      latitude:        true,
      longitude:       true,
      websiteUrl:      true,
      instagramUrl:    true,
      prizeBreakdown:  true,
      college: {
        select: { name:true, shortName:true, instagramHandle:true, website:true },
      },
    },
  });

  if (!hack) notFound();

  const qc = new QC3();
  qc.setQueryData(hk3.detail(params.slug), hack);

  // Prefetch related hackathons (same genre)
  await ph2(qc, { genres: [hack.genre], sort: "closing" } as any, 1);

  return (
    <HB3 state={deh3(qc)}>
      <Suspense>
        <DetailPageClient slug={params.slug} />
      </Suspense>
    </HB3>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/(site)/colleges/page.tsx — College directory (RSC)
// ═══════════════════════════════════════════════════════════════

import type { Metadata as CM } from "next";

export const collegesMetadata: CM = {
  title:       "College Directory · HackRadar",
  description: "38 Mumbai & Pune engineering and management colleges tracked on HackRadar. View each college's upcoming hackathons.",
};
export const revalidate4 = 3600;

export async function CollegesPage() {
  const colleges = await prisma.college.findMany({
    orderBy: [{ city: "asc" }, { name: "asc" }],
    include: {
      hackathons: {
        where:   { status: { notIn: ["CLOSED","CANCELLED"] } },
        select:  { id:true, title:true, status:true, registrationClose:true },
        orderBy: { registrationClose: "asc" },
        take:    3,
      },
      _count: { select: { hackathons: true } },
    },
  });

  return (
    <div style={{ position:"relative", zIndex:1, maxWidth:1200, margin:"0 auto", padding:"40px 24px 80px" }}>
      <h1 style={{ fontFamily:"var(--font-display)", fontSize:32, fontWeight:800, marginBottom:8 }}>
        College Directory
      </h1>
      <p style={{ color:"var(--t2)", marginBottom:40, fontSize:16 }}>
        {colleges.length} colleges across Mumbai & Pune tracked on HackRadar.
      </p>

      {/* Group by city */}
      {(["MUMBAI","NAVI_MUMBAI","PUNE","DELHI","NATIONAL"] as const).map(city => {
        const cityColleges = colleges.filter(c => c.city === city);
        if (!cityColleges.length) return null;
        const cityLabel = {
          MUMBAI:      "Mumbai",
          NAVI_MUMBAI: "Navi Mumbai",
          PUNE:        "Pune",
          DELHI:       "Delhi NCR",
          NATIONAL:    "National",
        }[city];

        return (
          <section key={city} style={{ marginBottom:48 }}>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:18, fontWeight:700, marginBottom:20, color:"var(--t1)", display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ width:24, height:2, background:"var(--laser)", display:"inline-block" }}/>
              {cityLabel}
              <span style={{ fontSize:13, color:"var(--t3)", fontWeight:400 }}>({cityColleges.length})</span>
            </h2>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:16 }}>
              {cityColleges.map(col => (
                <a key={col.id} href={`/colleges/${col.shortName.toLowerCase().replace(/\s+/g,"-")}`}
                  style={{ display:"block", background:"var(--srf)", border:"1px solid var(--bdr)", borderRadius:8, padding:"20px", textDecoration:"none", transition:"border-color 0.2s,box-shadow 0.2s" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor="rgba(0,212,255,0.4)"; (e.currentTarget as HTMLElement).style.boxShadow="0 0 20px rgba(0,212,255,0.08)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor="var(--bdr)"; (e.currentTarget as HTMLElement).style.boxShadow="none"; }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                    <div>
                      <div style={{ fontFamily:"var(--font-display)", fontSize:15, fontWeight:700, color:"var(--t1)" }}>{col.name}</div>
                      <div style={{ fontSize:12, color:"var(--t3)", fontFamily:"var(--font-mono)" }}>{col.shortName}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontSize:20, fontWeight:800, color:"var(--laser)", fontFamily:"var(--font-display)" }}>{col._count.hackathons}</div>
                      <div style={{ fontSize:11, color:"var(--t3)" }}>events</div>
                    </div>
                  </div>
                  {col.hackathons.length > 0 && (
                    <div style={{ borderTop:"1px solid var(--bdr)", paddingTop:12, display:"flex", flexDirection:"column", gap:6 }}>
                      {col.hackathons.map(h => (
                        <div key={h.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                          <span style={{ fontSize:12, color:"var(--t2)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:"70%" }}>{h.title}</span>
                          <span style={{ fontSize:11, color: h.status === "REGISTRATION_OPEN" ? "var(--ok)" : h.status === "REGISTRATION_CLOSING_SOON" ? "var(--warn)" : "var(--t3)", flexShrink:0 }}>
                            {h.status === "REGISTRATION_OPEN" ? "Open" : h.status === "REGISTRATION_CLOSING_SOON" ? "Closing" : "Upcoming"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </a>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/sitemap.ts  — Dynamic sitemap (all hackathon detail pages)
// ═══════════════════════════════════════════════════════════════

import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const BASE = "https://hackradar.in";

  // Static pages
  const statics: MetadataRoute.Sitemap = [
    { url: BASE,                   lastModified: new Date(), changeFrequency: "daily",   priority: 1.0 },
    { url: `${BASE}/hackathons`,   lastModified: new Date(), changeFrequency: "hourly",  priority: 0.9 },
    { url: `${BASE}/ideathons`,    lastModified: new Date(), changeFrequency: "daily",   priority: 0.8 },
    { url: `${BASE}/case-studies`, lastModified: new Date(), changeFrequency: "daily",   priority: 0.8 },
    { url: `${BASE}/datathons`,    lastModified: new Date(), changeFrequency: "daily",   priority: 0.7 },
    { url: `${BASE}/map`,          lastModified: new Date(), changeFrequency: "daily",   priority: 0.7 },
    { url: `${BASE}/calendar`,     lastModified: new Date(), changeFrequency: "daily",   priority: 0.6 },
    { url: `${BASE}/colleges`,     lastModified: new Date(), changeFrequency: "weekly",  priority: 0.6 },
  ];

  // Dynamic hackathon pages
  const hackathons = await prisma.hackathon.findMany({
    where:   { status: { notIn: ["CANCELLED"] } },
    select:  { slug: true, updatedAt: true, status: true },
    orderBy: { updatedAt: "desc" },
  });

  const hackPages: MetadataRoute.Sitemap = hackathons.map(h => ({
    url:            `${BASE}/hackathons/${h.slug}`,
    lastModified:   h.updatedAt,
    changeFrequency:["UPCOMING","REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON"].includes(h.status)
      ? "hourly"
      : "weekly",
    priority: h.status === "REGISTRATION_OPEN" ? 0.9 : 0.6,
  }));

  // College pages
  const colleges = await prisma.college.findMany({ select: { shortName: true, updatedAt: true } });
  const collegePages: MetadataRoute.Sitemap = colleges.map(c => ({
    url:            `${BASE}/colleges/${c.shortName.toLowerCase().replace(/\s+/g, "-")}`,
    lastModified:   c.updatedAt,
    changeFrequency:"weekly" as const,
    priority:       0.5,
  }));

  return [...statics, ...hackPages, ...collegePages];
}


// ═══════════════════════════════════════════════════════════════
// app/robots.ts
// ═══════════════════════════════════════════════════════════════

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow:     ["/"],
        disallow:  ["/admin/", "/api/", "/sign-in", "/sign-up"],
      },
    ],
    sitemap:  "https://hackradar.in/sitemap.xml",
    host:     "https://hackradar.in",
  };
}


// ═══════════════════════════════════════════════════════════════
// app/(site)/not-found.tsx  — 404 page
// ═══════════════════════════════════════════════════════════════

import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, textAlign:"center", position:"relative", zIndex:1 }}>
      <div style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--laser)", letterSpacing:"0.2em", textTransform:"uppercase", marginBottom:16 }}>404</div>
      <h1 style={{ fontFamily:"var(--font-display)", fontSize:40, fontWeight:800, color:"var(--t1)", margin:"0 0 12px" }}>
        Page Not Found
      </h1>
      <p style={{ fontSize:16, color:"var(--t2)", marginBottom:32 }}>
        This hackathon may have ended, or the URL changed.
      </p>
      <Link href="/hackathons" style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"11px 22px", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.4)", borderRadius:6, color:"var(--laser)", textDecoration:"none", fontWeight:700, fontFamily:"var(--font-display)", fontSize:14 }}>
        Browse All Events →
      </Link>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/(site)/loading.tsx — Global loading skeleton
// ═══════════════════════════════════════════════════════════════

export default function Loading() {
  return (
    <div style={{ maxWidth:1200, margin:"80px auto", padding:"0 24px", display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:20 }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} style={{ background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:8, overflow:"hidden", opacity: 1 - i * 0.1 }}>
          {/* Cover skeleton */}
          <div style={{ height:90, background:"linear-gradient(90deg,#0F1018 25%,#151620 50%,#0F1018 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s ease-in-out infinite" }}/>
          {/* Content skeleton */}
          <div style={{ padding:16 }}>
            <div style={{ height:10, background:"#1C1E2E", borderRadius:4, marginBottom:12, width:"60%" }}/>
            <div style={{ height:18, background:"#1C1E2E", borderRadius:4, marginBottom:8, width:"90%" }}/>
            <div style={{ height:14, background:"#1C1E2E", borderRadius:4, marginBottom:20, width:"50%" }}/>
            {[100, 80, 70, 90].map((w, j) => (
              <div key={j} style={{ height:10, background:"#1C1E2E", borderRadius:3, marginBottom:8, width:`${w}%` }}/>
            ))}
            <div style={{ height:36, background:"#1C1E2E", borderRadius:6, marginTop:16 }}/>
          </div>
        </div>
      ))}
      <style>{`@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
    </div>
  );
}
