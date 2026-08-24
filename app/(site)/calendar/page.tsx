import { Suspense }        from "react";
import type { Metadata }   from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { CalendarPageClient } from "@/components/pages/CalendarPageClient";
import { Loading }            from "@/app/(site)/loading";

export const metadata: Metadata = {
  title:       "Event Calendar · HackRadar",
  description: "Month and week view of all hackathons, ideathons, and competitions across Mumbai & Pune.",
  alternates:  { canonical: "https://hackradar.in/calendar" },
};
export const revalidate = 1800;

export default async function CalendarPage() {
  const qc = new QueryClient();
  // Pre-fetch 3 months of events
  await prefetchHackathons(qc, { sort: "date" }, 1);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <CalendarPageClient />
      </Suspense>
    </HydrationBoundary>
  );
}
