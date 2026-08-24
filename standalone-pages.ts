// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/hackathons/page.tsx
// Route: /hackathons — main discovery listing
// ════════════════════════════════════════════════════════════════

import { Suspense }         from "react";
import type { Metadata }    from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }            from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "All Hackathons · HackRadar",
  description: "Browse all hackathons, ideathons, datathons, and case studies across Mumbai & Pune. Filter by city, prize, team size, and registration fee.",
  alternates:  { canonical: "https://hackradar.in/hackathons" },
};

export const revalidate = 1800; // ISR — 30 min

export default async function HackathonsPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { sort: "closing" }, 1);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/hackathons/[slug]/page.tsx
// Route: /hackathons/[slug] — individual event detail page
// ════════════════════════════════════════════════════════════════

import { notFound }          from "next/navigation";
import { Suspense }          from "react";
import type { Metadata }     from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { hackathonKeys, prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DetailPageClient }  from "@/components/pages/DetailPageClient";
import { prisma }            from "@/lib/prisma";
import { Loading }           from "@/app/(site)/loading";

export const revalidate = 600; // 10-min ISR for detail pages

// Pre-generate the 50 soonest-closing hackathons at build time
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const hacks = await prisma.hackathon.findMany({
    where:   { status: { notIn: ["CLOSED", "CANCELLED"] } },
    select:  { slug: true },
    orderBy: { registrationClose: "asc" },
    take:    50,
  });
  return hacks.map(h => ({ slug: h.slug }));
}

export async function generateMetadata(
  { params }: { params: { slug: string } }
): Promise<Metadata> {
  const hack = await prisma.hackathon.findUnique({
    where:  { slug: params.slug },
    select: { title: true, shortDescription: true, organizer: true, coverImage: true, city: true, genre: true },
  });

  if (!hack) return { title: "Event Not Found · HackRadar" };

  return {
    title:       `${hack.title} · HackRadar`,
    description: `${hack.shortDescription} Organised by ${hack.organizer}.`,
    alternates:  { canonical: `https://hackradar.in/hackathons/${params.slug}` },
    openGraph: {
      title:       hack.title,
      description: hack.shortDescription,
      images:      hack.coverImage ? [hack.coverImage] : ["/og-image.png"],
      type:        "article",
    },
    twitter: {
      card:        "summary_large_image",
      title:       hack.title,
      description: hack.shortDescription,
    },
  };
}

export default async function HackathonDetailPage(
  { params }: { params: { slug: string } }
) {
  // Quick existence check — if not found, render 404 immediately
  const exists = await prisma.hackathon.findUnique({
    where:  { slug: params.slug },
    select: { id: true },
  });
  if (!exists) notFound();

  const qc = new QueryClient();
  // Seed detail cache so DetailPageClient renders without a loading state
  const hack = await prisma.hackathon.findUnique({
    where:  { slug: params.slug },
    select: {
      id:true, slug:true, title:true, shortDescription:true, fullDescription:true,
      genre:true, subGenre:true, organizer:true, organizerLogo:true,
      locationType:true, venueName:true, venueAddress:true, city:true,
      latitude:true, longitude:true,
      registrationOpen:true, registrationClose:true,
      eventStartDate:true, eventEndDate:true,
      minTeamSize:true, maxTeamSize:true, soloAllowed:true,
      registrationFee:true, prizePot:true, prizeBreakdown:true,
      registrationUrl:true, websiteUrl:true, instagramUrl:true,
      tags:true, coverImage:true, thumbnailImage:true,
      status:true, isFeatured:true, isVerified:true,
      rounds: { select:{ roundNumber:true, name:true, description:true, startDate:true, endDate:true, isOnline:true, submissionType:true }, orderBy:{ roundNumber:"asc" } },
      college:{ select:{ name:true, shortName:true, instagramHandle:true, website:true, logoUrl:true, city:true } },
    },
  });

  qc.setQueryData(hackathonKeys.detail(params.slug), hack);
  // Pre-fetch related events
  await prefetchHackathons(qc, { genres: [hack!.genre as any], sort: "closing" }, 1);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DetailPageClient slug={params.slug} />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/ideathons/page.tsx
// Route: /ideathons
// ════════════════════════════════════════════════════════════════

import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Ideathons in Mumbai & Pune · HackRadar",
  description: "Pitch your idea and win without writing a line of code. All ideathons and idea pitch competitions across Mumbai & Pune.",
  alternates:  { canonical: "https://hackradar.in/ideathons" },
};
export const revalidate = 1800;

