# HackRadar — Complete Data Flow

## How Every Update Gets From Source to Screen

```
┌─────────────────────────────────────────────────────────────────┐
│                    EXTERNAL DATA SOURCES                         │
│  Unstop.com · Devfolio.co · HackerEarth · Instagram · Google   │
└────────────────────────┬────────────────────────────────────────┘
                         │  (every 6 hours)
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              SCRAPER MICROSERVICE  (Railway)                     │
│                                                                  │
│  adapters/          Fetch raw structured + unstructured data     │
│    unstop.adapter   → z.parse → RawHackathonInput               │
│    devfolio.adapter → z.parse → RawHackathonInput               │
│    instagram.adapter→ Apify  → rawText → enricher               │
│                                                                  │
│  pipeline/                                                       │
│    normalizer   → Maps all sources → NormalizedHackathon        │
│    enricher     → GPT-4o-mini fills missing dates/rounds/fee    │
│    deduplicator → Jaro-Winkler cross-source de-dup              │
│    validator    → Zod final check before DB write               │
│                                                                  │
│  DB upsert → Supabase (Prisma)                                  │
│  Meili sync → Changed IDs re-indexed                            │
│  Redis flush → hackathons:* keys deleted                        │
└────────────────────────┬────────────────────────────────────────┘
                         │  writes
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  SUPABASE  (PostgreSQL)                          │
│  Table: hackathons  (RLS enabled)                               │
│  Table: rounds      (FK → hackathons)                           │
│  Table: colleges    (FK → hackathons)                           │
│                                                                  │
│  Indexes:                                                        │
│    (genre, status, registrationClose)  ← primary listing query  │
│    (city, status)                      ← city filter            │
│    (dataSource, externalId)            ← upsert lookup          │
└──────────┬────────────────────────────┬────────────────────────┘
           │  Prisma queries             │  webhook on insert/update
           ▼                             ▼
┌──────────────────────┐    ┌───────────────────────────────────┐
│   UPSTASH REDIS      │    │      MEILISEARCH                  │
│                      │    │                                   │
│  Cache layer:        │    │  Index: hackathons                │
│  Key pattern:        │    │  Fields: title, organizer, tags,  │
│  hackathons:{hash}   │    │    shortDescription, genre, city  │
│  TTL: 30 min         │    │  Typo tolerance: enabled          │
│                      │    │  Facet filters: genre, city,      │
│  Keys flushed when:  │    │    status, registrationFee        │
│  - Scraper runs      │    │  Geo search: _geo (lat, lng)      │
│  - Status cron runs  │    │                                   │
│  - Admin creates     │    │  Called by: /api/search proxy     │
└──────────┬───────────┘    └───────────┬───────────────────────┘
           │                             │
           ▼                             │
┌─────────────────────────────────────────────────────────────────┐
│              NEXT.JS API ROUTES  (Vercel)                        │
│                                                                  │
│  GET /api/hackathons                                             │
│    1. Rate limit (60 req/min via Upstash)                       │
│    2. Zod parse query params                                     │
│    3. Redis GET hackathons:{hash}   → HIT: return cached JSON   │
│    4. Cache MISS: Prisma query (where + orderBy + pagination)   │
│    5. JS re-sort for status-priority ordering                   │
│    6. Redis SET hackathons:{hash} TTL=1800                      │
│    7. Return { data[], meta: { total, page, hasMore } }         │
│                                                                  │
│  GET /api/hackathons/[id]                                        │
│    → Redis GET hackathon:{id}                                   │
│    → Cache MISS: Prisma findUnique (include rounds, college)    │
│    → Cache SET TTL=600 (10 min)                                 │
│                                                                  │
│  GET /api/search?q=...           ←─────────────────────────────┘
│    → Meilisearch proxy (API key stays server-side)              │
│    → Rate limit: 30 req/min                                     │
│                                                                  │
│  POST /api/scraper/trigger                                       │
│    → Vercel Cron (every 30 min): recompute statuses in DB      │
│    → Admin: forward to Railway scraper service                  │
└────────────────────────┬────────────────────────────────────────┘
                         │  fetch() + Cache-Control headers
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              TANSTACK QUERY v5  (Browser)                        │
│                                                                  │
│  useInfiniteHackathons(filters)                                  │
│    staleTime:  5 min                                            │
│    gcTime:     30 min                                           │
│    refetchOnWindowFocus: true   ← statuses refresh on tab-back │
│    getNextPageParam: (last) => last.meta.hasMore ? page+1 : ∅  │
│                                                                  │
│  useHackathon(slug)                                             │
│    initialData: seeded from list cache (no extra fetch needed)  │
│    staleTime:   10 min                                          │
│                                                                  │
│  useSearchHackathons(q)                                          │
│    enabled: q.length >= 2                                       │
│    staleTime: 30 sec                                            │
│    → hits Meilisearch via /api/search proxy                     │
│                                                                  │
│  Key factory: hackathonKeys.list(filters) → cache keyed by     │
│    filters object, so different filter combos cache separately  │
└────────────────────────┬────────────────────────────────────────┘
                         │  React state → UI
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              BROWSER / REACT COMPONENTS                          │
│                                                                  │
│  HackathonGrid   ← useInfiniteHackathons()                      │
│  HackathonCard   ← CountdownTimer (updates every 1s locally)   │
│  SearchBar       ← useSearchHackathons(q)  (debounced 300ms)   │
│  DetailPage      ← useHackathon(slug)                           │
│  FeaturedCarousel← useFeaturedHackathons() staleTime=30min    │
└─────────────────────────────────────────────────────────────────┘
```

