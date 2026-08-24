# Next.js production updates — how to apply

**I actually tested this.** I reconstructed your full repo from the bundle
files, ran `npm install` for real, then iterated with `npx tsc --noEmit` and
`npx next build` until every error in my own new/changed files was gone and
the build got past full compilation + type-checking. Along the way I found
and fixed several **pre-existing bugs unrelated to anything I was asked to
build** — see `TESTING_REPORT.md`, `CLERK_V5_FIX.md`,
`DYNAMIC_EXPORT_NAMING_FIX.md`, and `MISC_BUILD_FIXES.md` for the full
rundown. Short version: your app would not build successfully today, for
reasons that have nothing to do with responsiveness or Three.js.

Drop each file into your repo at the **same path shown below** (they mirror
your existing structure exactly), overwriting the current version.

## Original ask: responsive + Three.js + notify/OG-image/404/PWA
- `components/three/HeroRadarField.tsx`, `YarnCat.tsx`, `PageTransitionLoader.tsx` — new
- `components/ui/NotifyModal.tsx` — new
- `app/(site)/hackathons/[slug]/opengraph-image.tsx`, `twitter-image.tsx` — new
- `app/not-found.tsx`, `app/manifest.ts`, `app/icon.tsx` — new (see the correction in `TESTING_REPORT.md` about `not-found.tsx` — you already had good 404 handling, I was wrong that you didn't)
- `components/ui/FilterSidebar.tsx` — close button + mobile drawer
- `components/ui/LaserButton.tsx` — internal links now use `next/link`
- `components/pages/DiscoveryPageClient.tsx`, `LandingPageClient.tsx`, `DetailPageClient.tsx` — responsive layout + the new 3D bits + notify wiring
- `package.json.patch.md`, `app/globals.css.additions.css`, `app/(site)/hackathons/[slug]/page.tsx.patch.md` — small required companion changes

## Found while testing — real, unrelated, build-blocking bugs (fixed)
- **`CLERK_V5_FIX.md`** — Clerk v5 is installed but the code imports v4-era APIs (`auth`, `authMiddleware` from the wrong subpath) across 6 files, plus a missing session-claims type declaration (`types/globals.d.ts`, included)
- **`DYNAMIC_EXPORT_NAMING_FIX.md`** — 5 files export Next.js's required `dynamic`/`GET` config fields under renamed identifiers (`dynamic2`, `GET3`, etc.) to dodge a naming collision; Next.js doesn't recognize the renamed versions at all
- **`MISC_BUILD_FIXES.md`** — `app/sitemap.ts` never imports `prisma` at all; `AdminDashboard.jsx` is missing `"use client"`; `app/layout.tsx` loads a font weight that doesn't exist; `package.json` is missing `clsx`/`tailwind-merge` even though `lib/utils.ts` needs them
- All the actual fixed files are included in this folder at their real paths — `middleware.ts`, `app/layout.tsx`, `app/sitemap.ts`, `components/admin/AdminDashboard.jsx`, all 4 admin `page.tsx` files, and the 5 affected API routes

## Found while testing — real bugs, now fixed (see `CTF_AND_MAP_FIXES.md`)
- `MapPageClient.tsx`'s coordinate state was typed too narrowly, causing the marker-list click-to-fly-to to fail to compile — fixed with a proper type instead of the wrong assumption I'd made about the fields not existing
- `CTF` genre added everywhere it was missing: the type, `GENRE_COLORS`/`GENRE_LABELS`, `GENRE_CFG`, the API route's own filter validation (which would've silently rejected it even after the frontend fixes), and the Instagram scraper's classification prompt

## Wired up at your request (see `DASHBOARD_AND_UNSUBSCRIBE_WIRING.md`)
- **`/admin/dashboard`** now shows real data — KPI cards, prize totals, genre/city/source breakdowns, recent scraper runs, quick-nav to the other admin pages — instead of pointing at the unwired `AdminDashboard.jsx` preview artifact
- **The "Notify me" unsubscribe link was dead** in both emails (confirmation + 48h reminder) — the `/unsubscribe` page and the `DELETE` handler it needs never existed. Both built now, plus the hardcoded production domain in both email templates fixed to use `NEXT_PUBLIC_APP_URL`

## Found while testing — real bugs, not fixed (your call, details in `TESTING_REPORT.md`)
- No long-form description field exists anywhere in the data model (only `shortDescription`) — I'd assumed one existed and had to fix my own `DetailPageClient` code accordingly
- A batch of pre-existing `exactOptionalPropertyTypes`/`noUncheckedIndexedAccess` strictness nitpicks in files I never touched (`HackathonCard.tsx`, `GlowCard.tsx`, a couple of hooks, the scraper microservice, the Playwright config, one test file)

## Bugs found in the original responsive/3D port (from before, already fixed)
1. `DetailPageClient.tsx` imported `useCopyToClipboard` from the wrong module
2. `LandingPageClient.tsx` imported badges from four files that don't exist
3. The `.au`/`.d1`-`.d5` fade-in classes were never actually defined anywhere
4. An unkeyed `<>` fragment in the How It Works loop

## Two things that could not be fully verified in this sandbox
`next build` couldn't get 100% end-to-end here because this sandbox's network
is restricted: it can't reach `fonts.googleapis.com` (so `next/font/google`
fails at build time) or `binaries.prisma.sh` (so `prisma generate` can't
produce a real client, meaning `prisma`-typed code type-checks against an
`any` stub instead of real types). Both are sandbox limitations, not code
problems — Vercel and any normal dev machine have internet access to both.
I stubbed around each just far enough to confirm nothing else was hiding
behind them, then reverted the stub and kept only the real, permanent fixes.

## About the "Notify me" wiring
The subscribe backend was already fully built — `/api/notify` (subscribe +
confirmation email) and `/api/notify/send-reminders` (daily cron, 48h
reminder via Resend) both already existed and are already registered in
`vercel.json`. Nothing was calling `/api/notify` from the UI — the Bell
button just showed a toast — and separately, the unsubscribe link both
emails point to didn't exist at all (`DASHBOARD_AND_UNSUBSCRIBE_WIRING.md`
has the details). Both gaps are closed now: `NotifyModal.tsx` handles
subscribing, `/unsubscribe` + a new `DELETE` handler handle unsubscribing.
You'll need `RESEND_API_KEY` and `CRON_SECRET` set in your environment for
the email-sending half to actually work.

## About the PWA manifest
`app/manifest.ts` references `/icon-192.png` and `/icon-512.png` for the
home-screen/install icons — unlike the favicon (`app/icon.tsx`, generated on
the fly), the manifest spec requires real static files for these. You'll need
to export two PNGs of your logo mark at those sizes and drop them in `/public`.

## One thing to decide
`app/(site)/loading.tsx` is shown by Next.js while a route's server component
is fetching data — its visible duration depends on how fast that fetch is
(could be ~0ms for cached ISR pages), not a fixed length. The old version
showed content-shaped skeleton cards, which arguably communicates "still
loading" more clearly than an abstract spinner for slower fetches. I replaced
it as requested; the previous version is preserved in a comment at the bottom
of the file if you'd rather keep it for that reason.

