import { MeiliSearch } from "meilisearch";

declare global {
  // eslint-disable-next-line no-var
  var _meili: MeiliSearch | undefined;
}

/**
 * Singleton Meilisearch client — reused across Next.js API route
 * invocations to avoid creating a new connection on every request.
 *
 * Note: in development, Next.js hot-reload recreates module instances,
 * so we pin to `globalThis` the same way we do with Prisma.
 */
export const meili: MeiliSearch =
  global._meili ??
  new MeiliSearch({
    // Default host, not a bare assertion: the constructor throws on an empty
    // host, and this module is imported during the production build.
    host:   process.env.MEILISEARCH_HOST ?? "http://localhost:7700",
    apiKey: process.env.MEILISEARCH_API_KEY ?? "",
  });

if (process.env.NODE_ENV !== "production") {
  global._meili = meili;
}

/**
 * The hackathons search index — typed accessor.
 * Use this everywhere instead of `meili.index("hackathons")`.
 */
export const hackathonIndex = meili.index("hackathons");

/**
 * healthCheck
 * Returns true if Meilisearch is reachable — used in admin scraper panel.
 */
export async function meilisearchHealthy(): Promise<boolean> {
  try {
    const { status } = await meili.health();
    return status === "available";
  } catch {
    return false;
  }
}
