// GET — featured hackathons for the landing carousel

import { NextResponse as NRES } from "next/server";
import { Redis as R2 }           from "@upstash/redis";
import { prisma as db2 }         from "@/lib/prisma";

const r2    = R2.fromEnv();
const FTKEY = "hackathons:featured";

export async function GET(): Promise<NRES> {
  const cached = await r2.get<string>(FTKEY);
  if (cached) return NRES.json({ data: JSON.parse(cached) });

  const items = await db2.hackathon.findMany({
    where: {
      isFeatured: true,
      status:     { notIn: ["CLOSED","CANCELLED"] },
    },
    select: {
      id:true, slug:true, title:true, shortDescription:true,
      genre:true, subGenre:true, organizer:true,
      locationType:true, venueName:true, city:true,
      registrationOpen:true, registrationClose:true,
      eventStartDate:true, eventEndDate:true,
      minTeamSize:true, maxTeamSize:true, soloAllowed:true,
      registrationFee:true, prizePot:true, prizeBreakdown:true,
      registrationUrl:true, tags:true, coverImage:true, thumbnailImage:true,
      status:true, isVerified:true,
      rounds: {
        select:  { roundNumber:true, name:true, startDate:true, endDate:true, isOnline:true, submissionType:true },
        orderBy: { roundNumber:"asc" as const },
        take:    3,
      },
    },
    orderBy: { registrationClose: "asc" },
    take:    5,
  });

  await r2.set(FTKEY, JSON.stringify(items), { ex: 1800 });
  return NRES.json({ data: items }, {
    headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=300" },
  });
}
