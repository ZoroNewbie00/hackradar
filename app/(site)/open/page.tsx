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