export default async function IdeathonsPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["IDEATHON"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["IDEATHON"], sort: "closing" }}
          genreLabel="Ideathon"
          accentColor="#7B2FBE"
        />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/case-studies/page.tsx
// Route: /case-studies
// ════════════════════════════════════════════════════════════════

import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Case Study Competitions in Mumbai & Pune · HackRadar",
  description: "Case competitions from top B-schools and corporates in Mumbai & Pune. Strategy, analysis, and presentation skills win here.",
  alternates:  { canonical: "https://hackradar.in/case-studies" },
};
export const revalidate = 1800;

export default async function CaseStudiesPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["CASE_STUDY"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["CASE_STUDY"], sort: "closing" }}
          genreLabel="Case Study Competition"
          accentColor="#F59E0B"
        />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/datathons/page.tsx
// Route: /datathons
// ════════════════════════════════════════════════════════════════

import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Datathons & ML Competitions in Mumbai & Pune · HackRadar",
  description: "Data science competitions, ML challenges, and datathons across Mumbai & Pune. Predict, classify, and win.",
  alternates:  { canonical: "https://hackradar.in/datathons" },
};
export const revalidate = 1800;

export default async function DatathonsPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["DATATHON"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["DATATHON"], sort: "closing" }}
          genreLabel="Datathon"
          accentColor="#00E676"
        />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/design/page.tsx
// Route: /design
// ════════════════════════════════════════════════════════════════

import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Design Sprints & UI/UX Competitions · HackRadar",
  description: "UI/UX design sprints and product design competitions across Mumbai & Pune. No coding required.",
  alternates:  { canonical: "https://hackradar.in/design" },
};
export const revalidate = 1800;

export default async function DesignPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["DESIGN_SPRINT"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["DESIGN_SPRINT"], sort: "closing" }}
          genreLabel="Design Sprint"
          accentColor="#FF6B9D"
        />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/build/page.tsx
// Route: /build
// ════════════════════════════════════════════════════════════════

import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Build Sprints in Mumbai & Pune · HackRadar",
  description: "8-hour and 12-hour mini hackathons across Mumbai & Pune. Ship fast, demo faster.",
  alternates:  { canonical: "https://hackradar.in/build" },
};
export const revalidate = 1800;

export default async function BuildPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["BUILD_SPRINT"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["BUILD_SPRINT"], sort: "closing" }}
          genreLabel="Build Sprint"
          accentColor="#FF6B35"
        />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/coding/page.tsx
// Route: /coding
// ════════════════════════════════════════════════════════════════

import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Coding Contests & Competitive Programming · HackRadar",
  description: "DSA competitions, competitive programming contests, and algorithm challenges across Mumbai & Pune.",
  alternates:  { canonical: "https://hackradar.in/coding" },
};
export const revalidate = 1800;

export default async function CodingPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["CODING_CONTEST"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["CODING_CONTEST"], sort: "closing" }}
          genreLabel="Coding Contest"
          accentColor="#4299E1"
        />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/open/page.tsx
// Route: /open
// ════════════════════════════════════════════════════════════════

import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Open Innovation Hackathons · HackRadar",
  description: "Cross-domain open innovation hackathons in Mumbai & Pune. Any problem, any stack, any idea.",
  alternates:  { canonical: "https://hackradar.in/open" },
};
export const revalidate = 1800;

export default async function OpenPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["OPEN_INNOVATION"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["OPEN_INNOVATION"], sort: "closing" }}
          genreLabel="Open Innovation"
          accentColor="#38B2AC"
        />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/map/page.tsx
// Route: /map — interactive Mapbox event map
// ════════════════════════════════════════════════════════════════

import { Suspense }        from "react";
import type { Metadata }   from "next";
import dynamic             from "next/dynamic";

