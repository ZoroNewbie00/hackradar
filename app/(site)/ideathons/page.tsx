import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Ideathons in Mumbai & Pune · HackRadar",
  description: "Pitch your idea and win without writing a line of code. All ideathons and idea pitch competitions across Mumbai & Pune.",
  alternates:  { canonical: "https://hackradar.in/ideathons" },
};
export const revalidate = 1800;

export default async function IdeathonsPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["IDEATHON"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["IDEATHON"], sort: "closing" }}
          genreLabel="Ideathon"
          accentColor="#7B2FBE"
        />
      </Suspense>
    </HydrationBoundary>
  );
}
