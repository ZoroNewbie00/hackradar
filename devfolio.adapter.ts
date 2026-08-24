/**
 * devfolio.adapter.ts
 * Devfolio exposes a public GraphQL API used by their own listing page.
 * We hit the same endpoint. Filter by country=IN and then match city.
 */

import { z } from "zod";
import type { RawHackathonInput } from "../pipeline/normalizer";

const DEVFOLIO_GQL = "https://api.devfolio.co/api/search/hackathons/";

// ─── Devfolio GraphQL response (simplified) ───────────────────────────────────

const DevfolioHackSchema = z.object({
  id:                z.string(),
  slug:              z.string(),
  name:              z.string(),
  tagline:           z.string().optional().nullable(),
  desc:              z.string().optional().nullable(),
  city:              z.string().optional().nullable(),
  country:           z.string().optional().nullable(),
  mode:              z.enum(["IN_PERSON","ONLINE","HYBRID"]).optional().nullable(),
  starts_at:         z.string().optional().nullable(),
  ends_at:           z.string().optional().nullable(),
  registration_opens_at:  z.string().optional().nullable(),
  registration_closes_at: z.string().optional().nullable(),
  prize_pool:        z.number().optional().nullable(),
  team_size_min:     z.number().optional().nullable(),
  team_size_max:     z.number().optional().nullable(),
  registration_fee:  z.number().optional().nullable(),
  logo:              z.object({ url: z.string().url() }).optional().nullable(),
  cover_image:       z.object({ url: z.string().url() }).optional().nullable(),
  organization: z.object({
    name: z.string(),
    logo: z.object({ url: z.string().url() }).optional().nullable(),
  }).optional().nullable(),
  themes: z.array(z.object({ name: z.string() })).optional().default([]),
  is_featured: z.boolean().optional().default(false),
});

type DevfolioHack = z.infer<typeof DevfolioHackSchema>;

// ─── Config ───────────────────────────────────────────────────────────────────

const TARGET_CITIES = ["mumbai","navi mumbai","thane","pune","mira road","delhi","gurugram","gurgaon","noida","ncr"];

function isMH(h: DevfolioHack): boolean {
  const loc = (h.city ?? "").toLowerCase();
  return h.country === "IN" && (TARGET_CITIES.some(c => loc.includes(c)) || loc === "");
  // blank city = online, still relevant
}

function inferCity(h: DevfolioHack): RawHackathonInput["city"] {
  const c = (h.city ?? "").toLowerCase();
  if (c.includes("navi mumbai")) return "NAVI_MUMBAI";
  if (c.includes("pune"))        return "PUNE";
  if (c.includes("delhi") || c.includes("gurugram") || c.includes("gurgaon") || c.includes("noida")) return "DELHI";
  if (c.includes("mumbai"))      return "MUMBAI";
  return "OTHER";
}

function mapMode(m?: string | null): RawHackathonInput["locationType"] {
  if (m === "ONLINE")  return "ONLINE";
  if (m === "HYBRID")  return "HYBRID";
  return "OFFLINE";
}

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function fetchDevfolioPage(from: number): Promise<{ hits: DevfolioHack[]; total: number }> {
  const body = {
    query:       "",
    filters:     { country: "IN" },
    hitsPerPage: 30,
    page:        from,
  };

  const res = await fetch(DEVFOLIO_GQL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Origin": "https://devfolio.co" },
    body:    JSON.stringify(body),
    signal:  AbortSignal.timeout(10_000),
  });

  if (!res.ok) throw new Error(`Devfolio HTTP ${res.status}`);

  const json: unknown = await res.json();
  const data = json as { hits?: unknown[]; nbHits?: number };

  const hits: DevfolioHack[] = [];
  for (const raw of data.hits ?? []) {
    const r = DevfolioHackSchema.safeParse(raw);
    if (r.success) hits.push(r.data);
  }

  return { hits, total: data.nbHits ?? 0 };
}

// ─── Export ───────────────────────────────────────────────────────────────────

export async function fetchDevfolioHackathons(): Promise<RawHackathonInput[]> {
  const results: RawHackathonInput[] = [];
  let page = 0;

  console.log("[devfolio] Starting fetch...");

  while (true) {
    const { hits, total } = await fetchDevfolioPage(page);
    const relevant = hits.filter(isMH);

    console.log(`[devfolio] Page ${page}: ${hits.length} hits, ${relevant.length} relevant`);

    for (const h of relevant) {
      results.push({
        externalId:       h.id,
        source:           "DEVFOLIO",
        title:            h.name.trim(),
        shortDescription: h.tagline?.trim() ?? h.name.trim(),
        fullDescription:  h.desc?.trim()    ?? h.tagline?.trim() ?? "",
        genre:            "HACKATHON",       // Devfolio is hack-only
        organizer:        h.organization?.name ?? "Unknown",
        organizerLogo:    h.organization?.logo?.url,
        locationType:     mapMode(h.mode),
        city:             inferCity(h),
        registrationOpen:  h.registration_opens_at  ? new Date(h.registration_opens_at)  : new Date(),
        registrationClose: h.registration_closes_at ? new Date(h.registration_closes_at) : undefined,
        eventStartDate:    h.starts_at ? new Date(h.starts_at) : undefined,
        eventEndDate:      h.ends_at   ? new Date(h.ends_at)   : undefined,
        minTeamSize:       h.team_size_min  ?? 1,
        maxTeamSize:       h.team_size_max  ?? 4,
        soloAllowed:       (h.team_size_min ?? 1) === 1,
        registrationFee:   h.registration_fee ?? 0,
        prizePot:          h.prize_pool ? `₹${h.prize_pool.toLocaleString("en-IN")}` : undefined,
        registrationUrl:   `https://devfolio.co/hackathons/${h.slug}`,
        tags:              h.themes.map(t => t.name),
        coverImage:        h.cover_image?.url,
        thumbnailImage:    h.logo?.url,
        isFeatured:        h.is_featured,
        rawText:           JSON.stringify(h),
      });
    }

    if ((page + 1) * 30 >= total || page >= 15) break;
    page++;
    await new Promise(r => setTimeout(r, 800));
  }

  console.log(`[devfolio] Done. ${results.length} results.`);
  return results;
}
