// ═══════════════════════════════════════════════════════════════
// scraper-service/package.json
// Separate Node.js process deployed to Railway.
// No Next.js — pure Node + TypeScript.
// ═══════════════════════════════════════════════════════════════

{
  "name": "hackradar-scraper",
  "version": "0.1.0",
  "private": true,
  "description": "HackRadar scraper microservice — runs every 6h on Railway",
  "main": "dist/index.js",
  "scripts": {
    "dev":    "ts-node-dev --respawn --transpile-only src/scheduler/cron.ts",
    "build":  "tsc",
    "start":  "node dist/scheduler/cron.js",
    "trigger":"ts-node --transpile-only src/scheduler/cron.ts",
    "health": "curl -s http://localhost:4000/health | jq"
  },
  "dependencies": {
    "@axiomhq/js":    "^1.0.0",
    "@prisma/client": "^5.14.0",
    "@upstash/redis": "^1.31.3",
    "meilisearch":    "^0.41.0",
    "node-cron":      "^3.0.3",
    "openai":         "^4.50.0",
    "zod":            "^3.23.8",
    "express":        "^4.19.2"
  },
  "devDependencies": {
    "@types/express":   "^4.17.21",
    "@types/node":      "^20.14.0",
    "@types/node-cron": "^3.0.11",
    "prisma":           "^5.14.0",
    "ts-node":          "^10.9.2",
    "ts-node-dev":      "^2.0.0",
    "typescript":       "^5.4.5"
  }
}


// ═══════════════════════════════════════════════════════════════
// scraper-service/tsconfig.json
// ═══════════════════════════════════════════════════════════════

{
  "compilerOptions": {
    "target":           "ES2022",
    "module":           "commonjs",
    "lib":              ["ES2022"],
    "outDir":           "./dist",
    "rootDir":          "./src",
    "strict":           true,
    "esModuleInterop":  true,
    "skipLibCheck":     true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule":true,
    "declaration":      true,
    "declarationMap":   true,
    "sourceMap":        true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}


// ═══════════════════════════════════════════════════════════════
// scraper-service/src/api/index.ts
// Lightweight Express API — exposes /trigger and /health endpoints.
// Railway calls /trigger via Vercel's POST /api/scraper/trigger.
// ═══════════════════════════════════════════════════════════════

import express from "express";
import { runFullPipeline } from "../scheduler/cron";

const app  = express();
const PORT = parseInt(process.env.PORT ?? "4000", 10);

app.use(express.json());

// Health check — Railway uses this to determine if the service is up
app.get("/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString(), uptime: process.uptime() });
});

// Manual trigger — called by Vercel admin dashboard or CI
app.post("/trigger", async (req, res) => {
  const secret = req.headers["x-internal-secret"];
  if (secret !== process.env.SCRAPER_INTERNAL_SECRET) {
    return res.status(403).json({ error: "Forbidden" });
  }

  // Respond immediately — pipeline runs async
  res.json({ ok: true, message: "Pipeline triggered" });

  // Fire and forget
  runFullPipeline().catch(err =>
    console.error("[api/trigger] Pipeline error:", err)
  );
});

app.listen(PORT, () => {
  console.log(`[api] Scraper service listening on port ${PORT}`);
});

export default app;


// ═══════════════════════════════════════════════════════════════
// lib/meilisearch.ts  — Singleton Meilisearch client
// ═══════════════════════════════════════════════════════════════

import { MeiliSearch } from "meilisearch";

declare global {
  // eslint-disable-next-line no-var
  var _meili: MeiliSearch | undefined;
}

/**
 * Singleton Meilisearch client — reused across Next.js API route
 * invocations to avoid creating a new connection on every request.
 *
 * Note: in development, Next.js hot-reload recreates module instances,
 * so we pin to `globalThis` the same way we do with Prisma.
 */
export const meili: MeiliSearch =
  global._meili ??
  new MeiliSearch({
    host:   process.env.MEILISEARCH_HOST!,
    apiKey: process.env.MEILISEARCH_API_KEY!,
  });

if (process.env.NODE_ENV !== "production") {
  global._meili = meili;
}

/**
 * The hackathons search index — typed accessor.
 * Use this everywhere instead of `meili.index("hackathons")`.
 */
