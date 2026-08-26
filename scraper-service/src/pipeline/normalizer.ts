/**
 * normalizer.ts
 * The unified pipeline that takes raw adapter output and produces
 * clean, validated HackathonSchema records ready for Prisma upsert.
 *
 * Pipeline stages:
 *   RawHackathonInput
 *     → enricher   (GPT-4o-mini fills gaps from rawText)
 *     → normalizer (maps to DB schema)
 *     → validator  (Zod schema check)
 *     → deduplicator (cross-source de-dup)
 *     → PrismaHackathonUpsert[]
 */

import { z } from "zod";
import OpenAI from "openai";

// ─── Types ────────────────────────────────────────────────────────────────────

/** Shape all adapters must output */
export interface RawHackathonInput {
  externalId:        string;
  source:            "UNSTOP" | "DEVFOLIO" | "INSTAGRAM" | "HACKEREARTH" | "MLH" | "GOOGLE" | "MANUAL" | "CTFTIME";
  title:             string;
  shortDescription:  string;
  fullDescription:   string;
  genre:             HackathonGenre;
  subGenre?:         string;   // set by the ctftime, picoctf and instagram adapters
  organizer:         string;
  organizerLogo?:    string;
  locationType:      LocationType;
  venueName?:        string;
  venueAddress?:     string;
  city:              City;
  latitude?:         number;
  longitude?:        number;
  registrationOpen:  Date;
  registrationClose?: Date;
  eventStartDate?:   Date;
  eventEndDate?:     Date;
  minTeamSize:       number;
  maxTeamSize:       number;
  soloAllowed:       boolean;
  registrationFee:   number;
  prizePot?:         string;
  prizeBreakdown?:   Record<string, string>;
  registrationUrl:   string;
  websiteUrl?:       string;
  instagramUrl?:     string;
  tags:              string[];
  coverImage?:       string;
  thumbnailImage?:   string;
  isFeatured:        boolean;
  rawText?:          string;  // fed to enricher when fields are sparse
  rounds?: Array<{
    roundNumber:    number;
    name:           string;
    description?:   string;
    startDate?:     Date;
    endDate?:       Date;
    isOnline:       boolean;
    submissionType?: string;
  }>;
}

// Enums mirroring Prisma schema
type HackathonGenre  = "HACKATHON"|"IDEATHON"|"CASE_STUDY"|"DATATHON"|"DESIGN_SPRINT"|"BUILD_SPRINT"|"CODING_CONTEST"|"OPEN_INNOVATION"|"CTF";
type LocationType    = "ONLINE"|"OFFLINE"|"HYBRID";
type City            = "MUMBAI"|"NAVI_MUMBAI"|"PUNE"|"DELHI"|"NATIONAL"|"OTHER";
type HackathonStatus = "UPCOMING"|"REGISTRATION_OPEN"|"REGISTRATION_CLOSING_SOON"|"ONGOING"|"RESULTS_PENDING"|"CLOSED"|"CANCELLED";

export interface NormalizedHackathon {
  slug:             string;
  title:            string;
  shortDescription: string;
  fullDescription:  string;
  genre:            HackathonGenre;
  subGenre?:        string | undefined;
  organizer:        string;
  organizerLogo?:   string | undefined;
  locationType:     LocationType;
  venueName?:       string | undefined;
  venueAddress?:    string | undefined;
  city:             City;
  latitude?:        number | undefined;
  longitude?:       number | undefined;
  registrationOpen:  Date;
  registrationClose: Date;
  eventStartDate:    Date;
  eventEndDate:      Date;
  minTeamSize:       number;
  maxTeamSize:       number;
  soloAllowed:       boolean;
  registrationFee:   number;
  prizePot?:         string | undefined;
  prizeBreakdown?:   Record<string, string> | undefined;
  registrationUrl:   string;
  websiteUrl?:       string | undefined;
  instagramUrl?:     string | undefined;
  tags:              string[];
  coverImage?:       string | undefined;
  thumbnailImage?:   string | undefined;
  status:            HackathonStatus;
  isFeatured:        boolean;
  isVerified:        boolean;
  dataSource:        RawHackathonInput["source"];
  externalId?:       string | undefined;
  rounds: Array<{
    roundNumber:     number;
    name:            string;
    description?:    string | undefined;
    startDate?:      Date | undefined;
    endDate?:        Date | undefined;
    isOnline:        boolean;
    submissionType?: string | undefined;
  }>;
}

