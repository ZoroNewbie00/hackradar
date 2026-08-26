/**
 * /api/scraper/trigger/route.ts
 * POST — triggers a full scraper pipeline run.
 * Protected by: Clerk admin role AND X-Internal-Secret header.
 *
 * Also used by:
 *   - Vercel Cron Jobs (every 30 min) to recompute statuses
 *   - Admin dashboard "Trigger Full Sync" button
 */

import { NextRequest, NextResponse } from "next/server";
import { auth }                       from "@clerk/nextjs/server";
import { prisma }                     from "@/lib/prisma";
import { Redis }                      from "@upstash/redis";

const redis = Redis.fromEnv();

// ─── Status recompute ─────────────────────────────────────────────────────────
/**
 * The scraper runs every 6 hours and writes fresh data.
 * But statuses (REGISTRATION_OPEN → REGISTRATION_CLOSING_SOON → CLOSED)
 * change on their own as time passes, without any new scrape.
 *
 * This job runs every 30 minutes via Vercel Cron and recomputes statuses
 * in-DB for all non-closed hackathons. Keeps the listing accurate without
 * waiting 6 hours for the next scrape.
 */

function computeStatus(
  regClose:  Date,
  evStart:   Date,
  evEnd:     Date,
): string {
  const now = Date.now();
  if (now > evEnd.getTime())    return "CLOSED";
  if (now >= evStart.getTime()) return "ONGOING";
  if (now > regClose.getTime()) return "RESULTS_PENDING";
  const daysLeft = (regClose.getTime() - now) / 86_400_000;
  if (daysLeft <= 3)            return "REGISTRATION_CLOSING_SOON";
  return "REGISTRATION_OPEN";
}

async function recomputeStatuses(): Promise<number> {
  const active = await prisma.hackathon.findMany({
    where: {
      status: { notIn: ["CLOSED","CANCELLED"] },
    },
    select: {
      id: true, status: true,
      registrationClose: true, eventStartDate: true, eventEndDate: true,
    },
  });

  let updated = 0;
  for (const h of active) {
    const newStatus = computeStatus(h.registrationClose, h.eventStartDate, h.eventEndDate);
    if (newStatus !== h.status) {
      await prisma.hackathon.update({
        where: { id: h.id },
        data:  { status: newStatus as any },
      });
      updated++;
    }
  }

  if (updated > 0) {
    // Flush Redis list cache so API immediately reflects new statuses
    const keys = await redis.keys("hackathons:*");
    if (keys.length) await redis.del(...keys);
    console.log(`[status-recompute] Updated ${updated} statuses, flushed Redis cache`);
  }

  return updated;
}

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Allow Vercel Cron (sends Authorization: Bearer <CRON_SECRET>)
  const authHeader = req.headers.get("authorization");
  const isVercelCron = authHeader === `Bearer ${process.env.CRON_SECRET}`;

  if (!isVercelCron) {
    // Require Clerk admin for manual triggers
    const { userId, sessionClaims } = auth();
    if (!userId || sessionClaims?.metadata?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Additional secret header for scraper-trigger route
    const secret = req.headers.get("x-internal-secret");
    if (secret !== process.env.SCRAPER_INTERNAL_SECRET) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const body: { action?: string } = await req.json().catch(() => ({}));

  // Two actions: status-recompute (quick) or full-scrape (slow, delegated)
  if (body.action === "recompute-statuses") {
    const updated = await recomputeStatuses();
    return NextResponse.json({ ok: true, updated, action: "recompute-statuses" });
  }

  // Delegate full pipeline to the scraper microservice (Railway)
  const scraperUrl = process.env.SCRAPER_SERVICE_URL;
  if (!scraperUrl) {
    return NextResponse.json({ error: "Scraper service not configured" }, { status: 503 });
  }

  const res = await fetch(`${scraperUrl}/trigger`, {
    method: "POST",
    headers: {
      "Content-Type":     "application/json",
      "X-Internal-Secret": process.env.SCRAPER_INTERNAL_SECRET!,
    },
    signal: AbortSignal.timeout(5_000), // fire-and-forget with short timeout
  }).catch(() => null);

  if (!res?.ok) {
    return NextResponse.json(
      { error: "Scraper service unreachable. Pipeline queued for next cron run." },
      { status: 202 }
    );
  }

  return NextResponse.json({ ok: true, action: "full-scrape", queued: true });
}

// Vercel Cron Jobs invoke via GET.
export const GET = POST;
