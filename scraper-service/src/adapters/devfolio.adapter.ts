/**
 * devfolio.adapter.ts
 * Devfolio's public search API backs their own listing page, but only the
 * request/response shape is reverse-engineered here — the actual request
 * Devfolio's site makes happens server-side during their own SSR, so it
 * never appears in a browser's network tab. What's confirmed by direct
 * testing against the live endpoint (2026-08):
 *
 *  - The response is nested Elasticsearch-style: `{hits:{total:{value},
 *    hits:[{_source:{...}}]}}` — not the old flat `{hits:[...],nbHits}`.
 *  - The `filters` field in the request body has no observable effect
 *    (identical results regardless of its contents) — likely vestigial
 *    or requires a filter DSL we haven't found. `sort` is silently
 *    ignored too. The only params that actually work are ES-native
 *    `size`/`from` offset pagination.
 *  - Because there's no working server-side filter or sort, we page
 *    through a bounded number of documents and filter/sort client-side.
 *  - No `country: "IN"` filter is reliable either — `country` is null on
 *    most records even for real Indian college hackathons. `city` (also
 *    often null for online events) and the top-level `timezone` field
 *    (near-universally "Asia/Calcutta" for Indian-run events, including
 *    online ones with no city) are the only fields that reliably signal
 *    India relevance.
 *  - Field renames from the old schema: `id`→`uuid`, `mode`→`is_online`
 *    (boolean, no explicit hybrid signal), `cover_image.url`→`cover_img`
 *    (flat string), `logo.url`→`hackathon_setting.logo` (flat string),
 *    `registration_opens_at`/`registration_closes_at`→
 *    `hackathon_setting.reg_starts_at`/`reg_ends_at`, `team_size_max`→
 *    `team_size` (confusingly named — it's the max, not "the" size),
 *    `organization.name`→`hosted_by` (observed null on every sample
 *    fetched, Indian or not — falls back to "Devfolio").
 *  - `prize_pool` (single number) is gone. `prizes` is now an array of
 *    `{name, desc}` free-text entries with no structured amount field.
 *    We regex-sum ₹/INR amounts out of that text rather than invent a
 *    number; if none parse, prizePot is left for the normalizer's GPT
 *    enricher to attempt from rawText.
 */

import { z } from "zod";
import type { RawHackathonInput } from "../pipeline/normalizer";

const DEVFOLIO_SEARCH_URL = "https://api.devfolio.co/api/search/hackathons/";

// ─── Devfolio API response shape (reverse-engineered 2026-08) ────────────────

const DevfolioPrizeSchema = z.object({
  name: z.string().optional(),
  desc: z.string().optional().nullable(),
});

const DevfolioThemeSchema = z.object({
  name: z.string().optional(),
});

const DevfolioHackSourceSchema = z.object({
  uuid:        z.string(),
  slug:        z.string(),
  name:        z.string(),
  tagline:     z.string().optional().nullable(),
  desc:        z.string().optional().nullable(),
  city:        z.string().optional().nullable(),
  country:     z.string().optional().nullable(),
  timezone:    z.string().optional().nullable(),
  is_online:   z.boolean().optional().nullable(),
  hosted_by:   z.string().optional().nullable(),
  starts_at:   z.string().optional().nullable(),
  ends_at:     z.string().optional().nullable(),
  team_min:    z.number().optional().nullable(),
  team_size:   z.number().optional().nullable(), // confusingly: this is the MAX team size
  cover_img:   z.string().optional().nullable(),
  featured:    z.boolean().optional().nullable(),
  themes:      z.array(DevfolioThemeSchema).optional().default([]),
  prizes:      z.array(DevfolioPrizeSchema).optional().default([]),
  hackathon_setting: z.object({
    reg_starts_at: z.string().optional().nullable(),
    reg_ends_at:   z.string().optional().nullable(),
    logo:          z.string().optional().nullable(),
    site:          z.string().optional().nullable(),
  }).optional().nullable(),
});

type DevfolioHack = z.infer<typeof DevfolioHackSourceSchema>;

const DevfolioResponseSchema = z.object({
  hits: z.object({
    total: z.object({ value: z.number() }),
    hits:  z.array(z.object({ _source: z.unknown() })),
  }),
});

// ─── Config ───────────────────────────────────────────────────────────────────

const BATCH_SIZE = 1000;
const MAX_BATCHES = 3; // caps total documents scanned at 3000

const TARGET_CITIES = ["mumbai","navi mumbai","thane","pune","mira road","delhi","new delhi","gurugram","gurgaon","noida"];
const INDIA_TIMEZONES = ["asia/calcutta", "asia/kolkata"];

function isRelevant(h: DevfolioHack): boolean {
  const city = (h.city ?? "").toLowerCase();
  if (TARGET_CITIES.some((c) => city.includes(c))) return true;
  // Online events rarely have a city, but an Indian timezone is a solid signal
  const tz = (h.timezone ?? "").toLowerCase();
  return !!h.is_online && INDIA_TIMEZONES.includes(tz);
}

function isPastEvent(h: DevfolioHack): boolean {
  if (!h.ends_at) return false; // unknown — keep it, better than dropping silently
  return new Date(h.ends_at).getTime() < Date.now();
}

