/**
 * cron.ts
 * The scraper service entry point.
 * Runs every 6 hours via node-cron on Railway.
 *
 * Full pipeline:
 *   Adapters (Unstop + Devfolio + HackerEarth)
 *     → normalize + enrich
 *     → deduplicate
 *     → upsert to Supabase (Prisma)
 *     → sync Meilisearch index
 *     → invalidate Redis cache
 *     → log to Axiom
 */

import cron from "node-cron";
import { PrismaClient }  from "@prisma/client";
import { MeiliSearch }   from "meilisearch";
import { Ratelimit }     from "@upstash/ratelimit";
import { Redis }         from "@upstash/redis";
import { Axiom }         from "@axiomhq/js";   // named export, not default

import { fetchUnstopHackathons }    from "../adapters/unstop.adapter";
import { fetchDevfolioHackathons }  from "../adapters/devfolio.adapter";
import { fetchCTFTimeEvents }       from "../adapters/ctftime.adapter";
import { fetchPicoCTF }             from "../adapters/picoctf.adapter";
import { normalizeAndEnrich, deduplicate, type NormalizedHackathon } from "../pipeline/normalizer";

// ─── Clients ──────────────────────────────────────────────────────────────────

const prisma = new PrismaClient({ log: ["error"] });

const meili = new MeiliSearch({
  host:   process.env.MEILISEARCH_HOST!,
  apiKey: process.env.MEILISEARCH_API_KEY!,
});

