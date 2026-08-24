# Follow-up fixes: CTF genre mapping + map coordinate typing

## CTF genre — now wired up everywhere
Your `schema.prisma` already had `CTF` in the `HackathonGenre` enum, with real
scraper adapters (`ctftime.adapter.ts`, `picoctf.adapter.ts`) that produce it —
but nothing on the frontend or API knew about it. Fixed in every place that
needed it:

- `lib/hooks/use-hackathons.ts` — added `"CTF"` to the `HackathonGenre` type union
- `lib/utils.ts` — added a `CTF` entry to `GENRE_LABELS` ("CTF") and `GENRE_COLORS` (`#EF4444`, red — distinct from all 8 existing genre colors, fits the security/danger theme)
- `components/ui/Badges.tsx` — added a `CTF` entry to `GENRE_CFG` using lucide's `Shield` icon, so `<GenreBadge genre="CTF"/>` renders correctly instead of silently returning `null`
- `app/api/hackathons/route.ts` — **this one matters even if you don't care about the frontend polish**: the API's own Zod validation schema for the `genre` query param was a hardcoded 8-value enum without CTF. Even after fixing everything above, filtering by `?genre=CTF` would have been rejected by the API itself with a 400. Fixed.
- `scraper-service/src/adapters/instagram.adapter.ts` — the LLM extraction prompt used to classify Instagram-sourced event posts listed the 8 genres without CTF, so a CTF competition posted by a college Instagram account would never get tagged as one. Added it to the prompt.

I deliberately did **not** add a `CTF` entry to the landing page's "Browse by
Category" strip in `LandingPageClient.tsx` — that's a curated, hand-picked
list (not automatically comprehensive), and whether CTF belongs alongside the
other 8 there is a content decision, not a bug. It'll already show up
correctly everywhere else: the filter sidebar (which iterates `GENRE_CFG`
automatically), any hackathon card, and the detail page.

No dedicated `/ctf` route exists (unlike `/hackathons`, `/datathons`, etc.) —
creating one would mean a new `page.tsx` with its own metadata/static params
following the pattern of the other 8, which felt like a bigger call than "fix
the mapping bug." Say the word if you want that built out too.

## Map coordinates — real bug, now fixed
`MapPageClient.tsx`'s `visibleHacks` and `selectedHack` state were typed as
plain `Hackathon[]`/`Hackathon | null`, but both actually hold hackathons
augmented with two extra fields (`_lat`/`_lng`) computed a bit earlier in the
component — real coordinates if the hackathon has them, otherwise a
city-centre fallback plus a small random jitter so markers don't stack
exactly on top of each other. The augmentation logic itself was correct; the
state types just didn't reflect it, which is what made `h._lng`/`h._lat`
fail to compile at the one call site (the sidebar list's click-to-fly-to)
where TypeScript's structural typing couldn't paper over the mismatch anymore.

Added a proper `HackathonWithCoords` interface and used it for both pieces of
state instead. Also fixed an adjacent, unrelated small bug on the same data
fetch — `{ status: undefined }` was passed as a filter, which your
`exactOptionalPropertyTypes` config (correctly) rejects; changed to `{}`
since both mean the same thing ("no status filter").

Both confirmed with a full `tsc --noEmit` re-run: exactly these errors gone,
nothing else changed, zero new errors introduced.
