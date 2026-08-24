/**
 * lib/utils.ts
 * Shared utility functions used across the HackRadar frontend and API.
 * Pure functions only — no side effects, no imports from app code.
 */

import { format, formatDistanceToNow, isPast, differenceInDays } from "date-fns";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// ─── Tailwind class merging ────────────────────────────────────────────────────

/**
 * cn() — merge Tailwind classes safely, resolving conflicts.
 * Identical to shadcn/ui's cn utility.
 *
 * @example cn("px-4 py-2", condition && "bg-blue-500", "px-6") → "py-2 bg-blue-500 px-6"
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// ─── Date formatting ───────────────────────────────────────────────────────────

/**
 * formatEventDate
 * "15 Aug" or "15–16 Aug" or "31 Jul – 2 Aug" for multi-day events.
 */
export function formatEventDate(start: Date | string, end: Date | string): string {
  const s = typeof start === "string" ? new Date(start) : start;
  const e = typeof end   === "string" ? new Date(end)   : end;

  const sameDay   = s.toDateString() === e.toDateString();
  const sameMonth = s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear();

  if (sameDay)   return format(s, "d MMM yyyy");
  if (sameMonth) return `${format(s, "d")}–${format(e, "d MMM yyyy")}`;
  return `${format(s, "d MMM")} – ${format(e, "d MMM yyyy")}`;
}

/**
 * formatRegClose
 * "Closes 15 Aug" or "Closed" or "Closes in 3 days"
 */
export function formatRegClose(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isPast(d)) return "Registration closed";
  const days = differenceInDays(d, new Date());
  if (days === 0) return "Closes today";
  if (days === 1) return "Closes tomorrow";
  if (days <= 7)  return `Closes in ${days} days`;
  return `Closes ${format(d, "d MMM")}`;
}

/**
 * formatRelativeTime
 * "2 days ago", "in 3 months" — for last-scraped timestamps.
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

/**
 * formatFullDate
 * "Saturday, 15 August 2026" — for detail page hero.
 */
export function formatFullDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "EEEE, d MMMM yyyy");
}

/**
 * formatShortDate
 * "15 Aug" — for compact list views and calendar.
 */
export function formatShortDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "d MMM");
}

// ─── Prize / fee formatting ────────────────────────────────────────────────────

/**
 * formatINR
 * Formats a number as Indian Rupee with lakh/crore shorthand.
 *
 * @example formatINR(100000) → "₹1L"
 * @example formatINR(50000)  → "₹50K"
 * @example formatINR(1500)   → "₹1,500"
 */
