/**
 * instagram.adapter.ts
 * Fetches hackathon announcements from Mumbai/Pune college Instagram accounts
 * using the Apify Instagram Scraper actor.
 *
 * Flow:
 *   1. Trigger Apify actor with seed college handles
 *   2. Wait for run to complete (webhook or polling)
 *   3. Fetch results from Apify dataset
 *   4. Filter posts containing hackathon-related keywords
 *   5. Feed caption text to enricher (GPT-4o-mini) to extract structured data
 *   6. Return RawHackathonInput[] for the normalizer pipeline
 */

import { z } from "zod";
import type { RawHackathonInput } from "../pipeline/normalizer";

// ─── Apify API ────────────────────────────────────────────────────────────────

const APIFY_TOKEN   = process.env.APIFY_TOKEN!;
const APIFY_ACTOR   = "apify/instagram-scraper";
const APIFY_BASE    = "https://api.apify.com/v2";

// ─── Seed college handles ─────────────────────────────────────────────────────

const COLLEGE_HANDLES = [
  // Mumbai South
  { handle:"vjti_mumbai",       name:"VJTI",             city:"MUMBAI"    },
  { handle:"nmims_mumbai",      name:"NMIMS Mumbai",     city:"MUMBAI"    },
  // Mumbai Suburban
  { handle:"spit_mumbai",       name:"SPIT",             city:"MUMBAI" },
  { handle:"djsce_mumbai",      name:"DJSCE",            city:"MUMBAI" },
  { handle:"kjsieit",           name:"KJ Somaiya SIEIT", city:"MUMBAI" },
  { handle:"tsecofficial",      name:"TSEC",             city:"MUMBAI" },
  { handle:"spit.ecell",        name:"SPIT E-Cell",      city:"MUMBAI" },
  { handle:"djsce.ecell",       name:"DJSCE E-Cell",     city:"MUMBAI" },
  { handle:"thapar_mumbai",     name:"Thapar Mumbai",    city:"MUMBAI" },
  // Navi Mumbai
  { handle:"siesgst",           name:"SIES GST",         city:"NAVI_MUMBAI"     },
  { handle:"piit_college",      name:"PIIT Panvel",      city:"NAVI_MUMBAI"     },
  // Pune
  { handle:"coep_pune",         name:"COEP",             city:"PUNE"            },
  { handle:"mitwpu",            name:"MIT WPU",          city:"PUNE"            },
  { handle:"siuofficial",       name:"SIU",              city:"PUNE"            },
  { handle:"vitpune",           name:"VIT Pune",         city:"PUNE"            },
  { handle:"pictpune",          name:"PICT",             city:"PUNE"            },
  { handle:"sit_pune",          name:"SIT Pune",         city:"PUNE"            },
  { handle:"cumminscollege",    name:"Cummins College",  city:"PUNE"            },
  { handle:"vpcoe_college",     name:"VPCOE",            city:"PUNE"            },
  { handle:"pccoe_pune",        name:"PCCOE",            city:"PUNE"            },
];

// Keywords that indicate a hackathon-related post
const HACK_KEYWORDS = [
  "hackathon","ideathon","datathon","case study","build sprint",
  "coding contest","design sprint","hacking","hack fest","hackfest",
  "registrations open","register now","₹","prize","winners","team of",
  "slot filling","applications open","participate","join us","last date",
];

function isHackathonPost(caption: string): boolean {
  const lower = caption.toLowerCase();
  return HACK_KEYWORDS.some(kw => lower.includes(kw));
}

// ─── Apify response schemas ───────────────────────────────────────────────────

const ApifyItemSchema = z.object({
  id:          z.string(),
  shortCode:   z.string().optional(),
  caption:     z.string().optional().nullable(),
  timestamp:   z.string().optional(),
  url:         z.string().url().optional(),
  ownerUsername: z.string().optional(),
  likesCount:  z.number().optional(),
  commentsCount:z.number().optional(),
});

type ApifyItem = z.infer<typeof ApifyItemSchema>;

// ─── Apify API helpers ────────────────────────────────────────────────────────

