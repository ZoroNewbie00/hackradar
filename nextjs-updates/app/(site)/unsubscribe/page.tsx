// app/(site)/unsubscribe/page.tsx — landed on from every notify confirmation
// and reminder email's "Unsubscribe" link. Both emails already linked here
// (https://hackradar.in/unsubscribe?email=...&id=...) — this page, and the
// DELETE handler on app/api/notify/route.ts it calls, didn't exist at all
// until now, so every unsubscribe link in every email sent was previously
// a dead link.

import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { UnsubscribeCard } from "@/components/pages/UnsubscribeCard";

export const metadata: Metadata = { title: "Unsubscribe · HackRadar", robots: { index: false } };
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: { email?: string; id?: string };
}

export default async function UnsubscribePage({ searchParams }: PageProps) {
  const email = searchParams.email?.trim();
  const hackathonId = searchParams.id?.trim();

  if (!email || !hackathonId) {
    return (
      <UnsubscribeCard
        state="invalid"
        email={email ?? ""}
        hackathonId={hackathonId ?? ""}
        hackathonTitle={null}
      />
    );
  }

  const hackathon = await prisma.hackathon.findUnique({
    where: { id: hackathonId },
    select: { title: true },
  });

  return (
    <UnsubscribeCard
      state={hackathon ? "confirm" : "invalid"}
      email={email}
      hackathonId={hackathonId}
      hackathonTitle={hackathon?.title ?? null}
    />
  );
}
