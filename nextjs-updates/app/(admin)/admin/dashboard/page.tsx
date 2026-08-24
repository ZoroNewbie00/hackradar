// Route: /admin/dashboard — KPI overview

import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { AdminDashboardOverview } from "@/components/admin/AdminDashboardOverview";

export const metadata: Metadata = { title: "Dashboard · HackRadar Admin" };
export const dynamic = "force-dynamic"; // must be named exactly this — Next's special page-config export

export default async function AdminDashboardPage() {
  const now = new Date();
  const weekAhead = new Date(now.getTime() + 7 * 86_400_000);

  const [total, registrationOpen, pending, thisWeek, totalColleges, byGenre, byCity, bySource, scraper, prizeAgg] =
    await Promise.all([
      prisma.hackathon.count(),
      prisma.hackathon.count({ where: { status: { in: ["REGISTRATION_OPEN", "REGISTRATION_CLOSING_SOON"] } } }),
      prisma.hackathon.count({ where: { isVerified: false, status: { notIn: ["CANCELLED"] } } }),
      prisma.hackathon.count({ where: { eventStartDate: { gte: now, lte: weekAhead } } }),
      prisma.college.count(),
      prisma.hackathon.groupBy({ by: ["genre"], _count: { _all: true }, orderBy: { _count: { id: "desc" } } }),
      prisma.hackathon.groupBy({ by: ["city"], _count: { _all: true }, orderBy: { _count: { id: "desc" } } }),
      prisma.hackathon.groupBy({ by: ["dataSource"], _count: { _all: true }, orderBy: { _count: { id: "desc" } } }),
      prisma.scraperRun.findMany({ orderBy: { startedAt: "desc" }, take: 5 }),
      prisma.hackathon.aggregate({ where: { prizeAmount: { gt: 0 } }, _avg: { prizeAmount: true }, _sum: { prizeAmount: true } }),
    ]);

  const stats = {
    overview: { total, registrationOpen, pending, thisWeek, totalColleges },
    prizes: { avg: Math.round(prizeAgg._avg.prizeAmount ?? 0), total: prizeAgg._sum.prizeAmount ?? 0 },
    byGenre: byGenre.map((r: { genre: string; _count: { _all: number } }) => ({ genre: r.genre, count: r._count._all })),
    byCity: byCity.map((r: { city: string; _count: { _all: number } }) => ({ city: r.city, count: r._count._all })),
    bySource: bySource.map((r: { dataSource: string; _count: { _all: number } }) => ({ source: r.dataSource, count: r._count._all })),
    scraper,
  };

  return <AdminDashboardOverview stats={stats as any} />;
}
