import { notFound }          from "next/navigation";
import { Suspense }          from "react";
import type { Metadata }     from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { hackathonKeys, prefetchHackathons } from "@/lib/hooks/use-hackathons";
import { DetailPageClient }  from "@/components/pages/DetailPageClient";
import { prisma }            from "@/lib/prisma";
import { Loading }           from "@/app/(site)/loading";

export const revalidate = 600; // 10-min ISR for detail pages

// Pre-generate the 50 soonest-closing hackathons at build time
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const hacks = await prisma.hackathon.findMany({
    where:   { status: { notIn: ["CLOSED", "CANCELLED"] } },
    select:  { slug: true },
    orderBy: { registrationClose: "asc" },
    take:    50,
  });
  return hacks.map(h => ({ slug: h.slug }));
}

export async function generateMetadata(
  { params }: { params: { slug: string } }
): Promise<Metadata> {
  const hack = await prisma.hackathon.findUnique({
    where:  { slug: params.slug },
    select: { title: true, shortDescription: true, organizer: true, coverImage: true, city: true, genre: true },
  });

  if (!hack) return { title: "Event Not Found · HackRadar" };

  return {
    title:       `${hack.title} · HackRadar`,
    description: `${hack.shortDescription} Organised by ${hack.organizer}.`,
    alternates:  { canonical: `https://hackradar.in/hackathons/${params.slug}` },
    openGraph: {
      title:       hack.title,
      description: hack.shortDescription,
      images:      hack.coverImage ? [hack.coverImage] : ["/og-image.png"],
      type:        "article",
    },
    twitter: {
      card:        "summary_large_image",
      title:       hack.title,
      description: hack.shortDescription,
    },
  };
}

export default async function HackathonDetailPage(
  { params }: { params: { slug: string } }
) {
  // Quick existence check — if not found, render 404 immediately
  const exists = await prisma.hackathon.findUnique({
    where:  { slug: params.slug },
    select: { id: true },
  });
  if (!exists) notFound();

  const qc = new QueryClient();
  // Seed detail cache so DetailPageClient renders without a loading state
  const hack = await prisma.hackathon.findUnique({
    where:  { slug: params.slug },
    select: {
      id:true, slug:true, title:true, shortDescription:true, fullDescription:true,
      genre:true, subGenre:true, organizer:true, organizerLogo:true,
      locationType:true, venueName:true, venueAddress:true, city:true,
      latitude:true, longitude:true,
      registrationOpen:true, registrationClose:true,
      eventStartDate:true, eventEndDate:true,
      minTeamSize:true, maxTeamSize:true, soloAllowed:true,
      registrationFee:true, prizePot:true, prizeBreakdown:true,
      registrationUrl:true, websiteUrl:true, instagramUrl:true,
      tags:true, coverImage:true, thumbnailImage:true,
      status:true, isFeatured:true, isVerified:true,
      rounds: { select:{ roundNumber:true, name:true, description:true, startDate:true, endDate:true, isOnline:true, submissionType:true }, orderBy:{ roundNumber:"asc" } },
      college:{ select:{ name:true, shortName:true, instagramHandle:true, website:true, logoUrl:true, city:true } },
    },
  });

  qc.setQueryData(hackathonKeys.detail(params.slug), hack);
  // Pre-fetch related events
  await prefetchHackathons(qc, { genres: [hack!.genre as any], sort: "closing" }, 1);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense fallback={<Loading />}>
        <DetailPageClient slug={params.slug} />
      </Suspense>
    </HydrationBoundary>
  );
}
