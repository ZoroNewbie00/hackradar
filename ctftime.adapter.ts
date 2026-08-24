/**
 * ctftime.adapter.ts
 * CTFtime.org has a genuine public JSON API — no auth required.
 * Docs: https://ctftime.org/api/
 *
 * Endpoint: GET /api/v1/events/?limit=N&start=<unix>&finish=<unix>
 * Returns upcoming CTF events worldwide. We filter for:
 *   1. Events explicitly marked onsite in Mumbai/Pune, OR
 *   2. Online events (which any Indian student can join — CTF is
 *      the one genre where "location" is mostly irrelevant, so we
 *      surface ALL online CTFs rather than geo-filtering them out)
 *
 * Rate limits: CTFtime asks for reasonable use — we cache the full
 * response for 6h (same as our scrape cycle) and never poll more
 * than once per cycle.
 */

import { z } from "zod";
import type { RawHackathonInput } from "../pipeline/normalizer";

const CTFTIME_API = "https://ctftime.org/api/v1/events/";

// ─── CTFtime response schema ───────────────────────────────────────────────────

const CTFTimeOrganizerSchema = z.object({
  id:   z.number(),
  name: z.string(),
});

const CTFTimeEventSchema = z.object({
  id:              z.number(),
  title:           z.string(),
  description:     z.string().optional().default(""),
  url:             z.string().url().optional(),          // event's own site
  ctftime_url:     z.string().url(),                       // always present — fallback link
  format:          z.enum(["jeopardy", "attack-defense", "mixed"]).optional(),
  format_id:       z.number().optional(),
  onsite:          z.boolean(),
  location:        z.string().optional().default(""),
  weight:          z.number().optional().default(0),       // CTFtime difficulty/prestige score
  participants:    z.number().optional().default(0),        // teams registered so far
  start:           z.string(),                                // ISO datetime
  finish:          z.string(),
  restrictions:    z.string().optional().default(""),        // "Open", "Student", "Invite only"
  organizers:      z.array(CTFTimeOrganizerSchema).optional().default([]),
  logo:            z.string().optional().default(""),
  is_votable_now:  z.boolean().optional(),
});

type CTFTimeEvent = z.infer<typeof CTFTimeEventSchema>;

// ─── Filters ────────────────────────────────────────────────────────────────────

const MH_KEYWORDS = ["mumbai", "pune", "navi mumbai", "maharashtra", "india"];

function isRelevant(ev: CTFTimeEvent): boolean {
  // Online CTFs are relevant to everyone regardless of organizer location —
  // student teams from Mumbai/Pune colleges compete in these constantly.
  if (!ev.onsite) return true;

  // Onsite CTFs only if actually happening in Maharashtra
  const loc = ev.location.toLowerCase();
  return MH_KEYWORDS.some(kw => loc.includes(kw));
}

// Only surface CTFs open to students / general public — skip invite-only
function isOpenEntry(ev: CTFTimeEvent): boolean {
  const r = ev.restrictions.toLowerCase();
  return !r.includes("invite") && !r.includes("closed");
}

function inferCity(ev: CTFTimeEvent): RawHackathonInput["city"] {
  if (!ev.onsite) return "OTHER"; // online — no physical city
  const loc = ev.location.toLowerCase();
  if (loc.includes("navi mumbai")) return "NAVI_MUMBAI";
  if (loc.includes("pune"))        return "PUNE";
  if (loc.includes("mumbai"))      return "MUMBAI";
  return "OTHER";
}

// CTFtime's "weight" score roughly maps to prestige/difficulty —
// surface it as a tag so students can gauge difficulty at a glance
function weightTag(weight: number): string {
  if (weight >= 80) return "Elite / High Difficulty";
  if (weight >= 40) return "Advanced";
  if (weight >= 15) return "Intermediate";
  return "Beginner Friendly";
}

// ─── Fetch ────────────────────────────────────────────────────────────────────

export async function fetchCTFTimeEvents(): Promise<RawHackathonInput[]> {
  console.log("[ctftime] Starting fetch...");

  // Window: next 90 days (CTF calendars move fast — no need for a wider net)
  const now    = Math.floor(Date.now() / 1000);
  const future = now + 90 * 86_400;

  const params = new URLSearchParams({
    limit:  "100",
    start:  String(now),
    finish: String(future),
  });

  let res: Response;
  try {
    res = await fetch(`${CTFTIME_API}?${params}`, {
      headers: {
        "User-Agent": "HackRadar/1.0 (+https://hackradar.in; contact@hackradar.in)",
        "Accept":     "application/json",
      },
      signal: AbortSignal.timeout(12_000),
    });
  } catch (err) {
    console.error("[ctftime] Network error:", err);
    return [];
  }

  if (!res.ok) {
    console.error(`[ctftime] HTTP ${res.status}`);
    return [];
  }

  const json: unknown = await res.json();
  if (!Array.isArray(json)) {
    console.error("[ctftime] Unexpected response shape");
    return [];
  }

  const events: CTFTimeEvent[] = [];
  for (const raw of json) {
    const parsed = CTFTimeEventSchema.safeParse(raw);
    if (parsed.success) events.push(parsed.data);
  }

  const relevant = events.filter(ev => isRelevant(ev) && isOpenEntry(ev));
  console.log(`[ctftime] ${events.length} total events, ${relevant.length} relevant (onsite MH + all online)`);

  return relevant.map(ev => {
    const isOnline = !ev.onsite;
    const organizerName = ev.organizers[0]?.name ?? "CTFtime Community";

    const raw: RawHackathonInput = {
      externalId:       String(ev.id),
      source:           "CTFTIME",
      title:            ev.title.trim(),
      shortDescription: ev.description.trim().slice(0, 200).replace(/\n/g, " ")
        || `${ev.format ?? "Jeopardy"}-style CTF · ${weightTag(ev.weight)}`,
      fullDescription:  ev.description.trim() || `A ${ev.format ?? "jeopardy"}-style Capture The Flag competition hosted by ${organizerName}. Weight score: ${ev.weight} (${weightTag(ev.weight)}).`,
      genre:            "CTF",
      subGenre:         ev.format
        ? ev.format.charAt(0).toUpperCase() + ev.format.slice(1)
        : "Jeopardy",
      organizer:        organizerName,
      locationType:     isOnline ? "ONLINE" : "OFFLINE",
      venueName:        isOnline ? undefined : ev.location,
      city:             inferCity(ev),
      registrationOpen:  new Date(), // CTFtime doesn't expose a separate "registration opens" date — event start doubles as it
      registrationClose: new Date(ev.start), // registration effectively closes at CTF start
      eventStartDate:    new Date(ev.start),
      eventEndDate:      new Date(ev.finish),
      minTeamSize:       1,
      maxTeamSize:       ev.format === "attack-defense" ? 8 : 4, // A/D CTFs typically allow larger teams
      soloAllowed:       true,
      registrationFee:   0, // CTFtime events are virtually always free to enter
      registrationUrl:   ev.url || ev.ctftime_url,
      websiteUrl:        ev.ctftime_url,
      tags: [
        "Cybersecurity",
        weightTag(ev.weight),
        ...(ev.format ? [ev.format] : []),
        ...(isOnline ? ["Online"] : []),
      ],
      thumbnailImage:    ev.logo || undefined,
      isFeatured:        ev.weight >= 60, // feature high-prestige CTFs automatically
      rawText:           JSON.stringify(ev),
    };
    return raw;
  });
}

