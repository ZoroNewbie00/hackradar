// GET — admin dashboard KPIs (Clerk admin only)

import { NextRequest as NR3, NextResponse as NRE3 } from "next/server";
import { auth as auth3 }  from "@clerk/nextjs/server";
import { prisma as db3 }  from "@/lib/prisma";

export async function GET(_req: NR3): Promise<NRE3> {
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