export const hackathonIndex = meili.index("hackathons");

/**
 * healthCheck
 * Returns true if Meilisearch is reachable — used in admin scraper panel.
 */
export async function meilisearchHealthy(): Promise<boolean> {
  try {
    const { status } = await meili.health();
    return status === "available";
  } catch {
    return false;
  }
}


// ═══════════════════════════════════════════════════════════════
// components/hackathon/RelatedEvents.tsx
// "More from this college / More [Genre]s" carousel panel.
// ═══════════════════════════════════════════════════════════════

"use client";

import Link                   from "next/link";
import { ChevronRight }       from "lucide-react";
import { useHackathons }      from "@/lib/hooks/use-hackathons";
import { StatusBadge }        from "@/components/ui/Badges";
import { PrizeBadge }         from "@/components/ui/Badges";
import { CountdownTimer }     from "@/components/ui/CountdownTimer";
import { GENRE_COLORS, formatShortDate, isRegistrationOpen } from "@/lib/utils";
import type { HackathonGenre } from "@/lib/hooks/use-hackathons";

interface RelatedEventsProps {
  currentSlug:  string;
  genre:        HackathonGenre;
  city?:        string;
  maxItems?:    number;
}

export function RelatedEvents({
  currentSlug,
  genre,
  city,
  maxItems = 4,
}: RelatedEventsProps) {
  const { data, isLoading } = useHackathons(
    {
      genres: [genre],
      ...(city ? { cities: [city as any] } : {}),
      sort:   "closing",
    },
    1,
    {
      select: d => ({
        ...d,
        data: d.data
          .filter(h => h.slug !== currentSlug && h.status !== "CLOSED" && h.status !== "CANCELLED")
          .slice(0, maxItems),
      }),
    }
  );

  const hacks = data?.data ?? [];

  if (isLoading) {
    return (
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ height:68, background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:8, opacity: 1 - i * 0.2 }}/>
        ))}
      </div>
    );
  }

  if (!hacks.length) return null;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {hacks.map(h => {
        const color = GENRE_COLORS[h.genre] ?? "#00D4FF";
        const open  = isRegistrationOpen(h.status as any);

        return (
          <Link
            key={h.id}
            href={`/hackathons/${h.slug}`}
            style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:8, textDecoration:"none", transition:"border-color 0.2s" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = `${color}44`}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "#1C1E2E"}
          >
            {/* Genre dot */}
            <div style={{ width:8, height:8, borderRadius:"50%", background:color, flexShrink:0 }}/>

            {/* Info */}
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:13, fontWeight:600, color:"#F0F4FF", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", fontFamily:"var(--font-display,'Space Grotesk',sans-serif)" }}>
                {h.title}
              </div>
              <div style={{ fontSize:11, color:"#6B7A99", marginTop:2 }}>
                {formatShortDate(h.eventStartDate)}
                {h.prizePot && <span> · <span style={{ color:"#F59E0B" }}>{h.prizePot}</span></span>}
              </div>
              {open && (
                <div style={{ marginTop:3 }}>
                  <CountdownTimer target={h.registrationClose} compact showIcon={false}/>
                </div>
              )}
            </div>

            {/* Status + arrow */}
            <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:4, flexShrink:0 }}>
              <StatusBadge status={h.status}/>
              <ChevronRight size={12} style={{ color:"#3D4466" }} aria-hidden="true"/>
            </div>
          </Link>
        );
      })}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/(site)/ideathons/page.tsx
// app/(site)/case-studies/page.tsx
// app/(site)/datathons/page.tsx
// app/(site)/design/page.tsx
// app/(site)/build/page.tsx
// app/(site)/coding/page.tsx
// app/(site)/open/page.tsx
//
// All genre-specific pages share one template — they render
// DiscoveryPageClient pre-filtered to their genre, with custom
// hero copy and accent colour.
// ═══════════════════════════════════════════════════════════════

import { Suspense }    from "react";
import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading } from "@/app/(site)/loading";

