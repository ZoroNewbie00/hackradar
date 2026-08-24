/**
 * /api/search/route.ts
 * Proxies instant-search queries to Meilisearch.
 * We proxy rather than calling Meilisearch from the client directly because:
 *   1. The Meilisearch API key must never be exposed client-side
 *   2. We can add rate limiting and logging here
 *   3. We control the response shape (only return public fields)
 */

import { NextRequest, NextResponse } from "next/server";
import { Ratelimit }                  from "@upstash/ratelimit";
import { Redis }                      from "@upstash/redis";
import { MeiliSearch }                from "meilisearch";
import { z }                          from "zod";

const redis  = Redis.fromEnv();
// Falls back to Meilisearch's default local host: the constructor rejects an
// empty host outright, which failed `next build`'s page-data collection for
// this route whenever MEILISEARCH_HOST wasn't set.
const meili  = new MeiliSearch({
  host:   process.env.MEILISEARCH_HOST ?? "http://localhost:7700",
  apiKey: process.env.MEILISEARCH_API_KEY ?? "",
});

// Stricter rate limit for search — it's cheap but can be abused
const limiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
});

const SearchSchema = z.object({
  q:     z.string().min(2).max(100).trim(),
  limit: z.coerce.number().int().min(1).max(20).default(8),
  genre: z.string().optional(),
  city:  z.string().optional(),
});

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "anon";
  const { success } = await limiter.limit(ip);
  if (!success) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const params = req.nextUrl.searchParams;
  const parsed  = SearchSchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const { q, limit, genre, city } = parsed.data;

  // Build Meilisearch filter string
  const filters: string[] = [];
  if (genre) filters.push(`genre = "${genre}"`);
  if (city)  filters.push(`city = "${city}"`);
  // Always exclude closed events from search results
  filters.push(`status != "CLOSED" AND status != "CANCELLED"`);

  try {
    const index = meili.index("hackathons");
    const result = await index.search(q, {
      limit,
      filter:           filters.join(" AND "),
      attributesToSearchOn: ["title", "organizer", "tags", "shortDescription"],
      attributesToRetrieve: [
        "id","slug","title","shortDescription","genre","city",
        "locationType","status","tags","registrationFee","prizePot",
        "registrationClose","eventStartDate","organizer","isFeatured","isVerified",
      ],
      typoTolerance: { enabled: true, minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 } },
    });

    return NextResponse.json({ hits: result.hits, estimatedTotalHits: result.estimatedTotalHits });
  } catch (err) {
    console.error("[search] Meilisearch error:", err);
    return NextResponse.json({ error: "Search unavailable" }, { status: 503 });
  }
}