async function triggerApifyRun(handles: string[]): Promise<string> {
  const urls = handles.map(h => `https://www.instagram.com/${h}/`);

  const res = await fetch(
    `${APIFY_BASE}/acts/${APIFY_ACTOR}/runs?token=${APIFY_TOKEN}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        directUrls:            urls,
        resultsType:           "posts",
        resultsLimit:          20,         // last 20 posts per handle
        addParentData:         false,
        scrapePostsUntilDate:  new Date(Date.now() - 30 * 86_400_000).toISOString(), // last 30 days
      }),
    }
  );

  if (!res.ok) throw new Error(`Apify trigger failed: HTTP ${res.status}`);
  const data: { data: { id: string } } = await res.json();
  return data.data.id;
}

async function waitForApifyRun(runId: string, timeoutMs = 180_000): Promise<string> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 5000));

    const res = await fetch(
      `${APIFY_BASE}/actor-runs/${runId}?token=${APIFY_TOKEN}`
    );
    const data: { data: { status: string; defaultDatasetId: string } } = await res.json();

    if (data.data.status === "SUCCEEDED") return data.data.defaultDatasetId;
    if (["FAILED","ABORTED","TIMED-OUT"].includes(data.data.status)) {
      throw new Error(`Apify run ${runId} ended with status ${data.data.status}`);
    }
  }
  throw new Error(`Apify run ${runId} timed out after ${timeoutMs}ms`);
}

async function fetchApifyDataset(datasetId: string): Promise<ApifyItem[]> {
  const res = await fetch(
    `${APIFY_BASE}/datasets/${datasetId}/items?token=${APIFY_TOKEN}&limit=5000`
  );
  if (!res.ok) throw new Error(`Apify dataset fetch failed: HTTP ${res.status}`);
  const raw: unknown[] = await res.json();

  return raw.flatMap(item => {
    const parsed = ApifyItemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

// ─── GPT enrichment (imported from normalizer module) ─────────────────────────

import OpenAI from "openai";
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function extractFromCaption(caption: string, college: { name: string; city: string }): Promise<Partial<RawHackathonInput> | null> {
  try {
    const completion = await openai.chat.completions.create({
      model:           "gpt-4o-mini",
      max_tokens:      500,
      temperature:     0,
      response_format: { type: "json_object" },
      messages: [
        {
          role:    "system",
          content: `You extract structured hackathon/ideathon event data from Instagram captions posted by Indian college accounts.
Return a JSON object (null values for anything you cannot confidently extract):
  title            string
  genre            "HACKATHON"|"IDEATHON"|"CASE_STUDY"|"DATATHON"|"DESIGN_SPRINT"|"BUILD_SPRINT"|"CODING_CONTEST"|"OPEN_INNOVATION"
  subGenre         string|null
  registrationFee  number (INR, 0 if free, null if unknown)
  prizePot         string|null  ("₹50,000" format)
  registrationClose string|null (ISO date, best guess from context like "last date: 15th March")
  eventStartDate   string|null  (ISO date)
  eventEndDate     string|null  (ISO date)
  minTeamSize      number|null
  maxTeamSize      number|null
  registrationUrl  string|null  (if mentioned in caption)
  tags             string[]
  
Today's year is ${new Date().getFullYear()}. For dates without a year, assume the nearest future occurrence.
If this is NOT a hackathon/ideathon/competition announcement, return { "notAnEvent": true }.`,
        },
        {
          role:    "user",
          content: `College: ${college.name} (${college.city})\n\nCaption:\n${caption.slice(0, 2000)}`,
        },
      ],
    });

    const text = completion.choices[0]?.message.content ?? "{}";
    const parsed = JSON.parse(text);

    if (parsed.notAnEvent) return null;
    return parsed as Partial<RawHackathonInput>;
  } catch (err) {
    console.warn("[instagram] GPT extraction failed:", err);
    return null;
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function fetchInstagramHackathons(): Promise<RawHackathonInput[]> {
  console.log(`[instagram] Starting Apify run for ${COLLEGE_HANDLES.length} handles...`);

  const handles   = COLLEGE_HANDLES.map(c => c.handle);
  const handleMap = new Map(COLLEGE_HANDLES.map(c => [c.handle, c]));

  let runId: string;
  try {
    runId = await triggerApifyRun(handles);
    console.log(`[instagram] Apify run started: ${runId}`);
  } catch (err) {
    console.error("[instagram] Failed to start Apify run:", err);
    return [];
  }

  let datasetId: string;
  try {
    datasetId = await waitForApifyRun(runId);
    console.log(`[instagram] Run complete. Dataset: ${datasetId}`);
  } catch (err) {
    console.error("[instagram] Apify run failed:", err);
    return [];
  }

  const items = await fetchApifyDataset(datasetId);
  console.log(`[instagram] Fetched ${items.length} posts`);

  const results: RawHackathonInput[] = [];

  for (const item of items) {
    const caption = item.caption ?? "";
    if (!isHackathonPost(caption)) continue;

    const username = item.ownerUsername ?? "";
    const college  = handleMap.get(username) ?? { name:"Unknown College", city:"OTHER" };

    // Throttle GPT calls — 1 per 600ms
    await new Promise(r => setTimeout(r, 600));

    const extracted = await extractFromCaption(caption, college);
    if (!extracted || !extracted.title) continue;

    const raw: RawHackathonInput = {
      externalId:       item.id,
      source:           "INSTAGRAM",
      title:            extracted.title ?? `Event by ${college.name}`,
      shortDescription: caption.slice(0, 200).replace(/\n/g, " "),
      fullDescription:  caption,
      genre:            extracted.genre ?? "HACKATHON",
      subGenre:         extracted.subGenre ?? undefined,
      organizer:        college.name,
      locationType:     "OFFLINE",
      city:             college.city as RawHackathonInput["city"],
      registrationOpen: new Date(),
      registrationClose:extracted.registrationClose ? new Date(extracted.registrationClose) : undefined,
      eventStartDate:   extracted.eventStartDate    ? new Date(extracted.eventStartDate)    : undefined,
      eventEndDate:     extracted.eventEndDate      ? new Date(extracted.eventEndDate)      : undefined,
      minTeamSize:      extracted.minTeamSize  ?? 2,
      maxTeamSize:      extracted.maxTeamSize  ?? 4,
      soloAllowed:      false,
      registrationFee:  extracted.registrationFee ?? 0,
      prizePot:         extracted.prizePot ?? undefined,
      registrationUrl:  extracted.registrationUrl
        ?? `https://www.instagram.com/p/${item.shortCode}/`,
      instagramUrl:     `https://www.instagram.com/p/${item.shortCode}/`,
      tags:             extracted.tags ?? [],
      isFeatured:       false,
      rawText:          caption,
    };

    results.push(raw);
    console.log(`[instagram] ✓ ${raw.title} (${college.name})`);
  }

  console.log(`[instagram] Done. ${results.length} hackathon posts extracted.`);
  return results;
}


