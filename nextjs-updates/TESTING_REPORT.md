# Found during testing, not fixed — for your awareness

I actually reconstructed your full repo from the bundle files, installed real
dependencies, and ran `tsc --noEmit` + `next build` against it (methodology
below). That surfaced a few more things. The ones below I did **not** fix,
either because they're outside anything I was asked to touch, or because
fixing them correctly requires a product decision I shouldn't make for you.

## Correction to something I said last time
I told you there was "no `not-found.tsx`" as a suggested addition. **That was
wrong** — I hadn't actually checked; I'd only seen `DetailPageClient`'s inline
fallback. Your repo already has a good, on-brand `app/(site)/not-found.tsx`
*and* a slug-specific `app/(site)/hackathons/[slug]/not-found.tsx`. The
`app/not-found.tsx` I added in this delivery is still marginally useful (it
covers the `(admin)` route group, which has no 404 of its own), but it's a
much smaller addition than I originally implied — sorry for the bad info.

## Genuine bugs found — now fixed (see `CTF_AND_MAP_FIXES.md`)
These were previously in this report as "found but not fixed" — they've since
been fixed at your request. Keeping the original writeup below for context on
what was actually wrong, but see `CTF_AND_MAP_FIXES.md` for what changed.

**`components/pages/MapPageClient.tsx` referenced fields that don't exist** —
well, sort of: `h._lng`/`h._lat` turned out to be *real*, correctly-computed
fields (a `useMemo` earlier in the file adds them: real coordinates if
available, else a city-centre fallback + jitter) — the bug was that the
`visibleHacks`/`selectedHack` state was typed as plain `Hackathon`, not the
augmented shape, so TypeScript couldn't see them at one call site. Fixed with
a proper `HackathonWithCoords` type.

**The `HackathonGenre` type was missing `CTF`.** Now added everywhere it's
needed — the type itself, `GENRE_COLORS`/`GENRE_LABELS`, `GENRE_CFG`, and
(this one actually mattered most) the API route's own Zod validation, which
would have silently rejected `?genre=CTF` even after every frontend fix.

## Also since fixed, at your request (see `DASHBOARD_AND_UNSUBSCRIBE_WIRING.md`)
`AdminDashboard.jsx` being an unwired preview artifact, and the "Notify me"
feature's unsubscribe link being dead in both emails, are no longer on this
list — both are now built out for real.

## Not fixed — needs a product decision, not a bug fix
**There's no long-form description field anywhere in the data model** — only
`shortDescription`. I originally wrote `DetailPageClient`'s "About this event"
section assuming a separate longer description existed (`hack.fullDescription`),
matching a field that doesn't exist; fixed to just use `shortDescription`
consistently. Worth knowing if you want a real long-form write-up per event
eventually — that'd need a schema + scraper change, not just a frontend one.

## Strictness nitpicks, not fixed (all pre-existing, all minor)
Your `tsconfig.json` has `exactOptionalPropertyTypes` and
`noUncheckedIndexedAccess` on, which is stricter than most projects run. A
handful of pre-existing files don't quite satisfy it:
- `components/hackathon/HackathonCard.tsx` (×2) — optional `prize` prop passed as possibly-`undefined`
- `components/ui/Badges.tsx` (×4) — a genre-config lookup used without a null-check
- `components/ui/GlowCard.tsx` — a polymorphic `as`-prop typing mismatch
- `lib/hooks/use-hackathons.ts`, `lib/hooks/utils.ts`, `components/hackathon/HackathonGrid.tsx` — a few "possibly undefined" array-index accesses
- `playwright.config.ts`, `scraper-service/src/pipeline/normalizer.ts`, `tests/unit/normalizer.test.ts` — same class of issue, in the test suite and scraper microservice specifically

None of these are things I introduced or changed; I'm just surfacing them
since I was already running the full type-checker.

## Not a bug — sandbox limitation, will resolve on its own
`prisma/seed.ts` shows "Module '@prisma/client' has no exported member
'HackathonGenre'" etc. My sandbox can't reach `binaries.prisma.sh` to run a
real `prisma generate` (network is restricted), so I was type-checking against
Prisma's placeholder client, which types everything as `any`. This is why a
bunch of `.map(x => ...)` calls elsewhere also show "implicitly has an 'any'
type" — those aren't real bugs either, they'll disappear the moment you run
`prisma generate` for real. I mention this so you don't go looking for a
problem that isn't there.

## How I actually tested this
1. Reconstructed your full repo from the bundle files into real paths (cross-checking against your own `PROJECT_MANIFEST.md` for which file wins when a path appeared in more than one bundle).
2. Applied every file in this `nextjs-updates/` folder on top.
3. `npm install` — real dependencies, no shortcuts.
4. `npx tsc --noEmit` — iterated until every error in *my own* new/changed files was gone (they are — zero).
5. `npx next build` — iterated on genuine, unrelated pre-existing bugs it turned up (documented in `CLERK_V5_FIX.md`, `DYNAMIC_EXPORT_NAMING_FIX.md`, `MISC_BUILD_FIXES.md`) until the build got past compilation and type-checking entirely.
6. Two things I could not get past in this sandbox specifically (both **environment**, not code, limitations): fetching Google Fonts at build time, and downloading Prisma's compiled query engine — both are blocked by this sandbox's network allowlist, not by anything wrong with your code. Both will work normally on Vercel or any machine with normal internet access.
