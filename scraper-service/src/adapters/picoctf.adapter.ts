/**
 * picoctf.adapter.ts
 * picoCTF is a single annual event (typically March), not a rolling
 * listings feed — there's no public "upcoming events" API to poll.
 * Unlike the other adapters, this one is a manually-maintained seasonal
 * entry that gets updated once a year when picoCTF announces new dates,
 * rather than something the 6-hour cron discovers automatically.
 *
 * We keep it as an "adapter" for architectural consistency (same
 * RawHackathonInput contract), but it returns a static, hand-verified
 * record instead of making a network call. Update PICOCTF_DATES below
 * each year when CMU announces the new edition.
 */

import type { RawHackathonInput as RHI } from "../pipeline/normalizer";

// ── Update these each year when picoCTF announces new dates ──────
const PICOCTF_DATES = {
  year:              2026,
  registrationOpens: "2026-01-15T00:00:00Z",
  eventStart:        "2026-03-13T00:00:00Z", // picoCTF is typically ~2 weeks long
  eventEnd:          "2026-03-27T23:59:59Z",
  officialUrl:       "https://picoctf.org/",
};

export async function fetchPicoCTF(): Promise<RHI[]> {
  console.log("[picoctf] Returning manually-maintained annual entry (no live API available)");

  const entry: RHI = {
    externalId:       `picoctf-${PICOCTF_DATES.year}`,
    source:            "MANUAL",
    title:             `picoCTF ${PICOCTF_DATES.year}`,
    shortDescription:  "Free beginner-friendly CTF by Carnegie Mellon University. Two weeks, open worldwide, no team size limit.",
    fullDescription:   `picoCTF is CMU's annual computer security education competition, built for beginners and students of all levels. Challenges span binary exploitation, cryptography, web security, reverse engineering, and forensics — with a built-in learning path so newcomers with zero security background can start solving problems on day one.

Fully online, fully free, no team size cap. Runs for approximately two weeks. High school and college students are the primary audience, but it's open to anyone.`,
    genre:             "CTF",
    subGenre:          "Jeopardy — Beginner Track",
    organizer:         "Carnegie Mellon University",
    locationType:      "ONLINE",
    city:              "OTHER", // fully online, no physical location
    registrationOpen:   new Date(PICOCTF_DATES.registrationOpens),
    registrationClose:  new Date(PICOCTF_DATES.eventStart),
    eventStartDate:     new Date(PICOCTF_DATES.eventStart),
    eventEndDate:        new Date(PICOCTF_DATES.eventEnd),
    minTeamSize:         1,
    maxTeamSize:         5,
    soloAllowed:         true,
    registrationFee:     0,
    registrationUrl:     PICOCTF_DATES.officialUrl,
    websiteUrl:          PICOCTF_DATES.officialUrl,
    tags: ["Cybersecurity", "Beginner Friendly", "Online", "Binary Exploitation", "Cryptography", "Web Security", "Forensics"],
    isFeatured:          true, // always feature — it's the highest-quality beginner CTF that exists
    rawText:             undefined,
  };

  return [entry];
}