function inferCity(h: DevfolioHack): RawHackathonInput["city"] {
  const c = (h.city ?? "").toLowerCase();
  if (c.includes("navi mumbai")) return "NAVI_MUMBAI";
  if (c.includes("pune"))        return "PUNE";
  if (c.includes("delhi") || c.includes("gurugram") || c.includes("gurgaon") || c.includes("noida")) return "DELHI";
  if (c.includes("mumbai") || c.includes("thane") || c.includes("mira road")) return "MUMBAI";
  return "OTHER";
}

function mapLocationType(h: DevfolioHack): RawHackathonInput["locationType"] {
  return h.is_online ? "ONLINE" : "OFFLINE";
}

// Prize amounts now live in free-text `desc`/`name` fields with no
// structured number — sum whatever ₹/INR amounts we can confidently parse
// rather than fabricate a total from unrelated $ figures.
function extractInrTotal(h: DevfolioHack): number {
  const text = h.prizes.map((p) => `${p.name ?? ""} ${p.desc ?? ""}`).join(" ");
  const matches = text.matchAll(/(?:₹|rs\.?|inr)\s?([\d,]+)|([\d,]+)\s?(?:₹|rs\.?|inr)/gi);
  let total = 0;
  for (const m of matches) {
    const num = Number((m[1] ?? m[2] ?? "").replace(/,/g, ""));
    if (Number.isFinite(num)) total += num;
  }
  return total;
}

// ─── Fetch one batch ──────────────────────────────────────────────────────────

async function fetchBatch(from: number, size: number): Promise<{ hacks: DevfolioHack[]; total: number }> {
  const res = await fetch(DEVFOLIO_SEARCH_URL, {
    method:  "POST",
    headers: { "Content-Type": "application/json", "Origin": "https://devfolio.co" },
    body:    JSON.stringify({ query: "", filters: {}, size, from }),
    signal:  AbortSignal.timeout(15_000),
  });

  if (!res.ok) throw new Error(`Devfolio HTTP ${res.status}`);

  const json: unknown = await res.json();
  const parsed = DevfolioResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(`Devfolio schema mismatch: ${parsed.error.message}`);
  }

  const hacks: DevfolioHack[] = [];
  for (const hit of parsed.data.hits.hits) {
    const r = DevfolioHackSourceSchema.safeParse(hit._source);
    if (r.success) hacks.push(r.data);
    // silently skip malformed items — partial data is worse than no data
  }

  return { hacks, total: parsed.data.hits.total.value };
}

// ─── Export ───────────────────────────────────────────────────────────────────

export async function fetchDevfolioHackathons(): Promise<RawHackathonInput[]> {
  const results: RawHackathonInput[] = [];

  console.log("[devfolio] Starting fetch...");

  let from = 0;
  let total = Infinity;
  let batches = 0;

  while (from < total && batches < MAX_BATCHES) {
    let batch: { hacks: DevfolioHack[]; total: number };
    try {
      batch = await fetchBatch(from, BATCH_SIZE);
    } catch (err) {
      console.error(`[devfolio] Failed at offset ${from}:`, err);
      break; // don't crash the whole pipeline — return what we have
    }

    total = batch.total;
    const relevant = batch.hacks.filter((h) => isRelevant(h) && !isPastEvent(h));

    console.log(`[devfolio] Offset ${from}: ${batch.hacks.length} docs, ${relevant.length} relevant`);

    for (const h of relevant) {
      const inrTotal = extractInrTotal(h);

      results.push({
        externalId:       h.uuid,
        source:           "DEVFOLIO",
        title:            h.name.trim(),
        shortDescription: h.tagline?.trim() ?? h.name.trim(),
        fullDescription:  h.desc?.trim()    ?? h.tagline?.trim() ?? "",
        genre:            "HACKATHON", // Devfolio is hack-only
        organizer:        h.hosted_by ?? "Devfolio",
        organizerLogo:    h.hackathon_setting?.logo ?? undefined,
        locationType:     mapLocationType(h),
        city:             inferCity(h),
        registrationOpen:  h.hackathon_setting?.reg_starts_at ? new Date(h.hackathon_setting.reg_starts_at) : new Date(),
        registrationClose: h.hackathon_setting?.reg_ends_at   ? new Date(h.hackathon_setting.reg_ends_at)   : undefined,
        eventStartDate:    h.starts_at ? new Date(h.starts_at) : undefined,
        eventEndDate:      h.ends_at   ? new Date(h.ends_at)   : undefined,
        minTeamSize:       h.team_min  ?? 1,
        maxTeamSize:       h.team_size ?? 4,
        soloAllowed:       (h.team_min ?? 1) === 1,
        registrationFee:   0, // not exposed by this API at all anymore
        prizePot:          inrTotal > 0 ? `₹${inrTotal.toLocaleString("en-IN")}` : undefined,
        registrationUrl:   `https://devfolio.co/hackathons/${h.slug}`,
        websiteUrl:        h.hackathon_setting?.site ?? undefined,
        tags:              h.themes.map((t) => t.name).filter((n): n is string => !!n),
        coverImage:        h.cover_img ?? undefined,
        thumbnailImage:    h.hackathon_setting?.logo ?? undefined,
        isFeatured:        h.featured ?? false,
        rawText:           `${h.name}\n\n${h.desc ?? ""}\n\nPrizes: ${h.prizes.map((p) => `${p.name}: ${p.desc}`).join("; ")}`.slice(0, 4000),
      });
    }

    from += BATCH_SIZE;
    batches++;
    if (from < total) await new Promise((r) => setTimeout(r, 800));
  }

  console.log(`[devfolio] Done. ${results.length} results.`);
  return results;
}