// ════════════════════════════════════════════════════════════════
// /api/notify/route.ts
// POST — subscribe to email notifications for a hackathon
// ════════════════════════════════════════════════════════════════

/**
 * Flow:
 *   1. Validate hackathonId + email
 *   2. Check hackathon exists
 *   3. Upsert Notification record (unique on hackathonId + email)
 *   4. Send confirmation email via Resend
 *   5. Return 201
 *
 * Resend sends the actual reminder emails via a separate daily cron
 * that checks for notifications where sentAt IS NULL and
 * hackathon.registrationClose is within 3 days.
 */

import { NextRequest as NR, NextResponse as NRE } from "next/server";
import { Resend } from "resend";
import { z as zz } from "zod";

const resend = new Resend(process.env.RESEND_API_KEY!);

const NotifySchema = zz.object({
  hackathonId: zz.string().min(1).max(64),
  email:       zz.string().email().max(254),
});

export async function POST(req: NR): Promise<NRE> {
  const body: unknown = await req.json().catch(() => null);
  const parsed = NotifySchema.safeParse(body);

  if (!parsed.success) {
    return NRE.json({ error: "Invalid request" }, { status: 400 });
  }

  const { hackathonId, email } = parsed.data;

  // Lazy import to avoid circular deps
  const { prisma: db } = await import("@/lib/prisma");

  const hackathon = await db.hackathon.findUnique({
    where:  { id: hackathonId },
    select: { id:true, title:true, registrationClose:true, registrationUrl:true, city:true },
  });

  if (!hackathon) {
    return NRE.json({ error: "Hackathon not found" }, { status: 404 });
  }

  // Upsert (idempotent — re-subscribing is fine)
  await db.notification.upsert({
    where:  { hackathonId_email: { hackathonId, email } },
    create: { hackathonId, email },
    update: {}, // no-op if already subscribed
  });

  // Send confirmation email
  const closingDate = hackathon.registrationClose.toLocaleDateString("en-IN", {
    day:"numeric", month:"long", year:"numeric",
  });

  await resend.emails.send({
    from:    "HackRadar <alerts@hackradar.in>",
    to:      [email],
    subject: `✅ You're subscribed: ${hackathon.title}`,
    html:    `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="background:#050508;color:#F0F4FF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:0;padding:40px 20px;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:28px;font-weight:800;color:#F0F4FF;letter-spacing:-0.03em;">
        Hack<span style="color:#00D4FF">Radar</span>
      </span>
    </div>
    <div style="background:#0A0B12;border:1px solid #1C1E2E;border-radius:8px;padding:32px;">
      <h1 style="font-size:20px;font-weight:700;margin:0 0 16px;color:#F0F4FF;">You're subscribed 🎯</h1>
      <p style="color:#6B7A99;font-size:14px;line-height:1.7;margin:0 0 24px;">
        We'll send you a reminder 48 hours before <strong style="color:#F0F4FF">${hackathon.title}</strong> 
        closes registrations on <strong style="color:#00D4FF">${closingDate}</strong>.
      </p>
      <a href="${hackathon.registrationUrl}" 
         style="display:inline-block;background:rgba(0,212,255,0.1);border:1px solid rgba(0,212,255,0.4);color:#00D4FF;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:700;font-size:14px;">
        Register Now →
      </a>
    </div>
    <p style="text-align:center;font-size:11px;color:#3D4466;margin-top:24px;">
      HackRadar · Mumbai & Pune · 
      <a href="https://hackradar.in/unsubscribe?email=${encodeURIComponent(email)}&id=${hackathonId}" style="color:#3D4466;">
        Unsubscribe
      </a>
    </p>
  </div>
</body>
</html>`,
  });

  return NRE.json({ ok: true, subscribed: true }, { status: 201 });
}


