import { Suspense }           from "react";
import type { Metadata }      from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DiscoveryPageClient } from "@/components/pages/DiscoveryPageClient";
import Loading             from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "CTFs & Security Competitions in Mumbai & Pune · HackRadar",
  description: "Capture the Flag contests and cybersecurity competitions across Mumbai & Pune, plus open online CTFs. Exploit, reverse, and capture.",
  alternates:  { canonical: "https://hackradar.zoronewbie.xyz/ctf" },
};
export const revalidate = 1800;

export default async function CTFPage() {
  const qc = new QueryClient();
  await prefetchHackathons(qc, { genres: ["CTF"], sort: "closing" }, 1);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DiscoveryPageClient
          initialFilters={{ genres: ["CTF"], sort: "closing" }}
          genreLabel="CTF"
          accentColor="#EF4444"
        />
      </Suspense>
    </HydrationBoundary>
  );
}