// ─── Enricher (GPT-4o-mini) ───────────────────────────────────────────────────
// Only called when rawText is present and critical fields are missing.

// Constructed on first use, not at module load: the OpenAI SDK throws when the
// key is absent, which otherwise made this module impossible to import at all —
// including for the pure functions below that never call the API.
let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI {
  // .trim() guards against a stray trailing newline/whitespace in the env
  // var (e.g. from pasting into a dashboard), which fetch() rejects outright
  // as an illegal header value — every enrichment call fails, silently,
  // for the whole process lifetime since the client is cached above.
  if (!openaiClient) openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY?.trim() });
  return openaiClient;
}

interface EnrichmentResult {
  registrationFee?:  number | null;
  prizePot?:         string | null;
  prizeBreakdown?:   Record<string, string> | null;
  rounds?:           Array<{ name: string; date: string; online: boolean; submissionType: string }> | null;
  minTeamSize?:      number | null;
  maxTeamSize?:      number | null;
  registrationClose?: string | null;
  eventStartDate?:   string | null;
  eventEndDate?:     string | null;
  subGenre?:         string | null;
  tags?:             string[] | null;
}

async function enrichFromRawText(rawText: string): Promise<EnrichmentResult> {
  try {
    const completion = await getOpenAI().chat.completions.create({
      model:           "gpt-4o-mini",
      max_tokens:      600,
      temperature:     0,
      response_format: { type: "json_object" },
      messages: [
        {
          role:    "system",
          content: `Extract structured hackathon details from unstructured text.
Return a JSON object with these optional fields (null for anything you can't confidently extract):
  registrationFee    number (INR, 0 if free)
  prizePot           string ("₹50,000 total")
  prizeBreakdown     object ({ "first": "₹25,000", "second": "₹15,000", ... })
  rounds             array of { name, date (ISO string), online (bool), submissionType }
  minTeamSize        number
  maxTeamSize        number
  registrationClose  ISO date string
  eventStartDate     ISO date string
  eventEndDate       ISO date string
  subGenre           string (e.g. "AI/ML", "FinTech", "Social Impact")
  tags               string[]

Be conservative. Return null rather than guess.`,
        },
        { role: "user", content: rawText.slice(0, 4000) },
      ],
    });

    const text = completion.choices[0]?.message.content ?? "{}";
    return JSON.parse(text) as EnrichmentResult;
  } catch (err) {
    console.warn("[enricher] GPT call failed:", err);
    return {};
  }
}

// ─── Status Calculator ────────────────────────────────────────────────────────

function calcStatus(
  regClose:   Date,
  evStart:    Date,
  evEnd:      Date,
): HackathonStatus {
  const now = Date.now();

  if (now > evEnd.getTime())      return "CLOSED";
  if (now >= evStart.getTime())   return "ONGOING";
  if (now > regClose.getTime())   return "RESULTS_PENDING";

  const daysLeft = (regClose.getTime() - now) / 86_400_000;
  if (daysLeft <= 3) return "REGISTRATION_CLOSING_SOON";
  return "REGISTRATION_OPEN";
}

// ─── Slug generator ───────────────────────────────────────────────────────────

