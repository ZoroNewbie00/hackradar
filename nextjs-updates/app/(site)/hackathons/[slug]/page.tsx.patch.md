# app/(site)/hackathons/[slug]/page.tsx — one small change needed

`generateMetadata` in this file currently always sets `openGraph.images`
explicitly:

```ts
openGraph: {
  title:       hack.title,
  description: `${hack.shortDescription} · Organised by ${hack.organizer}`,
  images:      hack.coverImage ? [hack.coverImage] : ["/og-image.png"],
},
```

Next.js only falls back to the new `opengraph-image.tsx` file (in the same
folder) when `generateMetadata` does **not** set `openGraph.images` at all —
if it's set explicitly, that always wins, so the new dynamic image would
silently never be used.

Change it to omit `images` when there's no real cover photo, so the dynamic,
on-brand generated image (title, genre, prize, closing date) is used instead
of the generic site-wide fallback:

```ts
openGraph: {
  title:       hack.title,
  description: `${hack.shortDescription} · Organised by ${hack.organizer}`,
  ...(hack.coverImage ? { images: [hack.coverImage] } : {}),
},
```

That's the only change — everything else in this file (generateStaticParams,
the page component, data fetching) stays exactly as-is.
