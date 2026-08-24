// app/(site)/hackathons/[slug]/twitter-image.tsx
// Same card as opengraph-image.tsx — Twitter/X falls back to the `og:image`
// meta tag anyway if this file didn't exist, but having it explicit avoids
// relying on that fallback behavior across all platforms.
export { default, alt, size, contentType } from "./opengraph-image";
export const runtime = "nodejs"; // must be a literal here — Next.js can't see it through a re-export
