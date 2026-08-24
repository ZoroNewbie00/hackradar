# HackRadar

**Every Hackathon. Every City. One Pulse.**

Mumbai & Pune's authoritative hackathon discovery platform. Live-scraped from Unstop, Devfolio, HackerEarth, and college Instagram accounts. Verified data. Real countdowns.

---

## What This Is

HackRadar is a full-stack production application that aggregates every hackathon, ideathon, datathon, and case competition across the Mumbai–Pune corridor. It runs a scraper microservice every 6 hours, normalises data through a GPT-4o-mini enrichment pipeline, deduplicates cross-source entries, and serves a fast cached API to a Next.js 14 frontend.

**Live at:** [hackradar.in](https://hackradar.in)

---

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router, RSC, Streaming) · TypeScript strict |
| Styling | Tailwind CSS v3 · custom CSS design system (laser aesthetic) |
| State | Zustand (filters) · TanStack Query v5 (server state) |
| Database | PostgreSQL via Supabase · Prisma ORM · Row-Level Security |
| Cache | Upstash Redis (30-min list TTL · 10-min detail TTL) |
| Search | Meilisearch (typo-tolerant · faceted · geo search) |
| Scraper | Node.js microservice on Railway · node-cron every 6h |
| AI | GPT-4o-mini enrichment for Instagram/college-site data |
| Auth | Clerk (admin dashboard) |
| Email | Resend (registration deadline reminders) |
| Hosting | Vercel (main app) · Railway (scraper + Meilisearch) |
| CI/CD | GitHub Actions (lint → typecheck → test → build → deploy) |

---

## Repository Structure

