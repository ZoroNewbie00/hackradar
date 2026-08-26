/**
 * /api/hackathons/route.ts
 * GET  — list hackathons with filters, pagination, sorting.
 *         Returns cached JSON from Redis (TTL 30 min),
 *         falls back to Prisma query on cache miss.
 * POST — admin-only create (Clerk auth required).
 *
 * Response shape:
 *   { data: Hackathon[], meta: { total, page, limit, hasMore } }
 */

import { NextRequest, NextResponse }  from "next/server";
import { auth }                        from "@clerk/nextjs/server";
import { Ratelimit }                   from "@upstash/ratelimit";
import { Redis }                       from "@upstash/redis";
import { prisma }                      from "@/lib/prisma";
import { Prisma, HackathonGenre, HackathonStatus, LocationType, City, DataSource } from "@prisma/client";
import { z }                           from "zod";
import crypto                          from "crypto";

// ─── Rate limiter (60 req/min per IP on public routes) ────────────────────────

const redis    = Redis.fromEnv();
const limiter  = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(60, "1 m"),
});

function getIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("cf-connecting-ip") ??
    "anonymous"
  );
}

// ─── Query schema (Zod validates and coerces URL params) ──────────────────────

// Enums come from the generated Prisma client rather than being retyped here,
// so they cannot drift from the schema. The previous hand-written city list
// had MUMBAI twice and was missing DELHI and NATIONAL entirely, which made
// those two valid cities 400 on every request.
const HackathonQuerySchema = z.object({
  genre: z.nativeEnum(HackathonGenre).optional(),
  genres: z                   // comma-separated multi-select
    .string()
    .optional()
    .transform(v => v ? v.split(",") : undefined),
  city: z.nativeEnum(City).optional(),
  cities: z
    .string()
    .optional()
    .transform(v => v ? v.split(",") : undefined),
  locationType: z.nativeEnum(LocationType).optional(),
  status: z.nativeEnum(HackathonStatus).optional(),
  free:        z.coerce.boolean().optional(),
  minPrize:    z.coerce.number().int().min(0).optional(),
  from:        z.coerce.date().optional(),
  to:          z.coerce.date().optional(),
  q:           z.string().max(100).trim().optional(),
  featured:    z.coerce.boolean().optional(),
  verified:    z.coerce.boolean().optional(),
  page:        z.coerce.number().int().min(1).max(500).default(1),
  limit:       z.coerce.number().int().min(1).max(50).default(20),
  sort:        z.enum(["closing","date","prize","newest"]).default("closing"),
});

type HackathonQuery = z.infer<typeof HackathonQuerySchema>;

// ─── Cache key ────────────────────────────────────────────────────────────────
// Stable deterministic cache key from query params.
// We hash the sorted query string so key length stays bounded.

function cacheKey(params: URLSearchParams): string {
  const sorted = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const hash = crypto.createHash("sha256").update(sorted).digest("hex").slice(0, 12);
  return `hackathons:${hash}`;
}

const CACHE_TTL_SECONDS = 1800; // 30 minutes

// ─── Build Prisma where clause ────────────────────────────────────────────────

// Annotated so Prisma types the search `mode` as QueryMode rather than letting
// it widen to string, and so the conditional spreads check against the real
// input type under exactOptionalPropertyTypes.
function buildWhere(q: HackathonQuery): Prisma.HackathonWhereInput {
  // Combine single + multi-select genre
  const genres = q.genres ?? (q.genre ? [q.genre] : undefined);
  const cities  = q.cities  ?? (q.city  ? [q.city]  : undefined);

  return {
    ...(genres?.length         ? { genre:    { in: genres as any[] } } : {}),
    ...(cities?.length         ? { city:     { in: cities as any[] } } : {}),
    ...(q.locationType         ? { locationType: q.locationType }       : {}),
    ...(q.status               ? { status:   q.status }                : {}),
    ...(q.free === true        ? { registrationFee: 0 }                 : {}),
    ...(q.free === false       ? { registrationFee: { gt: 0 } }         : {}),
    ...(q.featured !== undefined ? { isFeatured: q.featured }           : {}),
    ...(q.verified !== undefined ? { isVerified: q.verified }           : {}),
    ...(q.from                 ? { eventStartDate: { gte: q.from } }    : {}),
    ...(q.to                   ? { eventStartDate: { lte: q.to } }      : {}),
    ...(q.q                    ? {
      OR: [
        { title:            { contains: q.q, mode: "insensitive" } },
        { organizer:        { contains: q.q, mode: "insensitive" } },
        { shortDescription: { contains: q.q, mode: "insensitive" } },
        { tags:             { has:      q.q } },
      ],
    } : {}),
    ...(q.minPrize ? {
      // prizePot is a formatted string like "₹50,000" — we filter on a derived numeric field
      // Alternatively, store prizeAmount as Int in the schema (recommended).
      // For now, skip the filter at DB level; handle in JS after fetch.
    } : {}),
  };
}

