/**
 * unstop.adapter.ts
 * Fetches hackathons from Unstop's public listing API.
 *
 * The endpoint and response shape below were reverse-engineered from the
 * live https://unstop.com/hackathons page's own network requests — the
 * previously configured endpoint (`/api/public/opportunity/search-listing`,
 * a flat `{data:{data:[...]}}` page with fields like `registration_starts`)
 * 404s now. The real endpoint is `/api/public/opportunity/search-result`
 * (note: plural `opportunity=hackathons`), and it does not expose a
 * distinct hackathon event start/end date at listing level — only a
 * registration deadline (`end_date` / `regnRequirements.end_regn_dt`).
 * Event dates, when mentioned at all, live inside the free-text `details`
 * HTML, so we hand that to the normalizer's GPT enricher via `rawText`
 * rather than guessing with regex here.
 */

import { z } from "zod";
import type { RawHackathonInput } from "../pipeline/normalizer";

// ─── Unstop API response shape (reverse-engineered 2026-08) ───────────────────

const UnstopPrizeSchema = z.object({
  rank: z.string().optional(),
  cash: z.number().nullable().optional(),
});

const UnstopPaymentSchema = z.object({
  amount:   z.number().optional(),
  required: z.number().optional(),
});

const UnstopOrganisationSchema = z.object({
  name:     z.string().optional(),
  logoUrl:  z.string().optional().nullable(),
  logoUrl2: z.string().optional().nullable(),
});

