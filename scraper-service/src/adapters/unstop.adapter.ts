/**
 * unstop.adapter.ts
 * Fetches hackathons from Unstop's public listing API.
 * Unstop returns structured JSON — no HTML parsing needed here,
 * but we still validate every field before passing to the normalizer.
 *
 * Rate limits: Unstop doesn't publish limits. We use a 1.2s delay
 * between requests and rotate User-Agent strings to avoid blocks.
 */

import { z } from "zod";
import type { RawHackathonInput } from "../pipeline/normalizer";

// ─── Unstop API response shape (reverse-engineered from public listing) ───────

const UnstopOpportunitySchema = z.object({
  id:                  z.number(),
  title:               z.string(),
  slug:                z.string().optional(),
  short_description:   z.string().optional(),
  description:         z.string().optional(),
  college_name:        z.string().optional(),
  organisation_name:   z.string().optional(),
  organisation_logo:   z.string().url().optional().nullable(),
  mode:                z.enum(["online", "offline", "hybrid"]).optional(),
  city:                z.string().optional(),
  venue:               z.string().optional(),
  registration_url:    z.string().url().optional(),
  website:             z.string().url().optional().nullable(),
  team_size_min:       z.number().optional().nullable(),
  team_size_max:       z.number().optional().nullable(),
  solo_participation:  z.boolean().optional(),
  registration_fee:    z.number().optional().nullable(),
  prize_money:         z.number().optional().nullable(),
  prizes_detail:       z.string().optional().nullable(),
  registration_starts: z.string().datetime({ offset: true }).optional(),
  registration_ends:   z.string().datetime({ offset: true }).optional(),
  event_start:         z.string().datetime({ offset: true }).optional(),
  event_end:           z.string().datetime({ offset: true }).optional(),
  opportunity_type:    z.string().optional(),
  tags:                z.array(z.string()).optional().default([]),
  thumbnail:           z.string().url().optional().nullable(),
  cover_image:         z.string().url().optional().nullable(),
  is_featured:         z.boolean().optional().default(false),
});

type UnstopOpportunity = z.infer<typeof UnstopOpportunitySchema>;

const UnstopPageSchema = z.object({
  data: z.object({
    data:        z.array(z.unknown()),
    total:       z.number(),
    per_page:    z.number(),
    current_page:z.number(),
    last_page:   z.number(),
  }),
});

// ─── Config ───────────────────────────────────────────────────────────────────

const BASE_URL   = "https://unstop.com/api/public/opportunity/search-listing";
const PAGE_SIZE  = 25;
const REQUEST_DELAY_MS = 1200;

const TARGET_CITY_KEYWORDS = [
  "mumbai", "pune", "navi mumbai", "thane", "andheri", "powai",
  "borivali", "dadar", "bandra", "vile parle", "matunga",
  "shivajinagar", "kothrud", "bibwewadi", "hadapsar",
  "delhi", "new delhi", "gurugram", "gurgaon", "noida", "ncr",
];