// ── Shared config per genre ────────────────────────────────────
const GENRE_PAGE_CONFIG = {
  IDEATHON: {
    slug:        "ideathons",
    label:       "Ideathon",
    accent:      "#7B2FBE",
    title:       "Ideathons in Mumbai & Pune · HackRadar",
    description: "Pitch your idea, win without writing a line of code. Browse all ideathons, idea competitions, and pitch fests across Mumbai & Pune.",
    heroCopy:    "Pitch your idea. Win without writing a line of code.",
  },
  CASE_STUDY: {
    slug:        "case-studies",
    label:       "Case Study Competition",
    accent:      "#F59E0B",
    title:       "Case Study Competitions in Mumbai & Pune · HackRadar",
    description: "Case competitions from top B-schools and corporates in Mumbai & Pune. Strategy, analysis, and presentation skills win here.",
    heroCopy:    "Real cases from real companies. Strategy. Numbers. Poise.",
  },
  DATATHON: {
    slug:        "datathons",
    label:       "Datathon",
    accent:      "#00E676",
    title:       "Datathons & ML Competitions in Mumbai & Pune · HackRadar",
    description: "Data science competitions, ML challenges, and datathons across Mumbai & Pune. Predict, classify, and win.",
    heroCopy:    "Crunch real datasets. Surface real insights. Win real prizes.",
  },
  DESIGN_SPRINT: {
    slug:        "design",
    label:       "Design Sprint",
    accent:      "#FF6B9D",
    title:       "Design Sprints & UI/UX Competitions · HackRadar",
    description: "UI/UX design competitions and design sprints across Mumbai & Pune. No coding required.",
    heroCopy:    "Solve user problems with design, not code.",
  },
  BUILD_SPRINT: {
    slug:        "build",
    label:       "Build Sprint",
    accent:      "#FF6B35",
    title:       "Build Sprints in Mumbai & Pune · HackRadar",
    description: "8-hour and 12-hour mini hackathons across Mumbai & Pune. Ship fast, demo faster.",
    heroCopy:    "8 hours. One problem. Ship it.",
  },
  CODING_CONTEST: {
    slug:        "coding",
    label:       "Coding Contest",
    accent:      "#4299E1",
    title:       "Coding Contests & Competitive Programming · HackRadar",
    description: "DSA competitions, competitive programming contests, and algorithm challenges across Mumbai & Pune.",
    heroCopy:    "DSA. System design. Speed. Accuracy.",
  },
  OPEN_INNOVATION: {
    slug:        "open",
    label:       "Open Innovation",
    accent:      "#38B2AC",
    title:       "Open Innovation Hackathons · HackRadar",
    description: "Cross-domain open innovation hackathons in Mumbai & Pune. Any problem, any stack, any idea.",
    heroCopy:    "Any domain. Any stack. Any idea. Build what matters.",
  },
} as const;

type GenreKey = keyof typeof GENRE_PAGE_CONFIG;

// ── Generic genre page factory ─────────────────────────────────
async function GenrePage({ genre }: { genre: GenreKey }) {
  const cfg = GENRE_PAGE_CONFIG[genre];
  const qc  = new QueryClient();

  await prefetchHackathons(qc, { genres: [genre], sort: "closing" }, 1);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading/>}>
        <DiscoveryPageClient
          initialFilters={{ genres: [genre], sort: "closing" }}
          genreLabel={cfg.label}
          accentColor={cfg.accent}
        />
      </Suspense>
    </HydrationBoundary>
  );
}

// ── Exports (one file per route in practice; shown here together) ─
export const revalidate = 1800;

export async function IdeathonsPage()     { return GenrePage({ genre:"IDEATHON"        }); }
export async function CaseStudiesPage()   { return GenrePage({ genre:"CASE_STUDY"      }); }
export async function DatathonsPage()     { return GenrePage({ genre:"DATATHON"        }); }
export async function DesignPage()        { return GenrePage({ genre:"DESIGN_SPRINT"   }); }
export async function BuildPage()         { return GenrePage({ genre:"BUILD_SPRINT"    }); }
export async function CodingPage()        { return GenrePage({ genre:"CODING_CONTEST"  }); }
export async function OpenPage()          { return GenrePage({ genre:"OPEN_INNOVATION" }); }

// Metadata factories (one per route in practice)
export function makeGenreMetadata(genre: GenreKey): Metadata {
  const cfg = GENRE_PAGE_CONFIG[genre];
  return {
    title:       cfg.title,
    description: cfg.description,
    openGraph: {
      title:       cfg.title,
      description: cfg.description,
    },
  };
}