```
hackradar/
├── app/
│   ├── (site)/
│   │   ├── page.tsx                  Landing page (RSC + prefetch)
│   │   ├── hackathons/
│   │   │   ├── page.tsx              Discovery listing
│   │   │   └── [slug]/page.tsx       Detail page
│   │   ├── ideathons/page.tsx
│   │   ├── case-studies/page.tsx
│   │   ├── datathons/page.tsx
│   │   ├── map/page.tsx              Mapbox interactive map
│   │   ├── calendar/page.tsx         Month/week calendar view
│   │   ├── colleges/
│   │   │   ├── page.tsx              College directory
│   │   │   └── [slug]/page.tsx       College profile
│   │   └── search/page.tsx
│   ├── (admin)/
│   │   └── admin/
│   │       ├── dashboard/page.tsx    KPI overview
│   │       ├── hackathons/page.tsx   CRUD table
│   │       ├── scraper/page.tsx      Pipeline control
│   │       └── moderation/page.tsx   Unverified queue
│   ├── api/
│   │   ├── hackathons/
│   │   │   ├── route.ts              GET list | POST create
│   │   │   ├── [id]/route.ts         GET | PATCH | DELETE
│   │   │   └── featured/route.ts     GET featured carousel
│   │   ├── search/route.ts           Meilisearch proxy
│   │   ├── notify/
│   │   │   ├── route.ts              POST subscribe
│   │   │   └── send-reminders/route.ts  Cron: 48h reminders
│   │   ├── scraper/trigger/route.ts  POST trigger | status recompute
│   │   ├── colleges/route.ts         GET colleges list
│   │   └── admin/stats/route.ts      GET KPIs
│   ├── providers.tsx                 TanStack Query + Clerk + Sonner
│   ├── layout.tsx                    Root layout + fonts + metadata
│   └── globals.css
│
├── components/
│   ├── ui/                           Design system primitives
│   │   ├── LaserGrid.tsx             Animated SVG perspective grid
│   │   ├── GlowCard.tsx              Card + corner brackets + sweep
│   │   ├── LaserButton.tsx           CTA button with beam sweep
│   │   ├── StatusBadge.tsx
│   │   ├── GenreBadge.tsx
│   │   ├── CityBadge.tsx
│   │   ├── PrizeBadge.tsx
│   │   ├── CountdownTimer.tsx        Live DD:HH:MM:SS (JetBrains Mono)
│   │   ├── AnimatedNumber.tsx        Count-up on scroll into view
│   │   ├── SearchBar.tsx             Meilisearch instant search
│   │   ├── FilterSidebar.tsx         Glass morphism filter panel
│   │   └── SkeletonCard.tsx
│   ├── hackathon/
│   │   ├── HackathonCard.tsx
│   │   ├── HackathonGrid.tsx         Virtual scroll (@tanstack/react-virtual)
│   │   ├── RoundTimeline.tsx         SVG vertical timeline
│   │   └── RelatedEvents.tsx
│   ├── pages/                        Client-side page shells (RSC partners)
│   │   ├── LandingPageClient.tsx
│   │   ├── DiscoveryPageClient.tsx
│   │   ├── DetailPageClient.tsx
│   │   ├── MapPageClient.tsx
│   │   ├── CalendarPageClient.tsx
│   │   └── CollegeProfileClient.tsx
│   └── layout/
│       ├── Navbar.tsx
│       └── Footer.tsx
│
├── lib/
│   ├── prisma.ts                     Singleton PrismaClient
│   ├── env.ts                        Zod env validation
│   ├── utils.ts                      Shared utility functions
│   ├── hooks/
│   │   ├── use-hackathons.ts         TanStack Query data hooks
│   │   └── utils.ts                  useDebounce, useCountdown, etc.
│   └── stores/
│       └── filter.store.ts           Zustand filter + UI state
│
├── scraper-service/                  Separate Node.js app (deployed to Railway)
│   └── src/
│       ├── adapters/
│       │   ├── unstop.adapter.ts
│       │   ├── devfolio.adapter.ts
│       │   ├── hackerearth.adapter.ts
│       │   └── instagram.adapter.ts
│       ├── pipeline/
│       │   └── normalizer.ts         Normalize → Enrich → Deduplicate → Validate
│       └── scheduler/
│           └── cron.ts               Full pipeline entry point
│
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts                       20 Mumbai/Pune hackathons
│   └── migrations/
│
├── tests/
│   ├── unit/                         Vitest
│   │   └── normalizer.test.ts
│   └── e2e/                          Playwright
│       └── hackradar.spec.ts
│
├── scripts/
│   └── setup-meilisearch.ts          First-time index configuration
│
├── .env.example
├── docker-compose.yml                Local dev: Postgres + Redis + Meilisearch
├── vercel.json                       Cron config (status recompute every 30 min)
├── next.config.js
├── tailwind.config.ts
├── playwright.config.ts
└── vitest.config.ts
```

---

## Local Development

### Prerequisites

- Node.js 20+
- Docker (for local Postgres, Redis, Meilisearch)
- A Clerk account (free tier works)

### 1 · Clone and install

```bash
git clone https://github.com/your-org/hackradar.git
cd hackradar
npm install
```

### 2 · Start local services

```bash
docker-compose up -d
# Starts:
#   PostgreSQL     → localhost:5432
#   Upstash Redis  → localhost:6379
#   Meilisearch    → localhost:7700
```

### 3 · Configure environment

```bash
cp .env.example .env.local
# Fill in values — see .env.example for guidance
# Minimum required for local dev: DATABASE_URL, CLERK keys, MEILISEARCH_HOST
```

### 4 · Set up database

```bash
npx prisma generate          # Generate Prisma client
npx prisma migrate dev       # Apply migrations
npm run db:seed              # Seed 20 hackathons + 12 colleges
```

### 5 · Configure Meilisearch

```bash
npx ts-node scripts/setup-meilisearch.ts
# Configures searchable/filterable/sortable attributes, synonyms, typo tolerance
```

### 6 · Start the app

```bash
npm run dev
# → http://localhost:3000
```

### 7 · (Optional) Run the scraper locally

```bash
cd scraper-service
npm install
npm run dev
# Triggers one full pipeline run against local DB
```

---

## Key Architectural Decisions

### Why a separate scraper microservice?

