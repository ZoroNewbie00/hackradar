# Admin dashboard + unsubscribe — now actually wired up

## Admin dashboard (`/admin/dashboard`)
Previously this route pointed at `AdminDashboard.jsx` — a self-contained
preview artifact (its own docstring says so) that was never connected to
real data, and needed a type shim just to compile. Replaced with:

- **`components/admin/AdminDashboardOverview.tsx`** (new) — a plain server
  component (no client state needed for a read-only view): 5 KPI cards
  (total events, registration open, pending moderation, happening this week,
  colleges tracked), prize pool totals, genre/city/source breakdowns as
  simple proportional bar lists, a recent-scraper-runs glance, and quick-nav
  cards to the other three admin pages (since `admin/layout.tsx` has no nav
  chrome linking them together at all — worth knowing regardless of this fix).
- **`app/(admin)/admin/dashboard/page.tsx`** (rewritten) — now queries Prisma
  directly for the same data `/api/admin/stats` already computes, matching
  how your other three admin pages fetch their own data server-side rather
  than round-tripping through an API route.
- `AdminDashboard.jsx` itself is untouched in your repo (still there if you
  want it for something else) — it's just no longer referenced by this route,
  so I dropped it and its type shim from this delivery folder.

All the data (byGenre/byCity/bySource breakdowns, prize aggregates, recent
runs) reuses exports already in `lib/utils.ts` (`GENRE_LABELS`,
`GENRE_COLORS`, `CITY_LABELS`) for consistent styling with the rest of the
app — including your new `CTF` entries from the previous fix.

## "Notify me" — the unsubscribe link was dead
While reviewing the notify emails to make sure they were solid, found that
**both** the confirmation email and the 48-hour reminder email link to
`/unsubscribe?email=...&id=...` — and that route never existed. Every
unsubscribe link ever sent was a 404. Built the missing half:

- **`app/api/notify/route.ts`** — added a `DELETE` handler (the `POST`
  subscribe handler was already there and working correctly)
- **`app/(site)/unsubscribe/page.tsx`** (new) — server component, reads the
  email/id from the link, fetches the hackathon title for a proper
  confirmation message instead of a generic "are you sure?"
- **`components/pages/UnsubscribeCard.tsx`** (new) — the actual confirm
  button + loading/success/error states, plus a graceful "this link isn't
  valid" state if the id/email are missing or the hackathon's gone
- Both email templates also had the production domain hardcoded
  (`https://hackradar.in`) instead of using `NEXT_PUBLIC_APP_URL` like
  `lib/utils.ts`'s `getHackathonShareUrl` already does — fixed for
  consistency, so links resolve correctly in preview/staging deployments too

## Small bonus while in the area
`components/admin/ScraperPanel.tsx`'s source-icon map was missing `CTFTIME`
(same class of gap as the genre mapping fix) — your `DataSource` enum has 8
values, the icon map only handled 7. Added it.

Confirmed with a full `tsc --noEmit` + `next build` re-run: zero errors in
any new/changed file, build compiles and bundles successfully, stops only at
the same pre-existing sandbox-only Prisma-stub artifact documented in
`TESTING_REPORT.md` (in an unrelated file, `colleges/[slug]/page.tsx`).
