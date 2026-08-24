# HackRadar — Project Manifest

Every file produced across this build lives in `/mnt/user-data/outputs/` as a **combined** artifact (multiple logical files bundled together, separated by `═══` headers, for delivery efficiency). This manifest maps each section to its real path in the repo.

To assemble the actual repo: create each path below and paste in the matching section from the source artifact.

---

## Core app

| Repo path | Source artifact | Section |
|---|---|---|
| `app/layout.tsx` | `nextjs-pages.ts` | `app/layout.tsx` |
| `app/globals.css` | `nextjs-pages.ts` | `app/globals.css` |
| `app/providers.tsx` | `config-and-infra.ts` | `app/providers.tsx` |
| `app/sitemap.ts` | `nextjs-pages.ts` | `app/sitemap.ts` |
| `app/robots.ts` | `nextjs-pages.ts` | `app/robots.ts` |
| `app/(site)/loading.tsx` | `nextjs-pages.ts` | `app/(site)/loading.tsx` |
| `app/(site)/not-found.tsx` | `nextjs-pages.ts` | `app/(site)/not-found.tsx` |
| `middleware.ts` | `config-and-infra.ts` | `middleware.ts` |
| `next.config.js` | `config-and-infra.ts` | `next.config.js` |
| `tailwind.config.ts` | `config-and-infra.ts` | `tailwind.config.ts` |
| `tsconfig.json` | `final-files.ts` | `tsconfig.json` |
| `.gitignore` | `final-files.ts` | `.gitignore` |
| `.env.example` | `env-docker-grid.txt` | `.env.example` |
| `docker-compose.yml` | `env-docker-grid.txt` | `docker-compose.yml` |
| `vercel.json` | `package-and-deploy.json` | `vercel.json` |
| `package.json` | `package-and-deploy.json` | `package.json` |
| `.github/workflows/ci.yml` | `package-and-deploy.json` | `.github/workflows/ci.yml` |

## Pages (all standalone — one file per route)

All in `standalone-pages.ts`, split by the `// FILE:` header comment at the top of each section:

```
app/(site)/hackathons/page.tsx
app/(site)/hackathons/[slug]/page.tsx
app/(site)/ideathons/page.tsx
app/(site)/case-studies/page.tsx
app/(site)/datathons/page.tsx
app/(site)/design/page.tsx
app/(site)/build/page.tsx
app/(site)/coding/page.tsx
app/(site)/open/page.tsx
app/(site)/map/page.tsx
app/(site)/calendar/page.tsx
app/(site)/colleges/page.tsx
app/(site)/colleges/[slug]/page.tsx
app/(site)/search/page.tsx
app/(admin)/admin/dashboard/page.tsx
app/(admin)/admin/scraper/page.tsx
app/(admin)/admin/moderation/page.tsx
app/(admin)/admin/hackathons/page.tsx
```

Additional pages:
| Repo path | Source artifact |
|---|---|
| `app/(site)/page.tsx` (landing) | `nextjs-pages.ts` → `app/(site)/page.tsx` |
| `app/(site)/hackathons/[slug]/not-found.tsx` | `scraper-pkg-admin-genre-pages.ts` |
| `app/(site)/submit/page.tsx` | `final-files.ts` |
| `app/(admin)/admin/layout.tsx` | `scraper-pkg-admin-genre-pages.ts` |

## Components — UI primitives (`components/ui/`)

| File | Source artifact |
|---|---|
| `LaserGrid.tsx` | `ui-primitives.ts` |
| `GlowCard.tsx` | `ui-primitives.ts` |
| `LaserButton.tsx` | `ui-primitives.ts` |
| `Badges.tsx` (Status/Genre/City/Prize) | `ui-primitives.ts` |
| `CountdownTimer.tsx` | `ui-primitives.ts` |
| `FilterSidebar.tsx` | `ui-primitives.ts` |
| `SearchBar.tsx` | `navbar-footer-search.ts` |
| `SkeletonCard.tsx` | `env-docker-grid.txt` |

## Components — hackathon (`components/hackathon/`)

| File | Source artifact |
|---|---|
| `HackathonCard.tsx` | `components-final.ts` |
| `HackathonGrid.tsx` | `env-docker-grid.txt` |
| `RoundTimeline.tsx` | `components-final.ts` |
| `RelatedEvents.tsx` | `scraper-pkg-admin-genre-pages.ts` |

## Components — layout (`components/layout/`)

| File | Source artifact |
|---|---|
| `Navbar.tsx` | `navbar-footer-search.ts` |
| `Footer.tsx` | `navbar-footer-search.ts` |

## Components — page clients (`components/pages/`)

| File | Source artifact |
|---|---|
| `LandingPageClient.tsx` | `page-clients-and-colleges-api.ts` |
| `DiscoveryPageClient.tsx` | `page-clients-and-colleges-api.ts` |
| `DetailPageClient.tsx` | `components-final.ts` |
| `MapPageClient.tsx` | `map-calendar-college.ts` |
| `CalendarPageClient.tsx` | `map-calendar-college.ts` |
| `CollegeProfileClient.tsx` | `map-calendar-college.ts` |
| `SearchPageClient.tsx` | `scraper-pkg-admin-genre-pages.ts` |

## Components — admin (`components/admin/`)

