import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import { Loading }             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Coding Contests & Competitive Programming · HackRadar",
  description: "DSA competitions, competitive programming contests, and algorithm challenges across Mumbai & Pune.",
  alternates:  { canonical: "https://hackradar.in/coding" },
};
export const revalidate = 1800;

export default async function CodingPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["CODING_CONTEST"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["CODING_CONTEST"], sort: "closing" }}
          genreLabel="Coding Contest"
          accentColor="#4299E1"
        />
      </Suspense>
    </HydrationBoundary>
  );
}
