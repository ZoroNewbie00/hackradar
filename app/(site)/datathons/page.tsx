import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Datathons & ML Competitions in Mumbai & Pune · HackRadar",
  description: "Data science competitions, ML challenges, and datathons across Mumbai & Pune. Predict, classify, and win.",
  alternates:  { canonical: "https://hackradar.in/datathons" },
};
export const revalidate = 1800;

export default async function DatathonsPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["DATATHON"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["DATATHON"], sort: "closing" }}
          genreLabel="Datathon"
          accentColor="#00E676"
        />
      </Suspense>
    </HydrationBoundary>
  );
}
