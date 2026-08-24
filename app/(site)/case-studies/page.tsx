import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Case Study Competitions in Mumbai & Pune · HackRadar",
  description: "Case competitions from top B-schools and corporates in Mumbai & Pune. Strategy, analysis, and presentation skills win here.",
  alternates:  { canonical: "https://hackradar.in/case-studies" },
};
export const revalidate = 1800;

export default async function CaseStudiesPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["CASE_STUDY"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["CASE_STUDY"], sort: "closing" }}
          genreLabel="Case Study Competition"
          accentColor="#F59E0B"
        />
      </Suspense>
    </HydrationBoundary>
  );
}