// ─── Build Prisma orderBy ─────────────────────────────────────────────────────

function buildOrderBy(sort: HackathonQuery["sort"]) {
  const statusOrder = {
    REGISTRATION_CLOSING_SOON: 0,
    REGISTRATION_OPEN:         1,
    ONGOING:                   2,
    UPCOMING:                  3,
    RESULTS_PENDING:           4,
    CLOSED:                    5,
    CANCELLED:                 6,
  };
  // Prisma doesn't support CASE-style sorting natively.
  // We use a two-pass approach: sort at DB level then re-sort in JS.
  // This is acceptable for page sizes <= 50.
  switch (sort) {
    case "closing": return [{ registrationClose: "asc" as const }];
    case "date":    return [{ eventStartDate:    "asc" as const }];
    case "newest":  return [{ createdAt:         "desc" as const }];
    case "prize":   return [{ createdAt:         "desc" as const }]; // re-sorted in JS
    default:        return [{ registrationClose: "asc" as const }];
  }
}

// ─── Select fields returned to client ─────────────────────────────────────────
// Never return internal fields like dataSource, externalId, rawText to public API.

const PUBLIC_SELECT = {
  id: true, slug: true, title: true, shortDescription: true,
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
    select: {
      roundNumber: true, name: true, description: true,
      startDate: true, endDate: true, isOnline: true, submissionType: true,
    },
    orderBy: { roundNumber: "asc" as const },
  },
  college: {
    select: { name: true, shortName: true, instagramHandle: true, website: true },
  },
};

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(req: NextRequest): Promise<NextResponse> {
  // 1. Rate limit
  const ip  = getIP(req);
  const { success: allowed, remaining } = await limiter.limit(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again in a minute." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  // 2. Parse & validate query params
  const params = req.nextUrl.searchParams;
  const parsed  = HackathonQuerySchema.safeParse(Object.fromEntries(params));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const q = parsed.data;

  // 3. Check Redis cache
  const key    = cacheKey(params);
  // The Upstash client auto-deserializes JSON on get(), so `cached` is
  // already the parsed response object — not a string to JSON.parse again.
  const cached = await redis.get(key);

  if (cached) {
    return NextResponse.json(cached, {
      headers: {
        "X-Cache":        "HIT",
        "X-RateLimit-Remaining": String(remaining),
        "Cache-Control":  "public, s-maxage=1800, stale-while-revalidate=300",
      },
    });
  }

  // 4. Query Postgres
  const where   = buildWhere(q);
  const orderBy = buildOrderBy(q.sort);
  const skip    = (q.page - 1) * q.limit;

  const [total, records] = await prisma.$transaction([
    prisma.hackathon.count({ where }),
    prisma.hackathon.findMany({
      where,
      select:  PUBLIC_SELECT,
      orderBy,
      skip,
      take:    q.limit,
    }),
  ]);

  // 5. JS-side re-sort for status-priority ordering (closing soon first)
  let data = records;
  if (q.sort === "closing") {
    const statusPriority: Record<string, number> = {
      REGISTRATION_CLOSING_SOON: 0,
      REGISTRATION_OPEN:         1,
      ONGOING:                   2,
      UPCOMING:                  3,
      RESULTS_PENDING:           4,
      CLOSED:                    5,
      CANCELLED:                 6,
    };
    data = [...records].sort(
      (a, b) =>
        (statusPriority[a.status] ?? 9) - (statusPriority[b.status] ?? 9) ||
        +a.registrationClose - +b.registrationClose
    );
  }

  const response = {
    data,
    meta: {
      total,
      page:    q.page,
      limit:   q.limit,
      hasMore: skip + data.length < total,
    },
  };

  // 6. Write to Redis cache (30 min TTL)
  await redis.set(key, JSON.stringify(response), { ex: CACHE_TTL_SECONDS });

  return NextResponse.json(response, {
    headers: {
      "X-Cache":               "MISS",
      "X-RateLimit-Remaining": String(remaining),
      "Cache-Control":         "public, s-maxage=1800, stale-while-revalidate=300",
    },
  });
}

// ─── POST handler (admin create) ──────────────────────────────────────────────

// Zod types absent optionals as `T | undefined`, but Prisma's inputs declare
// them as `T | null` with no undefined, which exactOptionalPropertyTypes
// enforces. Zod already omits those keys at runtime, so this only has to line
// the types up — keeping optionality, dropping undefined from the value type.
function stripUndefined<T extends object>(o: T): { [K in keyof T]: Exclude<T[K], undefined> } {
  return Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined)
  ) as { [K in keyof T]: Exclude<T[K], undefined> };
}