const UnstopAddressSchema = z.object({
  city:    z.string().optional().nullable(),
  state:   z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

const UnstopRegnSchema = z.object({
  start_regn_dt: z.string().optional().nullable(),
  end_regn_dt:   z.string().optional().nullable(),
  min_team_size: z.number().optional().nullable(),
  max_team_size: z.number().optional().nullable(),
});

const UnstopOpportunitySchema = z.object({
  id:                        z.number(),
  title:                     z.string(),
  seo_url:                   z.string().url().optional(),
  public_url:                z.string().optional(),
  details:                   z.string().optional().nullable(),
  region:                    z.string().optional().nullable(), // "online" | "offline" | "hybrid"
  status:                    z.string().optional(),
  logoUrl2:                  z.string().optional().nullable(),
  thumb:                     z.string().optional().nullable(),
  isPaid:                    z.boolean().optional(),
  organisation:              UnstopOrganisationSchema.optional().nullable(),
  address_with_country_logo: UnstopAddressSchema.optional().nullable(),
  prizes:                    z.array(UnstopPrizeSchema).optional().default([]),
  payment_services:          z.array(UnstopPaymentSchema).optional().default([]),
  regnRequirements:          UnstopRegnSchema.optional().nullable(),
  end_date:                  z.string().optional().nullable(),
  workfunction:              z.array(z.object({ name: z.string().optional() })).optional().default([]),
});

type UnstopOpportunity = z.infer<typeof UnstopOpportunitySchema>;

const UnstopPageSchema = z.object({
  data: z.object({
    data:         z.array(z.unknown()),
    total:        z.number(),
    per_page:     z.number(),
    current_page: z.number(),
    last_page:    z.number(),
  }),
});

// ─── Config ───────────────────────────────────────────────────────────────────

const BASE_URL  = "https://unstop.com/api/public/opportunity/search-result";
const PAGE_SIZE = 50;
const MAX_PAGES = 10;
const REQUEST_DELAY_MS = 1200;

const TARGET_CITY_KEYWORDS = [
  "mumbai", "pune", "navi mumbai", "thane", "andheri", "powai",
  "borivali", "dadar", "bandra", "vile parle", "matunga",
  "shivajinagar", "kothrud", "bibwewadi", "hadapsar",
  "delhi", "new delhi", "gurugram", "gurgaon", "noida", "ncr",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function isMumbaiPune(opp: UnstopOpportunity): boolean {
  const haystack = [
    opp.address_with_country_logo?.city,
    opp.address_with_country_logo?.state,
    opp.address_with_country_logo?.address,
    opp.title,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return TARGET_CITY_KEYWORDS.some((kw) => haystack.includes(kw));
}

function inferCity(opp: UnstopOpportunity): RawHackathonInput["city"] {
  const h = [opp.address_with_country_logo?.city, opp.address_with_country_logo?.address]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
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
  const t = (
    opp.title + " " + opp.workfunction.map((w) => w.name ?? "").join(" ")
  ).toLowerCase();
  if (t.includes("ideathon") || t.includes("idea pitching"))    return "IDEATHON";
  if (t.includes("case study") || t.includes("case comp"))      return "CASE_STUDY";
  if (t.includes("datathon") || t.includes("data science"))     return "DATATHON";
  if (t.includes("design sprint") || t.includes("ui/ux"))       return "DESIGN_SPRINT";
  if (t.includes("build sprint") || t.includes("mini hack"))    return "BUILD_SPRINT";
  if (t.includes("coding") || t.includes("competitive prog"))   return "CODING_CONTEST";
  if (t.includes("open innovation") || t.includes("open track"))return "OPEN_INNOVATION";
  return "HACKATHON"; // default
}

function mapLocationType(region?: string | null): RawHackathonInput["locationType"] {
  if (!region) return "OFFLINE";
  const m = region.toLowerCase();
  if (m === "online")  return "ONLINE";
  if (m === "hybrid")  return "HYBRID";
  return "OFFLINE";
}

function totalPrizeCash(opp: UnstopOpportunity): number {
  return opp.prizes.reduce((sum, p) => sum + (typeof p.cash === "number" ? p.cash : 0), 0);
}

// ─── Fetch single page ────────────────────────────────────────────────────────

async function fetchPage(page: number): Promise<{
  items:   UnstopOpportunity[];
  hasMore: boolean;
}> {
  const params = new URLSearchParams({
    opportunity: "hackathons",
    page:        String(page),
    per_page:    String(PAGE_SIZE),
    oppstatus:   "open",
  });

  const res = await fetch(`${BASE_URL}?${params}`, {
    headers: { Accept: "application/json" },
    signal:  AbortSignal.timeout(12_000),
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

    const relevant = pageData.items.filter(isMumbaiPune);

    console.log(
      `[unstop] Page ${page}: ${pageData.items.length} items, ${relevant.length} relevant`
    );

    for (const opp of relevant) {
      const cash = totalPrizeCash(opp);
      const prizeRanks = opp.prizes.map((p) => p.rank).filter(Boolean).join(", ");

      const regUrl = opp.seo_url ?? (opp.public_url ? `https://unstop.com/${opp.public_url}` : undefined);
      if (!regUrl) continue; // can't link to it — skip

      const normalized: RawHackathonInput = {
        externalId:       String(opp.id),
        source:           "UNSTOP",
        title:            opp.title.trim(),
        shortDescription: opp.title.trim(),
        fullDescription:  opp.details?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() ?? opp.title.trim(),
        genre:            inferGenre(opp),
        organizer:        opp.organisation?.name ?? "Unknown",
        organizerLogo:    opp.organisation?.logoUrl2 ?? opp.organisation?.logoUrl ?? undefined,
        locationType:     mapLocationType(opp.region),
        venueName:        opp.address_with_country_logo?.address?.trim(),
        city:             inferCity(opp),
        registrationOpen:  opp.regnRequirements?.start_regn_dt ? new Date(opp.regnRequirements.start_regn_dt) : new Date(),
        registrationClose: opp.regnRequirements?.end_regn_dt   ? new Date(opp.regnRequirements.end_regn_dt)
                          : opp.end_date                        ? new Date(opp.end_date)
                          : undefined,
        // Unstop's bulk listing has no separate event start/end date — only
        // a registration deadline. Leave these unset so the normalizer's
        // GPT enricher can try to pull real dates out of `details` (rawText).
        eventStartDate:    undefined,
        eventEndDate:      undefined,
        minTeamSize:       opp.regnRequirements?.min_team_size ?? 1,
        maxTeamSize:       opp.regnRequirements?.max_team_size ?? 4,
        soloAllowed:       (opp.regnRequirements?.min_team_size ?? 1) <= 1,
        registrationFee:   opp.payment_services.find((p) => p.required)?.amount ?? 0,
        prizePot:          cash > 0 ? `₹${cash.toLocaleString("en-IN")}` : (prizeRanks || undefined),
        registrationUrl:   regUrl,
        websiteUrl:        undefined,
        tags:              opp.workfunction.map((w) => w.name).filter((n): n is string => !!n),
        coverImage:        opp.logoUrl2 ?? opp.thumb ?? undefined,
        thumbnailImage:    opp.logoUrl2 ?? opp.thumb ?? undefined,
        isFeatured:        false,
        rawText:           `${opp.title}\n\n${opp.details?.replace(/<[^>]+>/g, " ") ?? ""}`.slice(0, 4000),
      };
      results.push(normalized);
    }

    if (!pageData.hasMore || page >= MAX_PAGES) {
      keepFetching = false;
    } else {
      page++;
      await sleep(REQUEST_DELAY_MS);
    }
  }

  console.log(`[unstop] Done. Collected ${results.length} Mumbai/Pune hackathons.`);
  return results;
}