## Update Frequency Summary

| What changes       | How it propagates                          | User sees it in |
|--------------------|---------------------------------------------|-----------------|
| New hackathon      | Scraper → DB → Redis flush → API → TQ      | ~6 hours        |
| Status change      | Vercel Cron (30 min) → DB → Redis flush    | ≤30 minutes     |
| Countdown          | Client-side `useInterval` — no fetch       | Every 1 second  |
| Search results     | Meilisearch (synced on scrape)             | ~6 hours        |
| Admin manual entry | POST /api/hackathons → Redis flush         | Immediate       |
| Admin "sync now"   | POST /api/scraper/trigger → Railway        | ~5-10 minutes   |

## How the Next.js fetch() cache + TanStack Query interact

Next.js 14 has two caching layers and they compose:

```
Server (SSR/RSC):
  fetch('/api/hackathons', { next: { revalidate: 300 } })
  → Cached in Next.js data cache for 5 min
  → ISR revalidate on background when stale

Client (hydration):
  TanStack Query receives dehydrated state from HydrationBoundary
  → staleTime: 5 min means no immediate refetch after hydration
  → After 5 min, background refetch fires automatically
  → refetchOnWindowFocus catches any changes after tab switch

Result: Zero loading states on first page load (RSC prefetch),
        automatic freshness on subsequent navigation.
```

## Environment variables required

```bash
# Core
DATABASE_URL=postgresql://...               # Supabase connection pooler
DIRECT_URL=postgresql://...                 # Supabase direct (migrations only)

# Cache
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...

# Search
MEILISEARCH_HOST=https://...
MEILISEARCH_API_KEY=...                     # Admin key (server-only)

# AI Enrichment
OPENAI_API_KEY=sk-...

# Scraper
SCRAPER_SERVICE_URL=https://your-service.railway.app
SCRAPER_INTERNAL_SECRET=<random-256-bit>

# Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...

# Cron
CRON_SECRET=<random-256-bit>               # Vercel Cron auth header value

# Monitoring
AXIOM_TOKEN=...
NEXT_PUBLIC_SENTRY_DSN=https://...
```

## Vercel cron.json (status recompute every 30 min)

```json
{
  "crons": [
    {
      "path":     "/api/scraper/trigger",
      "schedule": "*/30 * * * *"
    }
  ]
}
```

Vercel sends `Authorization: Bearer $CRON_SECRET` automatically.
The route handler checks this header and calls `recomputeStatuses()`.
