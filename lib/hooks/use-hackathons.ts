/**
 * use-hackathons.ts
 * TanStack Query v5 hooks — the complete frontend data layer.
 *
 * Three hooks:
 *   useHackathons()        — paginated list with filters (for /discover)
 *   useInfiniteHackathons()— infinite-scroll variant (for /hackathons listing)
 *   useHackathon(slug)     — single record (for /hackathons/[slug])
 *   useFeaturedHackathons()— featured carousel (landing page)
 *   useSearchHackathons()  — Meilisearch instant search
 *
 * Caching strategy:
 *   - List:     staleTime 5 min, gcTime 30 min, refetchOnWindowFocus true
 *   - Detail:   staleTime 10 min, gcTime 60 min
 *   - Search:   staleTime 30 sec (near real-time feel)
 *   - Featured: staleTime 30 min (very stable data)
 */

import {
  useQuery,
  useInfiniteQuery,
  useQueryClient,
  type UseQueryOptions,
  type InfiniteData,
} from "@tanstack/react-query";

// ─── Types ────────────────────────────────────────────────────────────────────

export type HackathonGenre =
  | "HACKATHON" | "IDEATHON" | "CASE_STUDY" | "DATATHON"
  | "DESIGN_SPRINT" | "BUILD_SPRINT" | "CODING_CONTEST" | "OPEN_INNOVATION" | "CTF";

export type HackathonStatus =
  | "UPCOMING" | "REGISTRATION_OPEN" | "REGISTRATION_CLOSING_SOON"
  | "ONGOING"  | "RESULTS_PENDING"   | "CLOSED" | "CANCELLED";

export type City = "MUMBAI" | "NAVI_MUMBAI" | "PUNE" | "DELHI" | "NATIONAL" | "OTHER";
export type LocationType = "ONLINE" | "OFFLINE" | "HYBRID";

export interface Round {
  roundNumber:     number;
  name:            string;
  description?:    string | null;
  startDate?:      string | null;  // ISO string from JSON
  endDate?:        string | null;
  isOnline:        boolean;
  submissionType?: string | null;
}

export interface College {
  name:             string;
  shortName:        string;
  instagramHandle?: string | null;
  website?:         string | null;
}

export interface Hackathon {
  id:               string;
  slug:             string;
  title:            string;
  shortDescription: string;
  genre:            HackathonGenre;
  subGenre?:        string | null;
  organizer:        string;
  organizerLogo?:   string | null;
  locationType:     LocationType;
  venueName?:       string | null;
  venueAddress?:    string | null;
  city:             City;
  latitude?:        number | null;
  longitude?:       number | null;
  registrationOpen:  string;  // ISO
  registrationClose: string;
  eventStartDate:    string;
  eventEndDate:      string;
  minTeamSize:       number;
  maxTeamSize:       number;
  soloAllowed:       boolean;
  registrationFee:   number;
  prizePot?:         string | null;
  prizeBreakdown?:   Record<string, string> | null;
  registrationUrl:   string;
  websiteUrl?:       string | null;
  instagramUrl?:     string | null;
  tags:              string[];
  coverImage?:       string | null;
  thumbnailImage?:   string | null;
  status:            HackathonStatus;
  isFeatured:        boolean;
  isVerified:        boolean;
  rounds:            Round[];
  college?:          College | null;
}

export interface HackathonListMeta {
  total:   number;
  page:    number;
  limit:   number;
  hasMore: boolean;
}

export interface HackathonListResponse {
  data: Hackathon[];
  meta: HackathonListMeta;
}

// ─── Filters (mirrors Zod schema in route handler) ────────────────────────────

export interface HackathonFilters {
  genres?:      HackathonGenre[];
  cities?:      City[];
  locationType?: LocationType;
  status?:       HackathonStatus;
  free?:         boolean;
  minPrize?:     number;
  from?:         Date;
  to?:           Date;
  q?:            string;
  featured?:     boolean;
  sort?:         "closing" | "date" | "prize" | "newest";
  limit?:        number;
}

