# Found while testing: a handful of smaller build-blockers

## 1. `app/sitemap.ts` never imports `prisma`
It calls `prisma.hackathon.findMany(...)` but the import line is missing
entirely. Add at the top:
```ts
import { prisma } from "@/lib/prisma";
```

## 2. `components/admin/AdminDashboard.jsx` is missing `"use client"`
It uses `useState`/`useEffect`/`useRef` throughout but has no directive, so
Next.js treats it as a Server Component by default and the build fails with
"You're importing a component that needs useState...". Add `"use client";`
as the very first line of the file.

(Separately — this file's own docstring says *"Here it's a self-contained
React artifact for review"*, i.e. it's a preview artifact like the original
`HackRadar.jsx`, not composed from your real `HackathonTable.tsx` /
`ModerationQueue.tsx` / `ScraperPanel.tsx` components, which already exist and
are wired up correctly on the other three admin pages. `admin/dashboard/page.tsx`
is the one page still pointing at the monolithic preview file instead of a
real composed dashboard. The `"use client"` fix above unblocks the build, but
if you want the KPI dashboard route to show real, current data the way the
other three admin pages do, that page still needs to be built out for real —
that's a product decision, not something I want to guess at, so I've left it
as a `.d.ts` type shim (`types/admin-dashboard-shim.d.ts`, included) rather
than rewriting the page's content.)

## 3. `app/layout.tsx` — Space Grotesk loaded with an unavailable weight
```diff
- weight:   ["500", "700", "800"],
+ weight:   ["500", "700"],
```
`next/font/google` only offers weights 300/400/500/600/700/variable for Space
Grotesk — "800" isn't a real weight file for this font and fails the build.
This doesn't affect anywhere you use `fontWeight: 800` in inline styles
elsewhere (that's just CSS font-weight, browsers synthesize/bold from 700 if
needed) — it only affects which weight *files* next/font downloads.

## 4. `package.json` is missing `clsx` and `tailwind-merge`
`lib/utils.ts`'s `cn()` helper imports both, but neither is listed as a
dependency — add:
```json
"clsx": "^2.1.1",
"tailwind-merge": "^2.3.0",
```