// ═══════════════════════════════════════════════════════════════
// app/(admin)/admin/layout.tsx
// Admin layout — Clerk auth guard + admin role check.
// ═══════════════════════════════════════════════════════════════

import { auth }       from "@clerk/nextjs";
import { redirect }   from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title:  { default:"Admin", template:"%s · HackRadar Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { userId, sessionClaims } = auth();

  // Not signed in → redirect to sign-in with return URL
  if (!userId) {
    redirect("/sign-in?redirect_url=/admin/dashboard");
  }

  // Signed in but not admin → 403
  if (sessionClaims?.metadata?.role !== "admin") {
    redirect("/?error=unauthorized");
  }

  return (
    <div style={{ minHeight:"100vh", background:"#050508" }}>
      {children}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/(admin)/admin/dashboard/page.tsx
// ═══════════════════════════════════════════════════════════════

import type { Metadata } from "next";
import dynamic           from "next/dynamic";

export const metadata: Metadata = { title:"Dashboard" };
export const dynamic2 = "force-dynamic"; // always fresh

// Admin dashboard is 100% client-side (live scraper logs, etc.)
const AdminDashboardClient = dynamic(
  () => import("@/components/admin/AdminDashboard").then(m => m.AdminDashboard),
  { ssr: false }
);

export default function AdminDashboardPage() {
  return <AdminDashboardClient/>;
}


// ═══════════════════════════════════════════════════════════════
// app/(admin)/admin/hackathons/page.tsx
// ═══════════════════════════════════════════════════════════════

import type { Metadata as HM } from "next";
import { prisma }               from "@/lib/prisma";
import dynamic                  from "next/dynamic";

export const metadata2: HM = { title:"Manage Hackathons" };
export const dynamic3 = "force-dynamic";

const HackathonTableClient = dynamic(
  () => import("@/components/admin/HackathonTable").then(m => m.HackathonTable),
  { ssr: false }
);

export async function AdminHackathonsPage() {
  // Server-fetch first page for instant render
  const hackathons = await prisma.hackathon.findMany({
    select: {
      id:true, slug:true, title:true, genre:true, city:true,
      status:true, registrationFee:true, prizePot:true,
      isVerified:true, isFeatured:true, dataSource:true,
      createdAt:true, lastSyncedAt:true,
    },
    orderBy: { createdAt:"desc" },
    take:    50,
  });

  return <HackathonTableClient initialData={hackathons}/>;
}


// ═══════════════════════════════════════════════════════════════
// app/(admin)/admin/scraper/page.tsx
// ═══════════════════════════════════════════════════════════════

import type { Metadata as SM } from "next";
import { prisma }               from "@/lib/prisma";
import { meilisearchHealthy }   from "@/lib/meilisearch";
import dynamic                  from "next/dynamic";

export const metadata3: SM = { title:"Scraper Control" };
export const dynamic4 = "force-dynamic";

const ScraperPanelClient = dynamic(
  () => import("@/components/admin/ScraperPanel").then(m => m.ScraperPanel),
  { ssr: false }
);

export async function AdminScraperPage() {
  // Fetch latest scraper run + basic stats server-side
  const [recentRuns, counts, meiliOk] = await Promise.all([
    prisma.scraperRun.findMany({ orderBy:{ startedAt:"desc" }, take:10 }),
    prisma.hackathon.groupBy({
      by:      ["dataSource"],
      _count:  { _all:true },
      orderBy: { _count:{ id:"desc" } },
    }),
    meilisearchHealthy(),
  ]);

  return (
    <ScraperPanelClient
      initialRuns={recentRuns}
      sourceCounts={counts}
      meilisearchHealthy={meiliOk}
    />
  );
}


// ═══════════════════════════════════════════════════════════════
// app/(admin)/admin/moderation/page.tsx
// ═══════════════════════════════════════════════════════════════

import type { Metadata as MM }  from "next";
import { prisma }                from "@/lib/prisma";
import dynamic                   from "next/dynamic";

export const metadata4: MM = { title:"Moderation Queue" };
export const dynamic5 = "force-dynamic";

const ModerationQueueClient = dynamic(
  () => import("@/components/admin/ModerationQueue").then(m => m.ModerationQueue),
  { ssr: false }
);

export async function AdminModerationPage() {
  // Pre-fetch unverified entries that need review
  const pending = await prisma.hackathon.findMany({
    where: {
      isVerified: false,
      status:     { notIn:["CANCELLED"] },
    },
    select: {
      id:true, slug:true, title:true, organizer:true, city:true,
      genre:true, status:true, dataSource:true, registrationUrl:true,
      shortDescription:true, registrationClose:true, createdAt:true,
    },
    orderBy: { createdAt:"desc" },
    take:    100,
  });

  return (
    <ModerationQueueClient initialPending={pending}/>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/(site)/hackathons/[slug]/not-found.tsx
// Shown when a hackathon slug doesn't exist in the DB.
// ═══════════════════════════════════════════════════════════════

import Link from "next/link";

export default function HackathonNotFound() {
  return (
    <div style={{
      minHeight:      "calc(100vh - 120px)",
      display:        "flex",
      flexDirection:  "column",
      alignItems:     "center",
      justifyContent: "center",
      padding:        24,
      textAlign:      "center",
      position:       "relative",
      zIndex:         1,
    }}>
      <div style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"#00D4FF", letterSpacing:"0.2em", textTransform:"uppercase", marginBottom:16 }}>
        404
      </div>
      <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:40, fontWeight:800, color:"#F0F4FF", margin:"0 0 12px" }}>
        Hackathon Not Found
      </h1>
      <p style={{ fontSize:16, color:"#6B7A99", maxWidth:420, marginBottom:32, lineHeight:1.6 }}>
        This event may have ended, been removed, or the URL has changed. Check the latest events below.
      </p>
      <div style={{ display:"flex", gap:12 }}>
        <Link href="/hackathons"
          style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"11px 22px", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.4)", borderRadius:6, color:"#00D4FF", textDecoration:"none", fontWeight:700, fontFamily:"var(--font-display)", fontSize:14 }}>
          Browse All Events →
        </Link>
        <Link href="/calendar"
          style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"11px 22px", background:"transparent", border:"1px solid #1C1E2E", borderRadius:6, color:"#6B7A99", textDecoration:"none", fontWeight:600, fontSize:14 }}>
          View Calendar
        </Link>
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/(site)/search/page.tsx
// Full-text search results page (Meilisearch)
// ═══════════════════════════════════════════════════════════════

