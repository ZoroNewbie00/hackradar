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
  const data = await res.json() as { data: { id: string } };
  return data.data.id;
}

async function waitForApifyRun(runId: string, timeoutMs = 180_000): Promise<string> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 5000));

    const res = await fetch(
      `${APIFY_BASE}/actor-runs/${runId}?token=${APIFY_TOKEN}`
    );
    const data = await res.json() as { data: { status: string; defaultDatasetId: string } };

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
  const raw = await res.json() as unknown[];

  return raw.flatMap(item => {
    const parsed = ApifyItemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

// ─── GPT enrichment (imported from normalizer module) ─────────────────────────

import OpenAI from "openai";

// Lazily constructed, same as in the normalizer: the SDK throws on a missing
// key, which would make this adapter impossible to import without one.
let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openaiClient) openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return openaiClient;
}

async function extractFromCaption(caption: string, college: { name: string; city: string }): Promise<Partial<RawHackathonInput> | null> {
  try {
    const completion = await getOpenAI().chat.completions.create({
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
  genre            "HACKATHON"|"IDEATHON"|"CASE_STUDY"|"DATATHON"|"DESIGN_SPRINT"|"BUILD_SPRINT"|"CODING_CONTEST"|"OPEN_INNOVATION"|"CTF"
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