export function formatINR(amount: number): string {
  if (amount >= 10_00_000) return `₹${(amount / 10_00_000).toFixed(1).replace(/\.0$/, "")}Cr`;
  if (amount >= 1_00_000)  return `₹${(amount / 1_00_000 ).toFixed(1).replace(/\.0$/, "")}L`;
  if (amount >= 1_000)     return `₹${(amount / 1_000    ).toFixed(0)}K`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

/**
 * formatFee
 * "Free" | "₹200" | "₹500"
 */
export function formatFee(fee: number): string {
  return fee === 0 ? "Free" : `₹${fee.toLocaleString("en-IN")}`;
}

/**
 * parsePrizeAmount
 * Extracts the numeric value from a formatted prize string like "₹1,00,000".
 * Used for sorting by prize value.
 */
export function parsePrizeAmount(prizePot: string | null | undefined): number {
  if (!prizePot) return 0;
  const cleaned = prizePot.replace(/[₹,\s]/g, "");
  const num     = parseInt(cleaned, 10);
  return isNaN(num) ? 0 : num;
}

// ─── Team size formatting ──────────────────────────────────────────────────────

/**
 * formatTeamSize
 * "Solo or 2–4 members" | "2–4 members" | "3–5 members"
 */
export function formatTeamSize(min: number, max: number, solo: boolean): string {
  if (solo && min === 1) return max === 1 ? "Solo only" : `Solo or up to ${max}`;
  if (min === max)       return `${min} members`;
  return `${min}–${max} members`;
}

// ─── Status utilities ──────────────────────────────────────────────────────────

type HackathonStatus =
  | "UPCOMING" | "REGISTRATION_OPEN" | "REGISTRATION_CLOSING_SOON"
  | "ONGOING" | "RESULTS_PENDING" | "CLOSED" | "CANCELLED";

/**
 * isRegistrationOpen
 * Returns true if the user can currently register.
 */
export function isRegistrationOpen(status: HackathonStatus): boolean {
  return status === "REGISTRATION_OPEN" || status === "REGISTRATION_CLOSING_SOON";
}

/**
 * isActive
 * Returns true if the event is relevant (not closed/cancelled).
 */
export function isActive(status: HackathonStatus): boolean {
  return !["CLOSED", "CANCELLED"].includes(status);
}

/**
 * statusPriority
 * Numeric priority for sorting — lower = more urgent.
 */
export const STATUS_PRIORITY: Record<HackathonStatus, number> = {
  REGISTRATION_CLOSING_SOON: 0,
  REGISTRATION_OPEN:         1,
  ONGOING:                   2,
  UPCOMING:                  3,
  RESULTS_PENDING:           4,
  CLOSED:                    5,
  CANCELLED:                 6,
};

// ─── Slug utilities ────────────────────────────────────────────────────────────

/**
 * slugify
 * Converts a title to a URL-safe slug.
 * @example slugify("HackSPIT 2026") → "hackspit-2026"
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

/**
 * collegeSlug
 * Converts a college shortName to a URL slug.
 * @example collegeSlug("SIES GST") → "sies-gst"
 */
export function collegeSlug(shortName: string): string {
  return shortName.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

// ─── URL utilities ─────────────────────────────────────────────────────────────

/**
 * safeExternalUrl
 * Validates that a URL is safe to use as an href (no javascript: schemes etc).
 * Returns undefined if the URL is invalid or unsafe.
 */
export function safeExternalUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:") return url;
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * getHackathonShareUrl
 * Canonical URL for a hackathon detail page.
 */
export function getHackathonShareUrl(slug: string): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://hackradar.in";
  return `${base}/hackathons/${slug}`;
}

// ─── ICS calendar generation ───────────────────────────────────────────────────

/**
 * generateICS
 * Generates an .ics calendar file string for a hackathon event.
 * Can be downloaded and imported into Google Calendar, Apple Calendar, Outlook.
 */
export function generateICS(params: {
  title:            string;
  description:      string;
  location?:        string;
  startDate:        Date;
  endDate:          Date;
  url:              string;
  organizerName:    string;
}): string {
  const fmtICS = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const escape = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

  const uid = `${Date.now()}-${Math.random().toString(36).slice(2)}@hackradar.in`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HackRadar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${fmtICS(new Date())}`,
    `DTSTART:${fmtICS(params.startDate)}`,
    `DTEND:${fmtICS(params.endDate)}`,
    `SUMMARY:${escape(params.title)}`,
    `DESCRIPTION:${escape(params.description + "\n\nRegister: " + params.url)}`,
    ...(params.location ? [`LOCATION:${escape(params.location)}`] : []),
    `URL:${params.url}`,
    `ORGANIZER;CN=${escape(params.organizerName)}:mailto:noreply@hackradar.in`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/**
 * downloadICS
 * Triggers a browser download of an .ics calendar file.
 * Call this in a client component onClick handler.
 */
export function downloadICS(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href     = url;
  link.download = `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ─── Search utilities ──────────────────────────────────────────────────────────

/**
 * buildSearchUrl
 * Constructs a /search URL with query and optional genre filter.
 */
export function buildSearchUrl(q: string, genre?: string): string {
  const params = new URLSearchParams({ q });
  if (genre) params.set("genre", genre);
  return `/search?${params.toString()}`;
}

/**
 * highlightMatch
 * Wraps matching text segments with a <mark> tag for search result highlighting.
 * Safe — escapes HTML before wrapping.
 */
export function highlightMatch(text: string, query: string): string {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex   = new RegExp(`(${escaped})`, "gi");
  return text.replace(/<[^>]*>/g, "").replace(regex, "<mark>$1</mark>");
}

// ─── Array / object utilities ──────────────────────────────────────────────────

/**
 * groupBy
 * Groups an array of objects by a key.
 * @example groupBy(hacks, h => h.city)
 */
export function groupBy<T, K extends string | number | symbol>(
  arr:   T[],
  keyFn: (item: T) => K,
): Record<K, T[]> {
  return arr.reduce((acc, item) => {
    const key = keyFn(item);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as Record<K, T[]>);
}

/**
 * uniqueBy
 * Removes duplicates from an array based on a key function.
 */
export function uniqueBy<T>(arr: T[], keyFn: (item: T) => unknown): T[] {
  const seen = new Set();
  return arr.filter(item => {
    const k = keyFn(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * clamp
 * Restricts a number to [min, max] inclusive.
 */
export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * sleep
 * Promise-based delay. Used in scraper adapters for rate limiting.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ─── City / genre label helpers ───────────────────────────────────────────────

export const CITY_LABELS: Record<string, string> = {
  MUMBAI:      "Mumbai",
  NAVI_MUMBAI: "Navi Mumbai",
  PUNE:        "Pune",
  DELHI:       "Delhi NCR",
  NATIONAL:    "National",
  OTHER:       "Other",
};

export const GENRE_LABELS: Record<string, string> = {
  HACKATHON:       "Hackathon",
  IDEATHON:        "Ideathon",
  CASE_STUDY:      "Case Study",
  DATATHON:        "Datathon",
  DESIGN_SPRINT:   "Design Sprint",
  BUILD_SPRINT:    "Build Sprint",
  CODING_CONTEST:  "Coding Contest",
  OPEN_INNOVATION: "Open Innovation",
  CTF:             "CTF",
};

export const GENRE_COLORS: Record<string, string> = {
  HACKATHON:       "#00D4FF",
  IDEATHON:        "#7B2FBE",
  CASE_STUDY:      "#F59E0B",
  DATATHON:        "#00E676",
  DESIGN_SPRINT:   "#FF6B9D",
  BUILD_SPRINT:    "#FF6B35",
  CODING_CONTEST:  "#4299E1",
  OPEN_INNOVATION: "#38B2AC",
  CTF:             "#EF4444",
};

export const STATUS_LABELS: Record<string, string> = {
  UPCOMING:                  "Upcoming",
  REGISTRATION_OPEN:         "Open",
  REGISTRATION_CLOSING_SOON: "Closing Soon",
  ONGOING:                   "Live",
  RESULTS_PENDING:           "Results Pending",
  CLOSED:                    "Closed",
  CANCELLED:                 "Cancelled",
};

export const STATUS_COLORS: Record<string, string> = {
  UPCOMING:                  "#6B7A99",
  REGISTRATION_OPEN:         "#00E676",
  REGISTRATION_CLOSING_SOON: "#FF6B35",
  ONGOING:                   "#00D4FF",
  RESULTS_PENDING:           "#7B2FBE",
  CLOSED:                    "#3D4466",
  CANCELLED:                 "#FF4444",
};