export const metadata: Metadata = {
  title:       "Event Map · HackRadar",
  description: "Map view of all hackathons, ideathons, and case competitions across Mumbai & Pune.",
  alternates:  { canonical: "https://hackradar.in/map" },
};

// Map requires browser APIs — no SSR
const MapPageClient = dynamic(
  () => import("@/components/pages/MapPageClient"),
  { ssr: false, loading: () => <div style={{ height:"calc(100vh - 60px)", background:"#050508" }}/> }
);

export default function MapPage() {
  return (
    <Suspense fallback={<div style={{ height:"calc(100vh - 60px)", background:"#050508" }}/>}>
      <MapPageClient />
    </Suspense>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/calendar/page.tsx
// Route: /calendar — month/week event calendar
// ════════════════════════════════════════════════════════════════

import { Suspense }        from "react";
import type { Metadata }   from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { CalendarPageClient } from "@/components/pages/CalendarPageClient";
import { Loading }            from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Event Calendar · HackRadar",
  description: "Month and week view of all hackathons, ideathons, and competitions across Mumbai & Pune.",
  alternates:  { canonical: "https://hackradar.in/calendar" },
};
export const revalidate = 1800;

export default async function CalendarPage() {
  const qc = new QueryClient();
  // Pre-fetch 3 months of events
  await prefetchHackathons(qc, { sort: "date" }, 1);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <CalendarPageClient />
      </Suspense>
    </HydrationBoundary>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/colleges/page.tsx
// Route: /colleges — college directory
// ════════════════════════════════════════════════════════════════

import type { Metadata }  from "next";
import { prisma }         from "@/lib/prisma";
import { CITY_LABELS }    from "@/lib/utils";
import Link               from "next/link";
import { collegeSlug }    from "@/lib/utils";

export const metadata: Metadata = {
  title:       "College Directory · HackRadar",
  description: "38 Mumbai & Pune engineering and management colleges tracked on HackRadar. View each college's upcoming hackathons.",
  alternates:  { canonical: "https://hackradar.in/colleges" },
};
export const revalidate = 3600;

export default async function CollegesPage() {
  const colleges = await prisma.college.findMany({
    orderBy: [{ city: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { hackathons: true } },
      hackathons: {
        where:   { status: { notIn: ["CLOSED","CANCELLED"] } },
        select:  { id:true, title:true, status:true, genre:true },
        orderBy: { registrationClose: "asc" },
        take:    3,
      },
    },
  });

  const cityGroups = (["MUMBAI","MUMBAI","NAVI_MUMBAI","PUNE"] as const).map(city => ({
    city,
    label:    CITY_LABELS[city] ?? city,
    colleges: colleges.filter(c => c.city === city),
  }));

  const GENRE_COLORS: Record<string,string> = {
    HACKATHON:"#00D4FF", IDEATHON:"#7B2FBE", CASE_STUDY:"#F59E0B",
    DATATHON:"#00E676",  DESIGN_SPRINT:"#FF6B9D", BUILD_SPRINT:"#FF6B35",
    CODING_CONTEST:"#4299E1", OPEN_INNOVATION:"#38B2AC",
  };

  const STATUS_C: Record<string,string> = {
    REGISTRATION_OPEN:"#00E676", REGISTRATION_CLOSING_SOON:"#FF6B35",
    UPCOMING:"#6B7A99", ONGOING:"#00D4FF",
  };

  return (
    <div style={{ maxWidth:1200, margin:"0 auto", padding:"40px 24px 80px", position:"relative", zIndex:1 }}>
      <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:32, fontWeight:800, color:"#F0F4FF", margin:"0 0 8px" }}>
        College Directory
      </h1>
      <p style={{ color:"#6B7A99", fontSize:16, marginBottom:48 }}>
        {colleges.length} colleges across Mumbai &amp; Pune tracked on HackRadar.
      </p>

      {cityGroups.map(({ city, label, colleges: group }) => {
        if (!group.length) return null;
        return (
          <section key={city} style={{ marginBottom:52 }}>
            <h2 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:18, fontWeight:700, color:"#F0F4FF", margin:"0 0 20px", display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ width:24, height:2, background:"#00D4FF", display:"inline-block" }}/>
              {label}
              <span style={{ fontSize:13, color:"#3D4466", fontWeight:400 }}>({group.length})</span>
            </h2>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:16 }}>
              {group.map(col => (
                <Link key={col.id} href={`/colleges/${collegeSlug(col.shortName)}`}
                  style={{ display:"block", background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:8, padding:20, textDecoration:"none", transition:"border-color 0.2s,box-shadow 0.2s" }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor="rgba(0,212,255,0.4)"; el.style.boxShadow="0 0 20px rgba(0,212,255,0.08)"; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor="#1C1E2E"; el.style.boxShadow="none"; }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                    <div>
                      <div style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:15, fontWeight:700, color:"#F0F4FF" }}>{col.name}</div>
                      <div style={{ fontSize:11, color:"#3D4466", fontFamily:"var(--font-mono,'JetBrains Mono',monospace)", marginTop:2 }}>{col.shortName}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontSize:22, fontWeight:800, color:"#00D4FF", fontFamily:"var(--font-display,'Space Grotesk',sans-serif)" }}>{col._count.hackathons}</div>
                      <div style={{ fontSize:10, color:"#3D4466" }}>events</div>
                    </div>
                  </div>
                  {col.hackathons.length > 0 && (
                    <div style={{ borderTop:"1px solid #1C1E2E", paddingTop:10, display:"flex", flexDirection:"column", gap:5 }}>
                      {col.hackathons.map(h => (
                        <div key={h.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:6, minWidth:0 }}>
                            <div style={{ width:6, height:6, borderRadius:"50%", background:GENRE_COLORS[h.genre] ?? "#00D4FF", flexShrink:0 }}/>
                            <span style={{ fontSize:12, color:"#6B7A99", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{h.title}</span>
                          </div>
                          <span style={{ fontSize:10, color:STATUS_C[h.status] ?? "#6B7A99", flexShrink:0, marginLeft:8, fontWeight:600 }}>
                            {h.status === "REGISTRATION_OPEN" ? "Open" : h.status === "REGISTRATION_CLOSING_SOON" ? "Closing" : "Soon"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/colleges/[slug]/page.tsx
// Route: /colleges/[slug] — individual college profile
// ════════════════════════════════════════════════════════════════

import { notFound }          from "next/navigation";
import type { Metadata }     from "next";
import { prisma }            from "@/lib/prisma";
import { CollegeProfileClient } from "@/components/pages/CollegeProfileClient";
import { collegeSlug }       from "@/lib/utils";

export const revalidate = 3600;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const colleges = await prisma.college.findMany({ select: { shortName: true } });
  return colleges.map(c => ({ slug: collegeSlug(c.shortName) }));
}

export async function generateMetadata(
  { params }: { params: { slug: string } }
): Promise<Metadata> {
  const college = await prisma.college.findFirst({
    where: { shortName: { equals: params.slug.replace(/-/g, " "), mode: "insensitive" } },
    select: { name: true, city: true },
  });
  if (!college) return { title: "College Not Found · HackRadar" };

  return {
    title:       `${college.name} Hackathons · HackRadar`,
    description: `All hackathons, ideathons, and case competitions organised by ${college.name}.`,
  };
}

export default async function CollegeProfilePage(
  { params }: { params: { slug: string } }
) {
  // Match slug back to shortName
  const slugDecoded = params.slug.replace(/-/g, " ");
  const college = await prisma.college.findFirst({
    where: { shortName: { equals: slugDecoded, mode: "insensitive" } },
    include: {
      _count: { select: { hackathons: true } },
      hackathons: {
        select: {
          id:true, slug:true, title:true, genre:true, status:true,
          eventStartDate:true, registrationClose:true, registrationFee:true,
          prizePot:true, registrationUrl:true, isVerified:true,
        },
        orderBy: [{ status:"asc" }, { eventStartDate:"asc" }],
      },
    },
  });

  if (!college) notFound();

  return <CollegeProfileClient college={college as any} />;
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(site)/search/page.tsx
// Route: /search?q=... — full-text search results
// ════════════════════════════════════════════════════════════════

import type { Metadata }  from "next";
import { SearchPageClient } from "@/components/pages/SearchPageClient";

export function generateMetadata(
  { searchParams }: { searchParams: { q?: string } }
): Metadata {
  const q = searchParams.q ?? "";
  return {
    title:       q ? `"${q}" · Search · HackRadar` : "Search · HackRadar",
    description: q ? `Search results for "${q}" — hackathons across Mumbai & Pune.` : "Search all hackathons, ideathons, and competitions on HackRadar.",
    robots:      { index: false },
  };
}

export default function SearchPage() {
  return <SearchPageClient />;
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(admin)/admin/dashboard/page.tsx
// Route: /admin/dashboard — KPI overview
// ════════════════════════════════════════════════════════════════

import type { Metadata }  from "next";
import dynamic            from "next/dynamic";

export const metadata: Metadata = { title: "Dashboard · HackRadar Admin" };
export const dynamic2 = "force-dynamic";

const AdminDashboard = dynamic(
  () => import("@/components/admin/AdminDashboard").then(m => m.default),
  { ssr: false }
);

export default function AdminDashboardPage() {
  return <AdminDashboard />;
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(admin)/admin/scraper/page.tsx
// Route: /admin/scraper — pipeline control panel
// ════════════════════════════════════════════════════════════════

import type { Metadata }        from "next";
import { prisma }               from "@/lib/prisma";
import { meilisearchHealthy }   from "@/lib/meilisearch";
import { ScraperPanel }         from "@/components/admin/ScraperPanel";

export const metadata: Metadata = { title: "Scraper · HackRadar Admin" };
export const dynamic3 = "force-dynamic";

export default async function AdminScraperPage() {
  const [recentRuns, sourceCounts, meiliOk] = await Promise.all([
    prisma.scraperRun.findMany({ orderBy: { startedAt: "desc" }, take: 10 }),
    prisma.hackathon.groupBy({ by: ["dataSource"], _count: { _all: true }, orderBy: { _count: { id: "desc" } } }),
    meilisearchHealthy(),
  ]);

  return (
    <ScraperPanel
      initialRuns={recentRuns as any}
      sourceCounts={sourceCounts}
      meilisearchHealthy={meiliOk}
    />
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(admin)/admin/moderation/page.tsx
// Route: /admin/moderation — unverified entries queue
// ════════════════════════════════════════════════════════════════

import type { Metadata }        from "next";
import { prisma }               from "@/lib/prisma";
import dynamic                  from "next/dynamic";

export const metadata: Metadata = { title: "Moderation · HackRadar Admin" };
export const dynamic4 = "force-dynamic";

const ModerationQueue = dynamic(
  () => import("@/components/admin/ModerationQueue").then(m => m.ModerationQueue),
  { ssr: false }
);

export default async function AdminModerationPage() {
  const pending = await prisma.hackathon.findMany({
    where:   { isVerified: false, status: { notIn: ["CANCELLED"] } },
    select:  { id:true, slug:true, title:true, organizer:true, city:true, genre:true, status:true, dataSource:true, registrationUrl:true, shortDescription:true, registrationClose:true, createdAt:true },
    orderBy: { createdAt: "desc" },
    take:    100,
  });

  return <ModerationQueue initialPending={pending as any} />;
}


// ════════════════════════════════════════════════════════════════
// FILE: app/(admin)/admin/hackathons/page.tsx
// Route: /admin/hackathons — full CRUD table
// ════════════════════════════════════════════════════════════════

import type { Metadata }    from "next";
import { prisma }           from "@/lib/prisma";
import dynamic              from "next/dynamic";

export const metadata: Metadata = { title: "Hackathons · HackRadar Admin" };
export const dynamic5 = "force-dynamic";

const HackathonTable = dynamic(
  () => import("@/components/admin/HackathonTable").then(m => m.HackathonTable),
  { ssr: false }
);

export default async function AdminHackathonsPage() {
  const hackathons = await prisma.hackathon.findMany({
    select: {
      id:true, slug:true, title:true, genre:true, city:true,
      status:true, registrationFee:true, prizePot:true,
      isVerified:true, isFeatured:true, dataSource:true,
      createdAt:true, lastSyncedAt:true,
    },
    orderBy: { createdAt: "desc" },
    take:    100,
  });

  return <HackathonTable initialData={hackathons as any} />;
}
