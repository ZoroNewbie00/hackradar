// Route: /admin/hackathons — full CRUD table

import type { Metadata }    from "next";
import { prisma }           from "@/lib/prisma";
import nextDynamic          from "next/dynamic";

export const metadata: Metadata = { title: "Hackathons · HackRadar Admin" };
export const dynamic = "force-dynamic";

const HackathonTable = nextDynamic(
  () => import("@/components/admin/HackathonTable").then(m => m.HackathonTable),
  { ssr: false }
);

export default async function AdminHackathonsPage() {
  const hackathons = await prisma.hackathon.findMany({
    select: {
      id:true, slug:true, title:true, genre:true, city:true,
      status:true, registrationFee:true, prizePot:true,
      isVerified:true, isFeatured:true, dataSource:true,
      createdAt:true, lastSyncedAt:true,
    },
    orderBy: { createdAt: "desc" },
    take:    100,
  });

  return <HackathonTable initialData={hackathons as any} />;
}