// ════════════════════════════════════════════════════════════════
// /api/notify/send-reminders/route.ts
// POST — Vercel Cron (daily 9 AM IST) — sends 48-hour reminders
// ════════════════════════════════════════════════════════════════

export async function sendReminders_POST(req: NR): Promise<NRE> {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NRE.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma: db } = await import("@/lib/prisma");
  const resendClient   = new Resend(process.env.RESEND_API_KEY!);

  const in48h  = new Date(Date.now() + 48 * 3600_000);
  const in24h  = new Date(Date.now() + 24 * 3600_000);

  // Find unsent notifications for hackathons closing in 24–48 hours
  const pending = await db.notification.findMany({
    where: {
      sentAt:    null,
      hackathon: {
        registrationClose: { gte: in24h, lte: in48h },
        status:            { notIn: ["CLOSED","CANCELLED"] },
      },
    },
    include: {
      hackathon: {
        select: { title:true, registrationClose:true, registrationUrl:true, slug:true },
      },
    },
    take: 100, // max 100 per cron run to stay within Resend limits
  });

  let sent = 0;
  for (const notif of pending) {
    const { hackathon } = notif;
    const closingDate = hackathon.registrationClose.toLocaleDateString("en-IN", {
      day:"numeric", month:"long",
    });

    try {
      await resendClient.emails.send({
        from:    "HackRadar <alerts@hackradar.in>",
        to:      [notif.email],
        subject: `⚠️ Closing Soon: ${hackathon.title} — Registrations end ${closingDate}`,
        html:    `
<!DOCTYPE html>
<html>
<body style="background:#050508;color:#F0F4FF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:0;padding:40px 20px;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;">Hack<span style="color:#00D4FF">Radar</span></span>
    </div>
    <div style="background:#0A0B12;border:1px solid rgba(255,107,53,0.4);border-radius:8px;padding:32px;">
      <div style="color:#FF6B35;font-size:12px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:12px;">⚠️ Registration Closing Soon</div>
      <h1 style="font-size:22px;font-weight:700;margin:0 0 12px;color:#F0F4FF;">${hackathon.title}</h1>
      <p style="color:#6B7A99;font-size:14px;margin:0 0 24px;">
        Registrations close on <strong style="color:#FF6B35">${closingDate}</strong>. Don't miss your spot.
      </p>
      <a href="${hackathon.registrationUrl}"
         style="display:inline-block;background:rgba(255,107,53,0.1);border:1px solid rgba(255,107,53,0.4);color:#FF6B35;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:700;font-size:14px;">
        Register Before It Closes →
      </a>
    </div>
    <p style="text-align:center;font-size:11px;color:#3D4466;margin-top:24px;">
      <a href="https://hackradar.in/hackathons/${hackathon.slug}" style="color:#3D4466;">View on HackRadar</a> · 
      <a href="https://hackradar.in/unsubscribe?email=${encodeURIComponent(notif.email)}&id=${notif.hackathonId}" style="color:#3D4466;">Unsubscribe</a>
    </p>
  </div>
</body>
</html>`,
      });

      await db.notification.update({
        where: { id: notif.id },
        data:  { sentAt: new Date() },
      });
      sent++;
    } catch (err) {
      console.error(`[notify] Failed to send to ${notif.email}:`, err);
    }
  }

  return NRE.json({ ok: true, sent, total: pending.length });
}