// ─── Query key factory ────────────────────────────────────────────────────────
// Deterministic, hierarchical keys for granular cache invalidation.

export const hackathonKeys = {
  all:      ()                           => ["hackathons"] as const,
  lists:    ()                           => [...hackathonKeys.all(), "list"] as const,
  list:     (filters: HackathonFilters)  => [...hackathonKeys.lists(), filters] as const,
  featured: ()                           => [...hackathonKeys.all(), "featured"] as const,
  detail:   (slug: string)               => [...hackathonKeys.all(), "detail", slug] as const,
  search:   (q: string)                  => [...hackathonKeys.all(), "search", q] as const,
};

// ─── Fetchers ─────────────────────────────────────────────────────────────────

function buildQueryString(filters: HackathonFilters & { page?: number }): string {
  const p = new URLSearchParams();
  if (filters.genres?.length) p.set("genres", filters.genres.join(","));
  if (filters.cities?.length) p.set("cities", filters.cities.join(","));
  if (filters.locationType)   p.set("locationType", filters.locationType);
  if (filters.status)         p.set("status", filters.status);
  if (filters.free !== undefined) p.set("free", String(filters.free));
  if (filters.minPrize)       p.set("minPrize", String(filters.minPrize));
  if (filters.from)           p.set("from", filters.from.toISOString());
  if (filters.to)             p.set("to",   filters.to.toISOString());
  if (filters.q?.trim())      p.set("q",    filters.q.trim());
  if (filters.featured !== undefined) p.set("featured", String(filters.featured));
  if (filters.sort)           p.set("sort",  filters.sort);
  if (filters.limit)          p.set("limit", String(filters.limit));
  if (filters.page)           p.set("page",  String(filters.page));
  return p.toString();
}

