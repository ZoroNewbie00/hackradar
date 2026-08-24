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