| File | Source artifact | Notes |
|---|---|---|
| `AdminDashboard.tsx` | `AdminDashboard.jsx` | Rename default export to named `AdminDashboard`; convert `.jsx` → `.tsx` if enforcing strict types |
| `ScraperPanel.tsx` | `final-files.ts` | |
| `HackathonTable.tsx` | `admin-table-moderation.ts` | |
| `ModerationQueue.tsx` | `admin-table-moderation.ts` | |

## lib/ (shared logic)

| File | Source artifact |
|---|---|
| `lib/prisma.ts` | `config-and-infra.ts` |
| `lib/meilisearch.ts` | `scraper-pkg-admin-genre-pages.ts` |
| `lib/env.ts` | `utils-and-setup.ts` |
| `lib/utils.ts` | `utils.ts` |
| `lib/hooks/use-hackathons.ts` | `use-hackathons.ts` |
| `lib/hooks/utils.ts` | `utils-and-setup.ts` |
| `lib/stores/filter.store.ts` | `store-and-tests.ts` |

## API routes (`app/api/`)

| Route | Source artifact |
|---|---|
| `api/hackathons/route.ts` | `hackathons-api-route.ts` |
| `api/hackathons/[id]/route.ts` | `api-routes-and-hackerearth.ts` |
| `api/hackathons/featured/route.ts` | `api-routes-and-hackerearth.ts` |
| `api/search/route.ts` | `search-route.ts` |
| `api/colleges/route.ts` | `page-clients-and-colleges-api.ts` |
| `api/scraper/trigger/route.ts` | `scraper-trigger-route.ts` |
| `api/notify/route.ts` | `instagram-and-notify.ts` |
| `api/notify/send-reminders/route.ts` | `instagram-and-notify.ts` (function `sendReminders_POST` — rename to `POST`) |
| `api/admin/stats/route.ts` | `api-routes-and-hackerearth.ts` |

## Scraper microservice (`scraper-service/`)

| File | Source artifact |
|---|---|
| `package.json` | `scraper-pkg-admin-genre-pages.ts` |
| `tsconfig.json` | `scraper-pkg-admin-genre-pages.ts` |
| `src/api/index.ts` | `scraper-pkg-admin-genre-pages.ts` |
| `src/adapters/unstop.adapter.ts` | `unstop.adapter.ts` |
| `src/adapters/devfolio.adapter.ts` | `devfolio.adapter.ts` |
| `src/adapters/hackerearth.adapter.ts` | `api-routes-and-hackerearth.ts` |
| `src/adapters/instagram.adapter.ts` | `instagram-and-notify.ts` |
| `src/pipeline/normalizer.ts` | `normalizer.ts` |
| `src/scheduler/cron.ts` | `cron.ts` |

## Prisma

| File | Source artifact |
|---|---|
| `prisma/schema.prisma` | `schema.prisma` |
| `prisma/seed.ts` | `seed.ts` |
| `prisma/migrations/0001_initial/migration.sql` | `migration_initial.sql` |

## Scripts

| File | Source artifact |
|---|---|
| `scripts/setup-meilisearch.ts` | `utils-and-setup.ts` |
| `scripts/reindex-meilisearch.ts` | `final-files.ts` |

## Tests

| File | Source artifact |
|---|---|
| `tests/unit/normalizer.test.ts` | `store-and-tests.ts` |
| `tests/e2e/hackradar.spec.ts` | `store-and-tests.ts` |
| `playwright.config.ts` | `store-and-tests.ts` |
| `vitest.config.ts` | `store-and-tests.ts` |

## Docs

| File | Source artifact |
|---|---|
| `README.md` | `README.md` |
| `DATA_FLOW.md` | `DATA_FLOW.md` |
| `DEPLOYMENT_CHECKLIST.md` | `DEPLOYMENT_CHECKLIST.md` |

## Standalone reference artifact

`HackRadar.jsx` — the original single-file interactive preview (seed data, full design system, all pages in one React component). Useful for visual review in the Claude artifact viewer; **not** part of the production repo structure. The production build supersedes it via RSC pages + the component library above.

---

## Known integration TODOs (not yet wired, flagged honestly)

These were referenced in code but need final wiring when assembling:

1. **`app/api/webhooks/clerk/route.ts`** — referenced in `DEPLOYMENT_CHECKLIST.md` (Clerk webhook setup step) but never implemented. Needed if you want to sync Clerk users into your own `User` table. Not required for the app to function — Clerk manages auth state independently.
2. **`app/(admin)/admin/colleges/page.tsx`** — listed in the original spec's routing table but not built. College data is currently only editable via `prisma studio` or direct DB writes; there's no admin UI for CRUD on colleges yet.
3. **Instagram adapter `Apify` actor input schema** — the actor ID `apify/instagram-scraper` and input shape in `instagram.adapter.ts` should be verified against Apify's current API docs before first run; Apify actor interfaces change periodically.
4. **`generateStaticParams` build-time DB access** — `app/(site)/hackathons/[slug]/page.tsx` and `app/(site)/colleges/[slug]/page.tsx` query Prisma at build time. This requires `DATABASE_URL` to be available in the Vercel build environment (not just runtime) — confirm this is set as a build-time env var, not only a runtime one.
5. **Rate limiter reuse** — `Ratelimit` instances are constructed per-route-file rather than as a shared singleton. Functionally correct but creates a few more Redis connections than strictly necessary; consider extracting to `lib/rate-limit.ts` if Upstash connection count becomes a concern.

None of these block a working deployment — they're refinements for a v1.1 pass.
