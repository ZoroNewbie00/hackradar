import { Suspense }              from "react";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { prefetchHackathons, hackathonKeys } from "@/lib/hooks/use-hackathons";
import { LandingPageClient }     from "@/components/pages/LandingPageClient";
import { prisma }                from "@/lib/prisma";
import type { Metadata }         from "next";

export const metadata: Metadata = {
  title:       "HackRadar — Every Hackathon. Every City. One Pulse.",
  description: "Discover 247+ hackathons, ideathons, and case competitions across Mumbai & Pune. Live countdowns, verified data.",
};

// ISR: regenerate at most every 30 minutes
export const revalidate = 1800;

export default async function HomePage() {
  const qc = new QueryClient();

  // Prefetch featured events + first page of listing in parallel
  await Promise.all([
    // Featured carousel
    qc.prefetchQuery({
      queryKey: hackathonKeys.featured(),
      queryFn:  async () => {
        const items = await prisma.hackathon.findMany({
          where:   { isFeatured: true, status: { notIn: ["CLOSED","CANCELLED"] } },
          select:  HACKATHON_LIST_SELECT,
          orderBy: { registrationClose: "asc" },
          take:    5,
        });
        return items;
      },
    }),
    // First page of upcoming + open events (for "This Week" sections)
    prefetchHackathons(qc, { sort: "closing" }, 1),
    prefetchHackathons(qc, { cities: ["MUMBAI","NAVI_MUMBAI"], sort: "closing" }, 1),
    prefetchHackathons(qc, { cities: ["PUNE"], sort: "closing" }, 1),
  ]);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <LandingPageClient />
      </Suspense>
    </HydrationBoundary>
  );
}

// Shared select shape used across page RSC prefetches
const HACKATHON_LIST_SELECT = {
  id: true, slug: true, title: true, shortDescription: true,
  genre: true, subGenre: true, organizer: true, organizerLogo: true,
  locationType: true, venueName: true, city: true,
  registrationOpen: true, registrationClose: true,
  eventStartDate: true, eventEndDate: true,
  minTeamSize: true, maxTeamSize: true, soloAllowed: true,
  registrationFee: true, prizePot: true, prizeBreakdown: true,
  registrationUrl: true, tags: true, coverImage: true, thumbnailImage: true,
  status: true, isFeatured: true, isVerified: true,
  rounds: {
    select: { roundNumber:true, name:true, startDate:true, endDate:true, isOnline:true, submissionType:true },
    orderBy: { roundNumber: "asc" as const },
  },
} as const;