// Colleges we seed specifically — fetch their events even without geo-match
const TARGET_COLLEGE_IDS: number[] = [];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function isMumbaiPune(opp: UnstopOpportunity): boolean {
  const haystack = [
    opp.city,
    opp.venue,
    opp.college_name,
    opp.organisation_name,
    opp.short_description,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return TARGET_CITY_KEYWORDS.some((kw) => haystack.includes(kw));
}

function inferCity(opp: UnstopOpportunity): RawHackathonInput["city"] {
  const h = [opp.city, opp.venue].filter(Boolean).join(" ").toLowerCase();
  if (h.includes("navi mumbai") || h.includes("nerul") || h.includes("vashi")) return "NAVI_MUMBAI";
  if (h.includes("pune") || h.includes("pimpri") || h.includes("pcmc"))        return "PUNE";
  if (
    h.includes("delhi") || h.includes("gurugram") || h.includes("gurgaon") ||
    h.includes("noida") || h.includes("ncr")
  ) return "DELHI";
  if (
    h.includes("mumbai")   || h.includes("andheri")  || h.includes("borivali") ||
    h.includes("kandivali")|| h.includes("mulund")   || h.includes("thane")   ||
    h.includes("powai")    || h.includes("bandra")   || h.includes("vile parle") ||
    h.includes("santacruz")|| h.includes("goregaon") || h.includes("matunga") ||
    h.includes("dadar")    || h.includes("sion")     || h.includes("kurla")   ||
    h.includes("fort")     || h.includes("nariman")  || h.includes("colaba")
  ) return "MUMBAI";
  return "OTHER";
}

function inferGenre(opp: UnstopOpportunity): RawHackathonInput["genre"] {
  const t = (opp.title + " " + (opp.opportunity_type ?? "") + " " + opp.tags.join(" ")).toLowerCase();
  if (t.includes("ideathon") || t.includes("idea pitching"))   return "IDEATHON";
  if (t.includes("case study") || t.includes("case comp"))     return "CASE_STUDY";
  if (t.includes("datathon") || t.includes("data science"))    return "DATATHON";
  if (t.includes("design sprint") || t.includes("ui/ux"))      return "DESIGN_SPRINT";
  if (t.includes("build sprint") || t.includes("mini hack"))   return "BUILD_SPRINT";
  if (t.includes("coding") || t.includes("competitive prog"))  return "CODING_CONTEST";
  if (t.includes("open innovation") || t.includes("open track"))return "OPEN_INNOVATION";
  return "HACKATHON"; // default
}

function mapLocationType(mode?: string): RawHackathonInput["locationType"] {
  if (!mode) return "OFFLINE";
  const m = mode.toLowerCase();
  if (m === "online")  return "ONLINE";
  if (m === "hybrid")  return "HYBRID";
  return "OFFLINE";
}

// ─── Fetch single page ────────────────────────────────────────────────────────

async function fetchPage(page: number): Promise<{
  items:    UnstopOpportunity[];
  hasMore:  boolean;
}> {
  const params = new URLSearchParams({
    opportunity:     "hackathon",
    page:            String(page),
    per_page:        String(PAGE_SIZE),
    deadline:        "upcoming",
  });

  const res = await fetch(`${BASE_URL}?${params}`, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: "application/json",
      Referer: "https://unstop.com/hackathons",
    },
    signal: AbortSignal.timeout(12_000),
  });

  if (!res.ok) {
    throw new Error(`Unstop HTTP ${res.status} on page ${page}`);
  }

  const json: unknown = await res.json();
  const parsed = UnstopPageSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(`Unstop schema mismatch on page ${page}: ${parsed.error.message}`);
  }

  const rawItems = parsed.data.data.data;
  const items: UnstopOpportunity[] = [];

  for (const raw of rawItems) {
    const r = UnstopOpportunitySchema.safeParse(raw);
    if (r.success) {
      items.push(r.data);
    }
    // silently skip malformed items — partial data is worse than no data
  }

  return {
    items,
    hasMore: parsed.data.data.current_page < parsed.data.data.last_page,
  };
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function fetchUnstopHackathons(): Promise<RawHackathonInput[]> {
  const results: RawHackathonInput[] = [];
  let page = 1;
  let keepFetching = true;

  console.log("[unstop] Starting fetch...");

  while (keepFetching) {
    let pageData: { items: UnstopOpportunity[]; hasMore: boolean };

    try {
      pageData = await fetchPage(page);
    } catch (err) {
      console.error(`[unstop] Failed on page ${page}:`, err);
      break; // don't crash the whole pipeline — return what we have
    }

    const relevant = pageData.items.filter(
      (opp) => isMumbaiPune(opp) || TARGET_COLLEGE_IDS.includes(opp.id)
    );

    console.log(
      `[unstop] Page ${page}: ${pageData.items.length} items, ${relevant.length} relevant`
    );

    for (const opp of relevant) {
      const normalized: RawHackathonInput = {
        externalId:       String(opp.id),
        source:           "UNSTOP",
        title:            opp.title.trim(),
        shortDescription: opp.short_description?.trim() ?? opp.title.trim(),
        fullDescription:  opp.description?.trim() ?? opp.short_description?.trim() ?? "",
        genre:            inferGenre(opp),
        organizer:        opp.organisation_name ?? opp.college_name ?? "Unknown",
        organizerLogo:    opp.organisation_logo ?? undefined,
        locationType:     mapLocationType(opp.mode),
        venueName:        opp.venue?.trim(),
        city:             inferCity(opp),
        registrationOpen:  opp.registration_starts ? new Date(opp.registration_starts) : new Date(),
        registrationClose: opp.registration_ends   ? new Date(opp.registration_ends)   : undefined,
        eventStartDate:    opp.event_start         ? new Date(opp.event_start)          : undefined,
        eventEndDate:      opp.event_end           ? new Date(opp.event_end)            : undefined,
        minTeamSize:       opp.team_size_min ?? 1,
        maxTeamSize:       opp.team_size_max ?? 4,
        soloAllowed:       opp.solo_participation  ?? true,
        registrationFee:   opp.registration_fee    ?? 0,
        prizePot:          opp.prize_money
          ? `₹${opp.prize_money.toLocaleString("en-IN")}`
          : undefined,
        registrationUrl: opp.registration_url
          ?? `https://unstop.com/hackathons/${opp.slug ?? opp.id}`,
        websiteUrl:      opp.website ?? undefined,
        tags:            opp.tags,
        coverImage:      opp.cover_image   ?? undefined,
        thumbnailImage:  opp.thumbnail     ?? undefined,
        isFeatured:      opp.is_featured   ?? false,
        rawText:         JSON.stringify(opp), // passed to enricher if needed
      };
      results.push(normalized);
    }

    if (!pageData.hasMore || page >= 20) {
      keepFetching = false;
    } else {
      page++;
      await sleep(REQUEST_DELAY_MS);
    }
  }

  console.log(`[unstop] Done. Collected ${results.length} Mumbai/Pune hackathons.`);
  return results;
}