Scraping Unstop, Devfolio, and Instagram takes 2–5 minutes. Running this inside a Vercel serverless function hits the 60s timeout. Instead, the scraper lives on Railway as a persistent Node.js process. Vercel just calls `POST /trigger` and the scraper does the work asynchronously.

### Why Redis in front of Postgres?

The `/api/hackathons` endpoint with no filters returns ~250 records with rounds and college data joined. That query takes ~80ms cold. At peak (hackathon season, lots of concurrent users), this adds up fast. Redis caches the response for 30 minutes. Cache hit latency: ~3ms.

The cache is keyed by a SHA-256 hash of the sorted query string, so every unique filter combination gets its own cache entry. On scraper run completion, all `hackathons:*` keys are flushed.

### Why Meilisearch instead of Postgres full-text search?

Postgres `tsvector` search doesn't have typo tolerance out of the box. Students search for "Hackspit" (not "HackSPIT"), "ideothon" (not "ideathon"), "VJTI hackfest" (close enough). Meilisearch handles all of these natively. It also supports faceted filtering in a single query, which Postgres requires multiple queries or lateral joins to approximate.

### Why ISR instead of SSR for listing pages?

The data changes every 6 hours (when the scraper runs). SSR would query Postgres on every page request unnecessarily. ISR with `revalidate: 1800` means the first user after 30 minutes gets a fresh server render; everyone else gets a cached HTML page from Vercel's edge network. Statuses are kept fresh via a separate 30-minute cron that recomputes them in DB and flushes Redis — but doesn't need to regenerate HTML.

### Why TanStack Query if we already have RSC prefetch?

RSC prefetch gives us zero-loading-state first render. But TanStack Query gives us:
- `refetchOnWindowFocus: true` — countdowns and statuses refresh when the user switches back to the tab
- Background refetch after `staleTime` expires
- Infinite scroll via `useInfiniteQuery`
- Optimistic `initialData` seeded from list cache for detail pages

The two layers compose: RSC populates the query cache via `HydrationBoundary`, TQ keeps it fresh.

### Why GPT-4o-mini for enrichment?

Instagram captions like "🔥 Registrations OPEN!! Team of 2-4 | ₹0 entry | Last date: 25th March | Link in bio 🔗" contain all the structured data we need, but in free text. GPT-4o-mini at ~0.1 cents/call extracts `registrationClose`, `teamSize`, `fee`, and `rounds` reliably. We only call it when structured adapter data is missing — Unstop/Devfolio records rarely need enrichment.

---

## Data Flow (abbreviated)

```
Unstop + Devfolio + HackerEarth + Instagram
    ↓  (every 6h, Railway cron)
Scraper microservice
    → normalize → enrich (GPT) → deduplicate (Jaro-Winkler) → validate
    → upsert Supabase → sync Meilisearch → flush Redis
    ↓
Next.js API (/api/hackathons)
    → Redis HIT → return JSON (3ms)
    → Redis MISS → Prisma query → cache → return JSON (80ms)
    ↓
Browser (TanStack Query)
    → staleTime: 5min → refetchOnWindowFocus
    → CountdownTimer: client-side setInterval, no fetch
```

Full data flow with update frequencies: see `DATA_FLOW.md`.

---

## Deployment

### Main App → Vercel

```bash
# First deploy
npx vercel --prod

# Subsequent deploys (automated via GitHub Actions on push to main)
git push origin main
```

Required environment variables in Vercel dashboard: see `.env.example` (all non-`NEXT_PUBLIC_` vars).

Vercel Cron is configured in `vercel.json`:
- `/api/scraper/trigger` every 30 minutes → recomputes statuses
- `/api/notify/send-reminders` daily at 3 AM UTC → sends 48h deadline emails

### Scraper Service → Railway

```bash
cd scraper-service

# Create Railway project
railway init
railway up

# Set environment variables
railway variables set DATABASE_URL="..."
railway variables set OPENAI_API_KEY="..."
# ... (see .env.example for scraper-specific vars)
```

The scraper service runs `cron.ts` as its entry point. It fires once on startup, then every 6 hours via `node-cron`.

### Meilisearch → Railway (or Meilisearch Cloud)

