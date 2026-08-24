# Found while testing: exported names must be exact — "dynamic2", "GET3" etc. don't work

Next.js requires certain exports to have an *exact* name to be recognized:
the page-config export must be named literally `dynamic`, and route handlers
must be named literally `GET`/`POST`/etc. Five files in your codebase have
these renamed to avoid a naming collision with an import of the same name
(e.g. `import dynamic from "next/dynamic"` colliding with wanting to also
`export const dynamic = "force-dynamic"`) — so they got suffixed to `dynamic2`,
`dynamic3`, etc. Next.js doesn't recognize the suffixed versions at all, so
these builds fail with e.g. `"dynamic2" is not a valid Page export field`.

**Fix: rename the *imported* `next/dynamic` function instead, and keep the
Next.js-required export named exactly right.**

```diff
- import dynamic from "next/dynamic";
+ import nextDynamic from "next/dynamic";

- export const dynamic2 = "force-dynamic";
+ export const dynamic = "force-dynamic";

- const AdminDashboard = dynamic(() => import("..."), { ssr: false });
+ const AdminDashboard = nextDynamic(() => import("..."), { ssr: false });
```

Affected files:
- `app/(admin)/admin/dashboard/page.tsx` (`dynamic2`)
- `app/(admin)/admin/scraper/page.tsx` (`dynamic3` — no colliding import here, just rename back to `dynamic`)
- `app/(admin)/admin/moderation/page.tsx` (`dynamic4`)
- `app/(admin)/admin/hackathons/page.tsx` (`dynamic5`)
- `app/api/admin/stats/route.ts` (`GET3` — just rename the function itself back to `GET`; the internal `NR3`/`NRE3`/`db3` aliases are harmless and don't need to change)
- `app/api/hackathons/featured/route.ts` (`GET2` — same, rename the function to `GET`)

## Also found: `app/(site)/hackathons/[slug]/opengraph-image.tsx`'s sibling `twitter-image.tsx`
Not the same bug, but related: if you re-export `runtime` from another file
(`export { runtime } from "./opengraph-image"`), Next.js's static analyzer
can't see it as a literal and silently falls back to the default runtime. The
version in this folder declares `export const runtime = "nodejs"` directly in
`twitter-image.tsx` instead, which is required since it also needs Prisma.