const redis = new Redis({
  url:   process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const axiom = new Axiom({ token: process.env.AXIOM_TOKEN! });

// ─── DB Upsert ────────────────────────────────────────────────────────────────

async function upsertHackathon(h: NormalizedHackathon): Promise<{ id: string; created: boolean }> {
  // upsert on (dataSource + externalId) uniqueness
  const existing = h.externalId
    ? await prisma.hackathon.findFirst({
        where: { dataSource: h.dataSource, externalId: h.externalId },
        select: { id: true, slug: true },
      })
    : null;

  if (existing) {
    await prisma.hackathon.update({
      where: { id: existing.id },
      data: {
        title:             h.title,
        shortDescription:  h.shortDescription,
        fullDescription:   h.fullDescription,
        genre:             h.genre,
        subGenre:          h.subGenre,
        organizer:         h.organizer,
        organizerLogo:     h.organizerLogo,
        locationType:      h.locationType,
        venueName:         h.venueName,
        venueAddress:      h.venueAddress,
        city:              h.city,
        latitude:          h.latitude,
        longitude:         h.longitude,
        registrationOpen:  h.registrationOpen,
        registrationClose: h.registrationClose,
        eventStartDate:    h.eventStartDate,
        eventEndDate:      h.eventEndDate,
        minTeamSize:       h.minTeamSize,
        maxTeamSize:       h.maxTeamSize,
        soloAllowed:       h.soloAllowed,
        registrationFee:   h.registrationFee,
        prizePot:          h.prizePot,
        prizeBreakdown:    h.prizeBreakdown,
        registrationUrl:   h.registrationUrl,
        websiteUrl:        h.websiteUrl,
        instagramUrl:      h.instagramUrl,
        tags:              h.tags,
        coverImage:        h.coverImage,
        thumbnailImage:    h.thumbnailImage,
        status:            h.status,
        isFeatured:        h.isFeatured,
        isVerified:        h.isVerified,
        lastSyncedAt:      new Date(),
        rounds: {
          deleteMany: {},
          create:     h.rounds,
        },
      },
    });
    return { id: existing.id, created: false };
  }

  // New record — ensure slug uniqueness
  let slug    = h.slug;
  let attempt = 0;
  while (await prisma.hackathon.findUnique({ where: { slug } })) {
    attempt++;
    slug = `${h.slug}-${attempt}`;
  }

  const created = await prisma.hackathon.create({
    data: {
      slug,
      title:             h.title,
      shortDescription:  h.shortDescription,
      fullDescription:   h.fullDescription,
      genre:             h.genre,
      subGenre:          h.subGenre,
      organizer:         h.organizer,
      organizerLogo:     h.organizerLogo,
      locationType:      h.locationType,
      venueName:         h.venueName,
      venueAddress:      h.venueAddress,
      city:              h.city,
      latitude:          h.latitude,
      longitude:         h.longitude,
      registrationOpen:  h.registrationOpen,
      registrationClose: h.registrationClose,
      eventStartDate:    h.eventStartDate,
      eventEndDate:      h.eventEndDate,
      minTeamSize:       h.minTeamSize,
      maxTeamSize:       h.maxTeamSize,
      soloAllowed:       h.soloAllowed,
      registrationFee:   h.registrationFee,
      prizePot:          h.prizePot,
      prizeBreakdown:    h.prizeBreakdown,
      registrationUrl:   h.registrationUrl,
      websiteUrl:        h.websiteUrl,
      instagramUrl:      h.instagramUrl,
      tags:              h.tags,
      coverImage:        h.coverImage,
      thumbnailImage:    h.thumbnailImage,
      status:            h.status,
      isFeatured:        h.isFeatured,
      isVerified:        h.isVerified,
      dataSource:        h.dataSource,
      externalId:        h.externalId,
      lastSyncedAt:      new Date(),
      rounds:            { create: h.rounds },
    },
  });
  return { id: created.id, created: true };
}

// ─── Meilisearch sync ─────────────────────────────────────────────────────────
/**
 * We index a trimmed doc into Meilisearch — not the full DB record.
 * The search index is optimized for instant multi-field search
 * with typo tolerance and faceted filtering.
 */

interface MeiliDoc {
  id:               string;
  slug:             string;
  title:            string;
  shortDescription: string;
  organizer:        string;
  genre:            string;
  city:             string;
  locationType:     string;
  status:           string;
  tags:             string[];
  registrationFee:  number;
  prizePot:         string;
  registrationClose:number; // unix ms — for facet filters
  eventStartDate:   number;
  _geo?:            { lat: number; lng: number };
}

async function syncMeilisearch(ids: string[]): Promise<void> {
  if (ids.length === 0) return;

  const records = await prisma.hackathon.findMany({
    where: { id: { in: ids } },
    select: {
      id: true, slug: true, title: true, shortDescription: true,
      organizer: true, genre: true, city: true, locationType: true,
      status: true, tags: true, registrationFee: true, prizePot: true,
      registrationClose: true, eventStartDate: true,
      latitude: true, longitude: true,
    },
  });

  const docs: MeiliDoc[] = records.map((r: any) => ({
    id:               r.id,
    slug:             r.slug,
    title:            r.title,
    shortDescription: r.shortDescription,
    organizer:        r.organizer,
    genre:            r.genre,
    city:             r.city,
    locationType:     r.locationType,
    status:           r.status,
    tags:             r.tags,
    registrationFee:  r.registrationFee,
    prizePot:         r.prizePot ?? "",
    registrationClose:r.registrationClose.getTime(),
    eventStartDate:   r.eventStartDate.getTime(),
    ...(r.latitude && r.longitude
      ? { _geo: { lat: r.latitude, lng: r.longitude } }
      : {}),
  }));

  const index = meili.index("hackathons");
  await index.addDocuments(docs, { primaryKey: "id" });
}

// ─── Redis cache invalidation ─────────────────────────────────────────────────
/**
 * We use a pattern-based flush:
 * Any cached list response with prefix "hackathons:" is deleted.
 * Keys look like: "hackathons:genre=HACKATHON&city=PUNE&page=1"
 */

async function invalidateListCache(): Promise<void> {
  const keys = await redis.keys("hackathons:*");
  if (keys.length > 0) {
    await redis.del(...keys);
  }
  // Also flush the featured cache
  await redis.del("hackathons:featured");
  console.log(`[redis] Flushed ${keys.length + 1} cache keys`);
}

// ─── Full pipeline run ────────────────────────────────────────────────────────

export async function runFullPipeline(): Promise<{
  fetched:     number;
  normalized:  number;
  created:     number;
  updated:     number;
  errors:      number;
  durationMs:  number;
}> {
  const start = Date.now();
  let created = 0, updated = 0, errors = 0;

  axiom.ingest("hackradar", [{ type: "scraper.run.start", ts: new Date().toISOString() }]);

  // 1. Fetch from all adapters in parallel
  const [unstopRaw, devfolioRaw, ctftimeRaw, picoctfRaw] = await Promise.allSettled([
    fetchUnstopHackathons(),
    fetchDevfolioHackathons(),
    fetchCTFTimeEvents(),
    fetchPicoCTF(),
  ]);

  const rawItems = [
    ...(unstopRaw.status   === "fulfilled" ? unstopRaw.value   : []),
    ...(devfolioRaw.status === "fulfilled" ? devfolioRaw.value : []),
    ...(ctftimeRaw.status  === "fulfilled" ? ctftimeRaw.value  : []),
    ...(picoctfRaw.status  === "fulfilled" ? picoctfRaw.value  : []),
  ];

  if (unstopRaw.status   === "rejected") console.error("[pipeline] Unstop failed:",   unstopRaw.reason);
  if (devfolioRaw.status === "rejected") console.error("[pipeline] Devfolio failed:", devfolioRaw.reason);
  if (ctftimeRaw.status  === "rejected") console.error("[pipeline] CTFtime failed:",  ctftimeRaw.reason);
  if (picoctfRaw.status  === "rejected") console.error("[pipeline] picoCTF failed:",  picoctfRaw.reason);

  console.log(`[pipeline] Fetched ${rawItems.length} raw items`);

  // 2. Normalize + enrich (sequential to respect OpenAI rate limits)
  const normalized: NormalizedHackathon[] = [];
  for (const raw of rawItems) {
    try {
      const n = await normalizeAndEnrich(raw);
      if (n) normalized.push(n);
    } catch (err) {
      errors++;
      console.error(`[pipeline] Normalize error for ${raw.title}:`, err);
    }
  }

  // 3. Deduplicate
  const deduped = deduplicate(normalized);

  // 4. Upsert to DB + collect changed IDs for Meili sync
  const changedIds: string[] = [];
  for (const h of deduped) {
    try {
      const { id, created: isNew } = await upsertHackathon(h);
      changedIds.push(id);
      if (isNew) created++; else updated++;
    } catch (err) {
      errors++;
      console.error(`[pipeline] DB upsert error for ${h.title}:`, err);
    }
  }

  // 5. Sync changed records to Meilisearch
  await syncMeilisearch(changedIds);

  // 6. Invalidate Redis cache so the API serves fresh data immediately
  await invalidateListCache();

  const durationMs = Date.now() - start;
  const summary = {
    fetched:    rawItems.length,
    normalized: normalized.length,
    created,
    updated,
    errors,
    durationMs,
  };

  axiom.ingest("hackradar", [{ type: "scraper.run.complete", ...summary, ts: new Date().toISOString() }]);
  await axiom.flush();

  console.log("[pipeline] Run complete:", summary);
  return summary;
}

// ─── Cron schedule ────────────────────────────────────────────────────────────
// Every 6 hours at :00.  Also runs immediately on startup.

let running = false;

async function scheduledRun(): Promise<void> {
  if (running) { console.log("[cron] Previous run still active — skipping"); return; }
  running = true;
  try    { await runFullPipeline(); }
  catch  (err) { console.error("[cron] Unhandled pipeline error:", err); }
  finally { running = false; }
}

if (process.env.NODE_ENV !== "test") {
  // Run immediately on cold-start
  void scheduledRun();

  // Then every 6 hours: 0:00, 6:00, 12:00, 18:00
  cron.schedule("0 */6 * * *", scheduledRun, { timezone: "Asia/Kolkata" });
  console.log("[cron] HackRadar scraper scheduled — every 6 hours IST");
}
