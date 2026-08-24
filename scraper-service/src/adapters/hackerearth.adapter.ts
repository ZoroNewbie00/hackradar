import { z }             from "zod";
import type { RawHackathonInput } from "../pipeline/normalizer";

const HE_API = "https://www.hackerearth.com/api/hackerearth/v2/upcoming-challenges/";

const HEChallengeSchema = z.object({
  id:           z.number(),
  title:        z.string(),
  url:          z.string().url(),
  type:         z.string().optional(),
  description:  z.string().optional().nullable(),
  start_tz:     z.string().optional(),
  end_tz:       z.string().optional(),
  prize_amount: z.number().optional().nullable(),
  company:      z.object({ name: z.string() }).optional().nullable(),
  college:      z.string().optional().nullable(),
  location:     z.string().optional().nullable(),
  register_url: z.string().url().optional(),
  thumbnail:    z.string().url().optional().nullable(),
});

type HEChallenge = z.infer<typeof HEChallengeSchema>;

const MH_KEYWORDS = ["mumbai","pune","maharashtra","navi mumbai","thane","pcmc","delhi","gurugram","gurgaon","noida","ncr"];

function isRelevant(c: HEChallenge): boolean {
  const h = [c.location, c.college, c.description, c.title]
    .filter(Boolean).join(" ").toLowerCase();
  return MH_KEYWORDS.some(kw => h.includes(kw));
}

function inferCity(c: HEChallenge): RawHackathonInput["city"] {
  const h = (c.location ?? "").toLowerCase();
  if (h.includes("navi mumbai"))  return "NAVI_MUMBAI";
  if (h.includes("pune") || h.includes("pcmc")) return "PUNE";
  if (h.includes("delhi") || h.includes("gurugram") || h.includes("gurgaon") || h.includes("noida")) return "DELHI";
  if (h.includes("mumbai"))       return "MUMBAI";
  return "OTHER";
}

function inferGenre(c: HEChallenge): RawHackathonInput["genre"] {
  const t = (c.title + " " + (c.type ?? "")).toLowerCase();
  if (t.includes("data") || t.includes("ml") || t.includes("machine learning")) return "DATATHON";
  if (t.includes("ideathon") || t.includes("idea"))  return "IDEATHON";
  if (t.includes("design"))                           return "DESIGN_SPRINT";
  if (t.includes("code") || t.includes("coding"))    return "CODING_CONTEST";
  return "HACKATHON";
}

export async function fetchHackerEarthChallenges(): Promise<RawHackathonInput[]> {
  console.log("[hackerearth] Starting fetch...");

  const res = await fetch(`${HE_API}?limit=100`, {
    headers: { "Client-Secret": process.env.HACKEREARTH_CLIENT_SECRET ?? "" },
    signal:  AbortSignal.timeout(12_000),
  });

  if (!res.ok) {
    console.error(`[hackerearth] HTTP ${res.status}`);
    return [];
  }

  const json: unknown = await res.json();
  const raw = (json as { challenges?: unknown[] }).challenges ?? [];

  const challenges: HEChallenge[] = [];
  for (const item of raw) {
    const p = HEChallengeSchema.safeParse(item);
    if (p.success) challenges.push(p.data);
  }

  const relevant = challenges.filter(isRelevant);
  console.log(`[hackerearth] ${challenges.length} total, ${relevant.length} relevant`);

  return relevant.map(c => ({
    externalId:       String(c.id),
    source:           "HACKEREARTH" as const,
    title:            c.title.trim(),
    shortDescription: c.description?.trim().slice(0, 200) ?? c.title,
    fullDescription:  c.description?.trim() ?? "",
    genre:            inferGenre(c),
    organizer:        c.company?.name ?? c.college ?? "HackerEarth Challenge",
    locationType:     c.location ? "OFFLINE" : "ONLINE",
    city:             inferCity(c),
    registrationOpen:  new Date(),
    registrationClose: c.end_tz ? new Date(c.end_tz) : undefined,
    eventStartDate:    c.start_tz ? new Date(c.start_tz) : undefined,
    eventEndDate:      c.end_tz   ? new Date(c.end_tz)   : undefined,
    minTeamSize:       1,
    maxTeamSize:       4,
    soloAllowed:       true,
    registrationFee:   0,
    prizePot:          c.prize_amount ? `₹${c.prize_amount.toLocaleString("en-IN")}` : undefined,
    registrationUrl:   c.register_url ?? c.url,
    thumbnailImage:    c.thumbnail ?? undefined,
    tags:              [],
    isFeatured:        false,
    rawText:           JSON.stringify(c),
  }));
}
