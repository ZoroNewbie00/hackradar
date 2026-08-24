// Route: /admin/scraper — pipeline control panel

import type { Metadata }        from "next";
import { prisma }               from "@/lib/prisma";
import { meilisearchHealthy }   from "@/lib/meilisearch";
import { ScraperPanel }         from "@/components/admin/ScraperPanel";

export const metadata: Metadata = { title: "Scraper · HackRadar Admin" };
export const dynamic = "force-dynamic";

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
