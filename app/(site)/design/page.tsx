import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Design Sprints & UI/UX Competitions · HackRadar",
  description: "UI/UX design sprints and product design competitions across Mumbai & Pune. No coding required.",
  alternates:  { canonical: "https://hackradar.in/design" },
};
export const revalidate = 1800;

export default async function DesignPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["DESIGN_SPRINT"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["DESIGN_SPRINT"], sort: "closing" }}
          genreLabel="Design Sprint"
          accentColor="#FF6B9D"
        />
      </Suspense>
    </HydrationBoundary>
  );
}