async function fetchHackathons(
  filters: HackathonFilters,
  page    = 1,
): Promise<HackathonListResponse> {
  const qs  = buildQueryString({ ...filters, page });
  const res = await fetch(`/api/hackathons?${qs}`, {
    // Cache header instructs the browser to cache for 5 min
    headers: { "Accept": "application/json" },
    next:    { revalidate: 300 },  // Next.js 14 fetch cache
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }

  return res.json();
}

async function fetchHackathon(slug: string): Promise<Hackathon> {
  const res = await fetch(`/api/hackathons/${encodeURIComponent(slug)}`, {
    headers: { "Accept": "application/json" },
    next:    { revalidate: 600 },
  });

  if (!res.ok) {
    if (res.status === 404) throw new Error("Hackathon not found");
    throw new Error(`HTTP ${res.status}`);
  }

  const body: { data: Hackathon } = await res.json();
  return body.data;
}

// Meilisearch proxy search
async function searchHackathons(q: string): Promise<Hackathon[]> {
  if (!q.trim()) return [];
  const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=8`, {
    headers: { "Accept": "application/json" },
  });
  if (!res.ok) return [];
  const body: { hits: Hackathon[] } = await res.json();
  return body.hits;
}

// ─── useHackathons (paginated) ────────────────────────────────────────────────

export function useHackathons(
  filters: HackathonFilters = {},
  page    = 1,
  options?: Partial<UseQueryOptions<HackathonListResponse>>,
) {
  return useQuery<HackathonListResponse>({
    queryKey:   hackathonKeys.list({ ...filters, page } as HackathonFilters),
    queryFn:    () => fetchHackathons(filters, page),
    staleTime:  5 * 60 * 1000,   // 5 min
    gcTime:     30 * 60 * 1000,  // 30 min
    ...options,
  });
}

// ─── useInfiniteHackathons (infinite scroll) ──────────────────────────────────

export function useInfiniteHackathons(filters: HackathonFilters = {}) {
  return useInfiniteQuery<
    HackathonListResponse,
    Error,
    InfiniteData<HackathonListResponse>,
    ReturnType<typeof hackathonKeys.list>,
    number
  >({
    queryKey:        hackathonKeys.list(filters),
    queryFn:         ({ pageParam }) => fetchHackathons(filters, pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasMore ? lastPage.meta.page + 1 : undefined,
    staleTime:  5 * 60 * 1000,
    gcTime:     30 * 60 * 1000,
    // Refetch active queries when the window regains focus
    // so countdowns + statuses reflect reality after tab-switch
    refetchOnWindowFocus: true,
  });
}

// ─── useHackathon (single detail) ─────────────────────────────────────────────

export function useHackathon(slug: string) {
  const qc = useQueryClient();

  return useQuery<Hackathon>({
    queryKey:  hackathonKeys.detail(slug),
    queryFn:   () => fetchHackathon(slug),
    staleTime: 10 * 60 * 1000,
    gcTime:    60 * 60 * 1000,
    // Optimistic: try to seed from the list cache before fetching
    initialData: () => {
      const allLists = qc.getQueriesData<HackathonListResponse>({
        queryKey: hackathonKeys.lists(),
      });
      for (const [, data] of allLists) {
        const match = data?.data.find(h => h.slug === slug);
        if (match) return match;
      }
      return undefined;
    },
    initialDataUpdatedAt: () => {
      // Mark initial data as stale immediately so we still refetch
      return qc.getQueryState(hackathonKeys.lists())?.dataUpdatedAt ?? 0;
    },
  });
}

// ─── useFeaturedHackathons ────────────────────────────────────────────────────

export function useFeaturedHackathons() {
  return useQuery<Hackathon[]>({
    queryKey:  hackathonKeys.featured(),
    queryFn:   async () => {
      const res = await fetch("/api/hackathons/featured");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body: { data: Hackathon[] } = await res.json();
      return body.data;
    },
    staleTime: 30 * 60 * 1000,  // Featured events don't change often
    gcTime:    60 * 60 * 1000,
  });
}

// ─── useSearchHackathons (Meilisearch instant search) ─────────────────────────

export function useSearchHackathons(q: string) {
  return useQuery<Hackathon[]>({
    queryKey:  hackathonKeys.search(q),
    queryFn:   () => searchHackathons(q),
    enabled:   q.trim().length >= 2,
    staleTime: 30 * 1000,        // 30 sec — search results can update quickly
    gcTime:    5 * 60 * 1000,
    // Don't show stale search results from a different query
    // v5 passes the previous Query object here, not the key — reach through
    // .queryKey to get at it. (Indexing the Query directly always yielded
    // undefined, so the placeholder never applied and results flashed empty.)
    placeholderData: (prev, prevQuery) => {
      const prevQ = prevQuery?.queryKey?.[3] as string | undefined;
      return prevQ?.startsWith(q.slice(0, -1)) ? prev : undefined;
    },
  });
}

// ─── Prefetch helpers (call in server components / page.tsx) ──────────────────
/**
 * Use these in Next.js 14 server components to pre-populate the query cache
 * before the page hydrates. This gives us RSC streaming + TanStack Query together.
 *
 * Usage in page.tsx:
 *   import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
 *   import { prefetchHackathons } from "@/lib/hooks/use-hackathons";
 *
 *   export default async function HackathonsPage({ searchParams }) {
 *     const qc = new QueryClient();
 *     await prefetchHackathons(qc, { genres: ["HACKATHON"] });
 *     return (
 *       <HydrationBoundary state={dehydrate(qc)}>
 *         <HackathonsClient />
 *       </HydrationBoundary>
 *     );
 *   }
 */

import type { QueryClient } from "@tanstack/react-query";

export async function prefetchHackathons(
  queryClient: QueryClient,
  filters:     HackathonFilters = {},
  page         = 1,
): Promise<void> {
  await queryClient.prefetchQuery({
    queryKey: hackathonKeys.list({ ...filters, page } as HackathonFilters),
    queryFn:  () => fetchHackathons(filters, page),
    staleTime:5 * 60 * 1000,
  });
}

export async function prefetchHackathon(
  queryClient: QueryClient,
  slug:        string,
): Promise<void> {
  await queryClient.prefetchQuery({
    queryKey:  hackathonKeys.detail(slug),
    queryFn:   () => fetchHackathon(slug),
    staleTime: 10 * 60 * 1000,
  });
}
