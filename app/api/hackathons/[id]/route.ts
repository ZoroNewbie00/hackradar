// GET  — single hackathon by ID or slug
// PATCH— admin-only update
// DELETE — admin-only delete

import { NextRequest, NextResponse }  from "next/server";
import { auth }                        from "@clerk/nextjs/server";
import { Redis }                       from "@upstash/redis";
import { prisma }                      from "@/lib/prisma";
import { Prisma, HackathonGenre, HackathonStatus } from "@prisma/client";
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
    // nativeEnum, not string: a bad value used to pass validation here and
    // then 500 from Postgres instead of returning a 400.
    genre:            z.nativeEnum(HackathonGenre).optional(),
    status:           z.nativeEnum(HackathonStatus).optional(),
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

  // Zod emits explicitly-undefined keys for absent optional fields. Prisma's
  // update input rejects those under exactOptionalPropertyTypes, and sending
  // them would be a no-op anyway, so drop them.
  const data = Object.fromEntries(
    Object.entries(parsed.data).filter(([, v]) => v !== undefined)
  ) as Prisma.HackathonUpdateInput;

  const updated = await prisma.hackathon.update({
    where:  { id: params.id },
    data,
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