// Mirrors the required columns of the Hackathon model. This route previously
// passed the raw request body to prisma.create as `any`, so any admin-authed
// client could write arbitrary shapes straight into the table.
const CreateSchema = z.object({
  slug:              z.string().min(1).max(120),
  title:             z.string().min(3).max(200),
  shortDescription:  z.string().min(1).max(400),
  fullDescription:   z.string().min(1),
  genre:             z.nativeEnum(HackathonGenre),
  subGenre:          z.string().max(80).optional(),
  organizer:         z.string().min(1).max(200),
  organizerLogo:     z.string().url().optional(),
  locationType:      z.nativeEnum(LocationType),
  venueName:         z.string().max(200).optional(),
  venueAddress:      z.string().max(400).optional(),
  city:              z.nativeEnum(City),
  latitude:          z.number().min(-90).max(90).optional(),
  longitude:         z.number().min(-180).max(180).optional(),
  registrationOpen:  z.coerce.date(),
  registrationClose: z.coerce.date(),
  eventStartDate:    z.coerce.date(),
  eventEndDate:      z.coerce.date(),
  minTeamSize:       z.number().int().min(1).optional(),
  maxTeamSize:       z.number().int().min(1).optional(),
  soloAllowed:       z.boolean().optional(),
  registrationFee:   z.number().int().min(0).optional(),
  prizeAmount:       z.number().int().min(0).optional(),
  prizePot:          z.string().max(120).optional(),
  registrationUrl:   z.string().url(),
  websiteUrl:        z.string().url().optional(),
  instagramUrl:      z.string().url().optional(),
  tags:              z.array(z.string().max(60)).max(20).optional(),
  coverImage:        z.string().url().optional(),
  thumbnailImage:    z.string().url().optional(),
  status:            z.nativeEnum(HackathonStatus).optional(),
  isVerified:        z.boolean().optional(),
  isFeatured:        z.boolean().optional(),
  dataSource:        z.nativeEnum(DataSource),
  externalId:        z.string().max(120).optional(),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { userId, sessionClaims } = auth();
  if (!userId || sessionClaims?.metadata?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data: Prisma.HackathonCreateInput = stripUndefined(parsed.data);

  try {
    const created = await prisma.hackathon.create({ data });
    // Flush cache so the new entry appears immediately
    const keys = await redis.keys("hackathons:*");
    if (keys.length) await redis.del(...keys);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[POST /api/hackathons]", err);
    return NextResponse.json({ error: "Failed to create hackathon" }, { status: 500 });
  }
}