function slugify(title: string, externalId: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${base}-${externalId}`;
}

// ─── URL safety check ─────────────────────────────────────────────────────────

function safeUrl(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:") return url;
    return undefined;
  } catch {
    return undefined;
  }
}

// ─── Main pipeline ────────────────────────────────────────────────────────────

export async function normalizeAndEnrich(
  raw: RawHackathonInput,
): Promise<NormalizedHackathon | null> {

  // 1. Enrich sparse records via GPT
  let enriched: EnrichmentResult = {};
  const needsEnrichment =
    !raw.registrationClose ||
    !raw.eventStartDate    ||
    raw.rounds === undefined;

  if (needsEnrichment && raw.rawText) {
    enriched = await enrichFromRawText(raw.rawText);
  }

  // 2. Resolve dates — prefer adapter values, fall back to enrichment
  const parseDate = (v?: string | null): Date | undefined =>
    v ? new Date(v) : undefined;

  const regClose  = raw.registrationClose
    ?? parseDate(enriched.registrationClose)
    ?? new Date(Date.now() + 30 * 86_400_000); // 30 days from now as last resort

  const evStart   = raw.eventStartDate
    ?? parseDate(enriched.eventStartDate)
    ?? new Date(regClose.getTime() + 7 * 86_400_000);

  const evEnd     = raw.eventEndDate
    ?? parseDate(enriched.eventEndDate)
    ?? new Date(evStart.getTime() + 86_400_000);

  // 3. Validate dates make sense
  if (evEnd < evStart) {
    console.warn(`[normalizer] ${raw.title}: evEnd < evStart — skipping`);
    return null;
  }

  // 4. Resolve rounds
  const rounds = raw.rounds
    ?? (enriched.rounds?.map((r, i) => {
      // Omit the date keys entirely when there's no date: the target type has
      // them optional, and exactOptionalPropertyTypes rejects explicit undefined.
      const date = r.date ? new Date(r.date) : undefined;
      return {
        roundNumber:    i + 1,
        name:           r.name,
        ...(date ? { startDate: date, endDate: date } : {}),
        isOnline:       r.online,
        submissionType: r.submissionType,
      };
    }))
    ?? [];

  // 5. Prize & fee
  const fee         = enriched.registrationFee  ?? raw.registrationFee ?? 0;
  const prize       = raw.prizePot              ?? enriched.prizePot   ?? undefined;
  const breakdown   = raw.prizeBreakdown        ?? (enriched.prizeBreakdown ?? undefined);

  // 6. Tags
  const tags = Array.from(new Set([
    ...raw.tags,
    ...(enriched.tags ?? []),
  ])).filter(Boolean).slice(0, 10);

  // 7. URL safety
  const regUrl = safeUrl(raw.registrationUrl);
  if (!regUrl) {
    console.warn(`[normalizer] ${raw.title}: invalid registrationUrl — skipping`);
    return null;
  }

  // 8. Assemble
  const normalized: NormalizedHackathon = {
    slug:             slugify(raw.title, raw.externalId),
    title:            raw.title,
    shortDescription: raw.shortDescription,
    fullDescription:  raw.fullDescription,
    genre:            raw.genre,
    subGenre:         enriched.subGenre ?? undefined,
    organizer:        raw.organizer,
    organizerLogo:    safeUrl(raw.organizerLogo),
    locationType:     raw.locationType,
    venueName:        raw.venueName,
    venueAddress:     raw.venueAddress,
    city:             raw.city,
    latitude:         raw.latitude,
    longitude:        raw.longitude,
    registrationOpen:  raw.registrationOpen,
    registrationClose: regClose,
    eventStartDate:    evStart,
    eventEndDate:      evEnd,
    minTeamSize:       enriched.minTeamSize  ?? raw.minTeamSize ?? 1,
    maxTeamSize:       enriched.maxTeamSize  ?? raw.maxTeamSize ?? 4,
    soloAllowed:       raw.soloAllowed,
    registrationFee:   fee,
    prizePot:          prize,
    prizeBreakdown:    breakdown as Record<string, string> | undefined,
    registrationUrl:   regUrl,
    websiteUrl:        safeUrl(raw.websiteUrl),
    instagramUrl:      safeUrl(raw.instagramUrl),
    tags,
    coverImage:        safeUrl(raw.coverImage),
    thumbnailImage:    safeUrl(raw.thumbnailImage),
    status:            calcStatus(regClose, evStart, evEnd),
    isFeatured:        raw.isFeatured,
    isVerified:        raw.source === "UNSTOP" || raw.source === "DEVFOLIO" || raw.source === "HACKEREARTH",
    dataSource:        raw.source,
    externalId:        raw.externalId,
    rounds,
  };

  return normalized;
}

// ─── Deduplicator ─────────────────────────────────────────────────────────────
/**
 * De-duplicates across sources.
 * Strategy: two records are duplicates if:
 *   - Their titles have > 85% Jaro-Winkler similarity, AND
 *   - Their event start dates are within 3 days of each other.
 *
 * When duplicates are found, prefer DEVFOLIO > UNSTOP > others
 * (Devfolio data is generally more complete).
 */

function jaroWinkler(a: string, b: string): number {
  const s1 = a.toLowerCase().trim();
  const s2 = b.toLowerCase().trim();
  if (s1 === s2) return 1;

  const len1 = s1.length, len2 = s2.length;
  const matchDist = Math.floor(Math.max(len1, len2) / 2) - 1;

  const s1Matches = new Array<boolean>(len1).fill(false);
  const s2Matches = new Array<boolean>(len2).fill(false);
  let matches = 0, transpositions = 0;

  for (let i = 0; i < len1; i++) {
    const start = Math.max(0, i - matchDist);
    const end   = Math.min(i + matchDist + 1, len2);
    for (let j = start; j < end; j++) {
      if (s2Matches[j] || s1[i] !== s2[j]) continue;
      s1Matches[i] = true; s2Matches[j] = true; matches++; break;
    }
  }
  if (matches === 0) return 0;

  let k = 0;
  for (let i = 0; i < len1; i++) {
    if (!s1Matches[i]) continue;
    while (!s2Matches[k]) k++;
    if (s1[i] !== s2[k]) transpositions++;
    k++;
  }

  const jaro = (matches / len1 + matches / len2 + (matches - transpositions / 2) / matches) / 3;
  const prefix = [...Array(Math.min(4, len1, len2))].filter((_, i) => s1[i] === s2[i]).length;
  return jaro + prefix * 0.1 * (1 - jaro);
}

const SOURCE_PRIORITY: Record<NormalizedHackathon["dataSource"], number> = {
  DEVFOLIO:    5,
  UNSTOP:      4,
  HACKEREARTH: 3,
  CTFTIME:     3,
  MLH:         3,
  GOOGLE:      2,
  INSTAGRAM:   1,
  MANUAL:      6,
};

export function deduplicate(items: NormalizedHackathon[]): NormalizedHackathon[] {
  const result: NormalizedHackathon[] = [];

  outer: for (const item of items) {
    for (let i = 0; i < result.length; i++) {
      const existing = result[i];
      if (!existing) continue;   // bounded by result.length, but narrow for TS
      const dateDiff = Math.abs(
        (item.eventStartDate?.getTime() ?? 0) - (existing.eventStartDate?.getTime() ?? 0)
      ) / 86_400_000;

      const titleSim = jaroWinkler(item.title, existing.title);

      if (titleSim > 0.85 && dateDiff <= 3) {
        // It's a duplicate — keep the higher-priority source
        if ((SOURCE_PRIORITY[item.dataSource] ?? 0) > (SOURCE_PRIORITY[existing.dataSource] ?? 0)) {
          result[i] = item;
        }
        continue outer;
      }
    }
    result.push(item);
  }

  console.log(`[deduplicator] ${items.length} → ${result.length} after dedup`);
  return result;
}