**Option A: Railway self-hosted**
```bash
# In Railway dashboard: Add service → Docker image → getmeili/meilisearch:latest
# Set MEILI_MASTER_KEY env var
# Set MEILI_ENV=production
```

**Option B: Meilisearch Cloud (recommended)**
- Create index at cloud.meilisearch.com
- Copy host + API key to env vars
- Run `scripts/setup-meilisearch.ts` once to configure the index

---

## Database Management

```bash
# Generate Prisma client after schema changes
npx prisma generate

# Create a migration
npx prisma migrate dev --name "add_prize_amount_column"

# Apply migrations to production (run in CI/CD)
npx prisma migrate deploy

# Open Prisma Studio (local DB browser)
npm run db:studio

# Reset local DB and re-seed
npm run db:reset
```

---

## Testing

```bash
# Unit tests (Vitest)
npm test

# Watch mode
npm run test:watch

# Coverage report
npx vitest run --coverage

# E2E tests (Playwright)
npm run test:e2e

# E2E with UI
npx playwright test --ui

# Run specific test file
npx playwright test tests/e2e/hackradar.spec.ts
```

---

## Adding a New Data Source

1. Create `scraper-service/src/adapters/newsource.adapter.ts`
2. Implement `fetchNewSourceHackathons(): Promise<RawHackathonInput[]>`
3. Add to `DataSource` enum in `schema.prisma`
4. Import and call in `cron.ts` alongside existing adapters
5. Add source card to `MOCK_SOURCES` in `AdminDashboard.jsx`

The `RawHackathonInput` interface in `normalizer.ts` defines the contract every adapter must satisfy.

---

## Design System

The laser aesthetic is defined by CSS custom properties in `globals.css`:

| Token | Value | Usage |
|-------|-------|-------|
| `--laser` | `#00D4FF` | Primary accent, all glows, CTAs |
| `--pulse` | `#7B2FBE` | Ideathon/secondary accent |
| `--warn` | `#FF6B35` | Closing soon, urgent states |
| `--ok` | `#00E676` | Open registration, verified |
| `--void` | `#050508` | Page background |
| `--srf` | `#0A0B12` | Card surfaces |
| `--font-display` | Space Grotesk 700/800 | Titles, headings |
| `--font-mono` | JetBrains Mono | Countdown timers, data |

Core visual signatures:
- **LaserGrid**: perspective SVG grid with `stroke-dashoffset` scanning animation
- **GlowCard**: four SVG corner brackets that translate outward 5px on hover
- **LaserButton**: shimmer sweep across button on hover
- **CountdownTimer**: live monospace DD:HH:MM:SS, turns orange < 72h, red < 24h

---

## Environment Variables

See `.env.example` for the complete list with descriptions. Minimum required to run locally:

```
DATABASE_URL                        Supabase connection pooler URL
DIRECT_URL                          Supabase direct connection URL
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY   Clerk publishable key (pk_test_...)
CLERK_SECRET_KEY                    Clerk secret key (sk_test_...)
MEILISEARCH_HOST                    http://localhost:7700 for local dev
MEILISEARCH_API_KEY                 masterKey for local dev
UPSTASH_REDIS_REST_URL              Redis URL (use Upstash free tier)
UPSTASH_REDIS_REST_TOKEN            Redis token
NEXT_PUBLIC_MAPBOX_TOKEN            Mapbox public token (free tier)
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Make changes and add tests
4. Run `npm run lint && npm run typecheck && npm test` — all must pass
5. Submit a PR against `main`

### PR checklist
- [ ] TypeScript strict mode — no `any`, no `@ts-ignore`
- [ ] New adapter: follows `RawHackathonInput` contract
- [ ] New API route: Zod validation on all inputs
- [ ] New UI component: `aria-label` on all interactive elements
- [ ] Tests updated/added for changed logic

---

## Licence

MIT — see `LICENSE`.

---

*Built with obsessive attention to detail in Mumbai. If you find a hackathon we're missing, open an issue or submit via the admin dashboard.*
