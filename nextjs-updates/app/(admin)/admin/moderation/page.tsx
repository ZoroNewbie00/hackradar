// Route: /admin/moderation — unverified entries queue

import type { Metadata }        from "next";
import { prisma }               from "@/lib/prisma";
import nextDynamic              from "next/dynamic";

export const metadata: Metadata = { title: "Moderation · HackRadar Admin" };
export const dynamic = "force-dynamic";

const ModerationQueue = nextDynamic(
  () => import("@/components/admin/ModerationQueue").then(m => m.ModerationQueue),
  { ssr: false }
);

export default async function AdminModerationPage() {
  const pending = await prisma.hackathon.findMany({
    where:   { isVerified: false, status: { notIn: ["CANCELLED"] } },
    select:  { id:true, slug:true, title:true, organizer:true, city:true, genre:true, status:true, dataSource:true, registrationUrl:true, shortDescription:true, registrationClose:true, createdAt:true },
    orderBy: { createdAt: "desc" },
    take:    100,
  });

  return <ModerationQueue initialPending={pending as any} />;
}