"use client";

import { useSearchParams }       from "next/navigation";
import { useSearchHackathons }   from "@/lib/hooks/use-hackathons";
import { HackathonCard }         from "@/components/hackathon/HackathonCard";
import { useRouter }             from "next/navigation";
import { Search }                from "lucide-react";

export function SearchPageClient() {
  const router = useRouter();
  const sp     = useSearchParams();
  const q      = sp.get("q") ?? "";

  const { data: results = [], isLoading } = useSearchHackathons(q);

  return (
    <div style={{ maxWidth:1200, margin:"0 auto", padding:"40px 24px 80px", position:"relative", zIndex:1 }}>
      <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:28, fontWeight:800, color:"#F0F4FF", margin:"0 0 8px" }}>
        Search Results
      </h1>
      <p style={{ fontSize:14, color:"#6B7A99", marginBottom:32 }}>
        {isLoading
          ? "Searching…"
          : q
          ? `${results.length} result${results.length !== 1 ? "s" : ""} for "${q}"`
          : "Enter a search term above"}
      </p>

      {results.length > 0 ? (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:20 }}>
          {results.map(h => (
            <HackathonCard key={h.id} hack={h as any} onClick={() => router.push(`/hackathons/${h.slug}`)}/>
          ))}
        </div>
      ) : !isLoading && q ? (
        <div style={{ textAlign:"center", padding:"60px 24px", color:"#6B7A99" }}>
          <Search size={36} style={{ marginBottom:12, opacity:0.4 }} aria-hidden="true"/>
          <p style={{ fontSize:16 }}>No results found for "{q}"</p>
          <p style={{ fontSize:13, color:"#3D4466", marginTop:8 }}>Try a different spelling, college name, or genre.</p>
        </div>
      ) : null}
    </div>
  );
}
