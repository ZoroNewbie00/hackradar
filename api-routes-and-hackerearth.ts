// ═══════════════════════════════════════════════════════════════
// app/api/hackathons/[id]/route.ts
// GET  — single hackathon by ID or slug
// PATCH— admin-only update
// DELETE — admin-only delete
// ═══════════════════════════════════════════════════════════════

import { NextRequest, NextResponse }  from "next/server";
import { auth }                        from "@clerk/nextjs";
import { Redis }                       from "@upstash/redis";
import { prisma }                      from "@/lib/prisma";
import { z }                           from "zod";

const redis = Redis.fromEnv();
const CACHE_TTL = 600; // 10 min for detail pages

const DETAIL_SELECT = {
  id: true, slug: true, title: true, shortDescription: true, fullDescription: true,
  genre: true, subGenre: true, organizer: true, organizerLogo: true,
  locationType: true, venueName: true, venueAddress: true, city: true,
  latitude: true, longitude: true,
  registrationOpen: true, registrationClose: true,
  eventStartDate: true, eventEndDate: true,
  minTeamSize: true, maxTeamSize: true, soloAllowed: true,
  registrationFee: true, prizePot: true, prizeBreakdown: true,
  registrationUrl: true, websiteUrl: true, instagramUrl: true,
  tags: true, coverImage: true, thumbnailImage: true,
  status: true, isFeatured: true, isVerified: true,
  rounds: {
    select: { roundNumber:true, name:true, description:true, startDate:true, endDate:true, isOnline:true, submissionType:true },
    orderBy: { roundNumber: "asc" as const },
  },
  college: {
    select: { name:true, shortName:true, instagramHandle:true, website:true, logoUrl:true, city:true },
  },
} as const;

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  const { id } = params;
  const cacheKey = `hackathon:${id}`;

  // Check Redis (by slug or id)
  const cached = await redis.get<string>(cacheKey);
  if (cached) {
    return NextResponse.json({ data: JSON.parse(cached) }, {
      headers: { "X-Cache": "HIT", "Cache-Control": `public, s-maxage=${CACHE_TTL}` },
    });
  }

  // Try slug first (user-facing URLs use slugs), then id (API internal)
  const hack = await prisma.hackathon.findFirst({
    where: { OR: [{ slug: id }, { id }] },
    select: DETAIL_SELECT,
  });

  if (!hack) {
    return NextResponse.json({ error: "Hackathon not found" }, { status: 404 });
  }

  await redis.set(cacheKey, JSON.stringify(hack), { ex: CACHE_TTL });

  return NextResponse.json({ data: hack }, {
    headers: {
      "X-Cache":      "MISS",
      "Cache-Control": `public, s-maxage=${CACHE_TTL}, stale-while-revalidate=120`,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  const { userId, sessionClaims } = auth();
  if (!userId || sessionClaims?.metadata?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const PatchSchema = z.object({
    title:            z.string().min(3).optional(),
    shortDescription: z.string().optional(),
    fullDescription:  z.string().optional(),
    genre:            z.string().optional(),
    status:           z.string().optional(),
    isFeatured:       z.boolean().optional(),
    isVerified:       z.boolean().optional(),
    registrationFee:  z.number().int().min(0).optional(),
    prizePot:         z.string().optional(),
    registrationUrl:  z.string().url().optional(),
    tags:             z.array(z.string()).optional(),
  });

  const body: unknown = await req.json();
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const updated = await prisma.hackathon.update({
    where:  { id: params.id },
    data:   parsed.data,
    select: DETAIL_SELECT,
  });

  // Invalidate cache
  await Promise.all([
    redis.del(`hackathon:${params.id}`),
    redis.del(`hackathon:${updated.slug}`),
    redis.del("hackathons:featured"),
    ...((await redis.keys("hackathons:*")).length ? [redis.del(...await redis.keys("hackathons:*"))] : []),
  ]);

  return NextResponse.json({ data: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  const { userId, sessionClaims } = auth();
  if (!userId || sessionClaims?.metadata?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const hack = await prisma.hackathon.findUnique({
    where: { id: params.id },
    select: { slug: true },
  });
  if (!hack) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.hackathon.delete({ where: { id: params.id } });

  // Flush relevant cache
  await redis.del(`hackathon:${params.id}`, `hackathon:${hack.slug}`, "hackathons:featured");
  const listKeys = await redis.keys("hackathons:*");
  if (listKeys.length) await redis.del(...listKeys);

  return NextResponse.json({ ok: true }, { status: 200 });
}


// ═══════════════════════════════════════════════════════════════
// app/api/hackathons/featured/route.ts
// GET — featured hackathons for the landing carousel
// ═══════════════════════════════════════════════════════════════

import { NextResponse as NRES } from "next/server";
import { Redis as R2 }           from "@upstash/redis";
import { prisma as db2 }         from "@/lib/prisma";

const r2    = R2.fromEnv();
const FTKEY = "hackathons:featured";

export async function GET2(): Promise<NRES> {
  const cached = await r2.get<string>(FTKEY);
  if (cached) return NRES.json({ data: JSON.parse(cached) });

  const items = await db2.hackathon.findMany({
    where: {
      isFeatured: true,
      status:     { notIn: ["CLOSED","CANCELLED"] },
    },
    select: {
      id:true, slug:true, title:true, shortDescription:true,
      genre:true, subGenre:true, organizer:true,
      locationType:true, venueName:true, city:true,
      registrationOpen:true, registrationClose:true,
      eventStartDate:true, eventEndDate:true,
      minTeamSize:true, maxTeamSize:true, soloAllowed:true,
      registrationFee:true, prizePot:true, prizeBreakdown:true,
      registrationUrl:true, tags:true, coverImage:true, thumbnailImage:true,
      status:true, isVerified:true,
      rounds: {
        select:  { roundNumber:true, name:true, startDate:true, endDate:true, isOnline:true, submissionType:true },
        orderBy: { roundNumber:"asc" as const },
        take:    3,
      },
    },
    orderBy: { registrationClose: "asc" },
    take:    5,
  });

  await r2.set(FTKEY, JSON.stringify(items), { ex: 1800 });
  return NRES.json({ data: items }, {
    headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=300" },
  });
}


// ═══════════════════════════════════════════════════════════════
// app/api/admin/stats/route.ts
// GET — admin dashboard KPIs (Clerk admin only)
// ═══════════════════════════════════════════════════════════════

import { NextRequest as NR3, NextResponse as NRE3 } from "next/server";
import { auth as auth3 }  from "@clerk/nextjs";
import { prisma as db3 }  from "@/lib/prisma";

export async function GET3(_req: NR3): Promise<NRE3> {
  const { userId, sessionClaims } = auth3();
  if (!userId || sessionClaims?.metadata?.role !== "admin") {
    return NRE3.json({ error: "Unauthorized" }, { status: 403 });
  }

  const now       = new Date();
  const weekAhead = new Date(now.getTime() + 7 * 86_400_000);

  const [
    total,
    registrationOpen,
    pending,
    thisWeek,
    totalColleges,
    byGenre,
    byCity,
    bySource,
    recentRuns,
  ] = await Promise.all([
    db3.hackathon.count(),
    db3.hackathon.count({ where: { status: { in: ["REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON"] } } }),
    db3.hackathon.count({ where: { isVerified: false, status: { notIn: ["CANCELLED"] } } }),
    db3.hackathon.count({ where: { eventStartDate: { gte: now, lte: weekAhead } } }),
    db3.college.count(),
    db3.hackathon.groupBy({ by: ["genre"],      _count: { _all: true }, orderBy: { _count: { id: "desc" } } }),
    db3.hackathon.groupBy({ by: ["city"],       _count: { _all: true }, orderBy: { _count: { id: "desc" } } }),
    db3.hackathon.groupBy({ by: ["dataSource"], _count: { _all: true }, orderBy: { _count: { id: "desc" } } }),
    db3.scraperRun.findMany({ orderBy: { startedAt: "desc" }, take: 5 }),
  ]);

  // Average prize (numeric)
  const prizeAgg = await db3.hackathon.aggregate({
    where: { prizeAmount: { gt: 0 } },
    _avg:  { prizeAmount: true },
    _sum:  { prizeAmount: true },
  });

  return NRE3.json({
    overview: { total, registrationOpen, pending, thisWeek, totalColleges },
    prizes:   { avg: Math.round(prizeAgg._avg.prizeAmount ?? 0), total: prizeAgg._sum.prizeAmount ?? 0 },
    byGenre:  byGenre.map(r  => ({ genre:  r.genre,      count: r._count._all })),
    byCity:   byCity.map(r   => ({ city:   r.city,       count: r._count._all })),
    bySource: bySource.map(r => ({ source: r.dataSource, count: r._count._all })),
    scraper:  recentRuns,
  });
}


// ═══════════════════════════════════════════════════════════════
// scraper-service/src/adapters/hackerearth.adapter.ts
// Fetches challenges from HackerEarth's public challenges API
// ═══════════════════════════════════════════════════════════════

import { z }             from "zod";
import type { RawHackathonInput } from "../pipeline/normalizer";

const HE_API = "https://www.hackerearth.com/api/hackerearth/v2/upcoming-challenges/";

const HEChallengeSchema = z.object({
  id:           z.number(),
  title:        z.string(),
  url:          z.string().url(),
  type:         z.string().optional(),
  description:  z.string().optional().nullable(),
  start_tz:     z.string().optional(),
  end_tz:       z.string().optional(),
  prize_amount: z.number().optional().nullable(),
  company:      z.object({ name: z.string() }).optional().nullable(),
  college:      z.string().optional().nullable(),
  location:     z.string().optional().nullable(),
  register_url: z.string().url().optional(),
  thumbnail:    z.string().url().optional().nullable(),
});

type HEChallenge = z.infer<typeof HEChallengeSchema>;

const MH_KEYWORDS = ["mumbai","pune","maharashtra","navi mumbai","thane","pcmc","delhi","gurugram","gurgaon","noida","ncr"];

function isRelevant(c: HEChallenge): boolean {
  const h = [c.location, c.college, c.description, c.title]
    .filter(Boolean).join(" ").toLowerCase();
  return MH_KEYWORDS.some(kw => h.includes(kw));
}

function inferCity(c: HEChallenge): RawHackathonInput["city"] {
  const h = (c.location ?? "").toLowerCase();
  if (h.includes("navi mumbai"))  return "NAVI_MUMBAI";
  if (h.includes("pune") || h.includes("pcmc")) return "PUNE";
  if (h.includes("delhi") || h.includes("gurugram") || h.includes("gurgaon") || h.includes("noida")) return "DELHI";
  if (h.includes("mumbai"))       return "MUMBAI";
  return "OTHER";
}

function inferGenre(c: HEChallenge): RawHackathonInput["genre"] {
  const t = (c.title + " " + (c.type ?? "")).toLowerCase();
  if (t.includes("data") || t.includes("ml") || t.includes("machine learning")) return "DATATHON";
  if (t.includes("ideathon") || t.includes("idea"))  return "IDEATHON";
  if (t.includes("design"))                           return "DESIGN_SPRINT";
  if (t.includes("code") || t.includes("coding"))    return "CODING_CONTEST";
  return "HACKATHON";
}

export async function fetchHackerEarthChallenges(): Promise<RawHackathonInput[]> {
  console.log("[hackerearth] Starting fetch...");

  const res = await fetch(`${HE_API}?limit=100`, {
    headers: { "Client-Secret": process.env.HACKEREARTH_CLIENT_SECRET ?? "" },
    signal:  AbortSignal.timeout(12_000),
  });

  if (!res.ok) {
    console.error(`[hackerearth] HTTP ${res.status}`);
    return [];
  }

  const json: unknown = await res.json();
  const raw = (json as { challenges?: unknown[] }).challenges ?? [];

  const challenges: HEChallenge[] = [];
  for (const item of raw) {
    const p = HEChallengeSchema.safeParse(item);
    if (p.success) challenges.push(p.data);
  }

  const relevant = challenges.filter(isRelevant);
  console.log(`[hackerearth] ${challenges.length} total, ${relevant.length} relevant`);

  return relevant.map(c => ({
    externalId:       String(c.id),
    source:           "HACKEREARTH" as const,
    title:            c.title.trim(),
    shortDescription: c.description?.trim().slice(0, 200) ?? c.title,
    fullDescription:  c.description?.trim() ?? "",
    genre:            inferGenre(c),
    organizer:        c.company?.name ?? c.college ?? "HackerEarth Challenge",
    locationType:     c.location ? "OFFLINE" : "ONLINE",
    city:             inferCity(c),
    registrationOpen:  new Date(),
    registrationClose: c.end_tz ? new Date(c.end_tz) : undefined,
    eventStartDate:    c.start_tz ? new Date(c.start_tz) : undefined,
    eventEndDate:      c.end_tz   ? new Date(c.end_tz)   : undefined,
    minTeamSize:       1,
    maxTeamSize:       4,
    soloAllowed:       true,
    registrationFee:   0,
    prizePot:          c.prize_amount ? `₹${c.prize_amount.toLocaleString("en-IN")}` : undefined,
    registrationUrl:   c.register_url ?? c.url,
    thumbnailImage:    c.thumbnail ?? undefined,
    tags:              [],
    isFeatured:        false,
    rawText:           JSON.stringify(c),
  }));
}
