// ═══════════════════════════════════════════════════════════════
// lib/hooks/utils.ts  — Shared utility hooks
// ═══════════════════════════════════════════════════════════════

import { useEffect, useRef, useState, useCallback } from "react";

/**
 * useDebounce
 * Delays updating a value until the user has stopped typing.
 * Used in SearchBar to avoid firing a query on every keystroke.
 *
 * @param value  The rapidly changing value (search input)
 * @param delay  Milliseconds to wait (default 300ms)
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/**
 * useIntersectionObserver
 * Fires a callback once when an element enters the viewport.
 * Used to trigger AnimatedNumber count-up on the hero stats section.
 *
 * @param threshold  0–1, fraction of element visible to trigger (default 0.3)
 * @param once       If true (default), unobserves after first trigger
 */
export function useIntersectionObserver(
  threshold = 0.3,
  once      = true,
): [React.RefCallback<HTMLElement>, boolean] {
  const [visible, setVisible] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const ref = useCallback((node: HTMLElement | null) => {
    if (observerRef.current) observerRef.current.disconnect();
    if (!node) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          if (once) observerRef.current?.disconnect();
        } else if (!once) {
          setVisible(false);
        }
      },
      { threshold }
    );

    observerRef.current.observe(node);
  }, [threshold, once]);

  return [ref, visible];
}

/**
 * useOnClickOutside
 * Detects clicks outside a referenced element.
 * Used to close search dropdowns, filter drawers, modals.
 */
export function useOnClickOutside<T extends HTMLElement>(
  handler: () => void,
): React.RefObject<T> {
  const ref = useRef<T>(null);

  useEffect(() => {
    const listener = (e: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(e.target as Node)) return;
      handler();
    };

    document.addEventListener("mousedown",  listener);
    document.addEventListener("touchstart", listener);
    return () => {
      document.removeEventListener("mousedown",  listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [handler]);

  return ref;
}

/**
 * useCountdown
 * Live countdown to a target date, updating every second.
 * Powers CountdownTimer on all hackathon cards.
 *
 * Returns: { d, h, m, s, ms } — days/hours/minutes/seconds/total-ms remaining
 */
export interface CountdownResult {
  d:  number;
  h:  number;
  m:  number;
  s:  number;
  ms: number;
}

export function useCountdown(target: Date | string): CountdownResult {
  const targetMs = typeof target === "string" ? new Date(target).getTime() : target.getTime();

  const calc = (): CountdownResult => {
    const diff = targetMs - Date.now();
    if (diff <= 0) return { d:0, h:0, m:0, s:0, ms:0 };
    return {
      d:  Math.floor(diff / 86_400_000),
      h:  Math.floor((diff % 86_400_000) / 3_600_000),
      m:  Math.floor((diff % 3_600_000)  / 60_000),
      s:  Math.floor((diff % 60_000)     / 1_000),
      ms: diff,
    };
  };

  const [t, setT] = useState<CountdownResult>(calc);

  useEffect(() => {
    const iv = setInterval(() => setT(calc()), 1_000);
    return () => clearInterval(iv);
  }, [targetMs]);

  return t;
}

/**
 * useAnimatedNumber
 * Counts up from 0 to target with an ease-out-cubic curve.
 * Triggered when the element enters the viewport.
 */
export function useAnimatedNumber(target: number, duration = 2000): [number, React.RefCallback<HTMLElement>] {
  const [val, setVal]           = useState(0);
  const [ref, visible]          = useIntersectionObserver(0.3, true);
  const hasStarted              = useRef(false);

  useEffect(() => {
    if (!visible || hasStarted.current) return;
    hasStarted.current = true;

    const t0   = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - t0) / duration, 1);
      const e = 1 - Math.pow(1 - p, 3); // ease-out-cubic
      setVal(Math.round(e * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [visible, target, duration]);

  return [val, ref];
}

/**
 * useLocalStorage
 * Safely reads/writes localStorage with SSR guard and JSON serialization.
 * Used for user preferences (view mode, city preference).
 */
export function useLocalStorage<T>(key: string, initial: T): [T, (v: T) => void] {
  const [state, setState] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const item = localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initial;
    } catch {
      return initial;
    }
  });

  const setValue = useCallback((value: T) => {
    setState(value);
    if (typeof window !== "undefined") {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ }
    }
  }, [key]);

  return [state, setValue];
}

/**
 * useCopyToClipboard
 * Returns [copied, copyFn]. copied auto-resets to false after 2s.
 * Used for share button on hackathon detail pages.
 */
export function useCopyToClipboard(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);

  const copy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  return [copied, copy];
}

/**
 * useScrollProgress
 * Returns 0–1 representing scroll progress through the page.
 * Used for the reading progress bar on detail pages.
 */
export function useScrollProgress(): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handler = () => {
      const el     = document.documentElement;
      const scroll = el.scrollTop  || document.body.scrollTop;
      const total  = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? scroll / total : 0);
    };

    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return progress;
}

/**
 * useMediaQuery
 * Reactive media query hook. Used for responsive sidebar behaviour.
 *
 * @example
 *   const isMobile = useMediaQuery("(max-width: 640px)");
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq      = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [query]);

  return matches;
}


// ═══════════════════════════════════════════════════════════════
// lib/env.ts  — Environment variable validation at startup
// If a required variable is missing, Next.js build fails fast.
// ═══════════════════════════════════════════════════════════════

import { z } from "zod";

const serverEnvSchema = z.object({
  // Supabase
  DATABASE_URL:               z.string().url(),
  DIRECT_URL:                 z.string().url(),

  // Upstash Redis
  UPSTASH_REDIS_REST_URL:     z.string().url(),
  UPSTASH_REDIS_REST_TOKEN:   z.string().min(20),

  // Meilisearch
  MEILISEARCH_HOST:           z.string().url(),
  MEILISEARCH_API_KEY:        z.string().min(10),

  // Auth
  CLERK_SECRET_KEY:           z.string().startsWith("sk_"),
  CLERK_WEBHOOK_SECRET:       z.string().startsWith("whsec_"),

  // OpenAI (enricher)
  OPENAI_API_KEY:             z.string().startsWith("sk-"),

  // Scraper microservice
  SCRAPER_SERVICE_URL:        z.string().url(),
  SCRAPER_INTERNAL_SECRET:    z.string().min(32),

  // Apify (Instagram scraper)
  APIFY_TOKEN:                z.string().min(20),

  // Email
  RESEND_API_KEY:             z.string().startsWith("re_"),

  // Cron auth
  CRON_SECRET:                z.string().min(32),

  // Monitoring
  NEXT_PUBLIC_SENTRY_DSN:     z.string().url().optional(),
  SENTRY_AUTH_TOKEN:          z.string().optional(),
  AXIOM_TOKEN:                z.string().optional(),

  // Node env
  NODE_ENV:                   z.enum(["development", "test", "production"]).default("development"),
});

const clientEnvSchema = z.object({
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
  NEXT_PUBLIC_MAPBOX_TOKEN:          z.string().min(10),
  NEXT_PUBLIC_APP_URL:               z.string().url().default("https://hackradar.in"),
});

// Only validate server env on the server to avoid leaking to client bundle
function validateEnv() {
  if (typeof window !== "undefined") return; // client-side: skip server vars

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("❌  Invalid environment variables:");
    parsed.error.issues.forEach(issue => {
      console.error(`  ${issue.path.join(".")}: ${issue.message}`);
    });
    // In production, throw to prevent a misconfigured deployment from starting
    if (process.env.NODE_ENV === "production") {
      throw new Error("Missing required environment variables. See logs above.");
    }
  }
}

const clientParsed = clientEnvSchema.safeParse({
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  NEXT_PUBLIC_MAPBOX_TOKEN:          process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
  NEXT_PUBLIC_APP_URL:               process.env.NEXT_PUBLIC_APP_URL,
});

export const clientEnv = clientParsed.success ? clientParsed.data : {
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "",
  NEXT_PUBLIC_MAPBOX_TOKEN:          "",
  NEXT_PUBLIC_APP_URL:               "https://hackradar.in",
};

// Called once in next.config.js to validate at build time
export { validateEnv };


// ═══════════════════════════════════════════════════════════════
// scripts/setup-meilisearch.ts
// Run once on first deployment to configure Meilisearch index
// Usage: npx ts-node scripts/setup-meilisearch.ts
// ═══════════════════════════════════════════════════════════════

import { MeiliSearch } from "meilisearch";

async function setupMeilisearch() {
  const client = new MeiliSearch({
    host:   process.env.MEILISEARCH_HOST   ?? "http://localhost:7700",
    apiKey: process.env.MEILISEARCH_API_KEY ?? "masterKey",
  });

  console.log("🔧 Configuring Meilisearch index...");

  // Ensure index exists
  await client.createIndex("hackathons", { primaryKey: "id" });
  const index = client.index("hackathons");

  // Searchable attributes (order = search priority)
  await index.updateSearchableAttributes([
    "title",
    "organizer",
    "shortDescription",
    "tags",
    "subGenre",
    "venueName",
  ]);
  console.log("  ✓ Searchable attributes configured");

  // Filterable (used in filter panels + API)
  await index.updateFilterableAttributes([
    "genre",
    "city",
    "locationType",
    "status",
    "registrationFee",
    "prizeAmount",
    "isFeatured",
    "isVerified",
    "registrationClose",
    "eventStartDate",
    "_geo",
  ]);
  console.log("  ✓ Filterable attributes configured");

  // Sortable
  await index.updateSortableAttributes([
    "registrationClose",
    "eventStartDate",
    "prizeAmount",
    "createdAt",
    "_geo",
  ]);
  console.log("  ✓ Sortable attributes configured");

  // Typo tolerance — be forgiving with college names
  await index.updateTypoTolerance({
    enabled: true,
    minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 },
    disableOnAttributes: ["registrationUrl", "websiteUrl"], // don't typo-correct URLs
  });
  console.log("  ✓ Typo tolerance configured");

  // Ranking rules — relevance first, then registration closing soonest
  await index.updateRankingRules([
    "words",
    "typo",
    "proximity",
    "attribute",
    "sort",
    "exactness",
  ]);
  console.log("  ✓ Ranking rules configured");

  // Faceting limits
  await index.updateFaceting({ maxValuesPerFacet: 20 });
  console.log("  ✓ Faceting configured");

  // Pagination limits (20 per page default)
  await index.updatePagination({ maxTotalHits: 500 });
  console.log("  ✓ Pagination configured");

  // Non-indexed stop words (common English words that pollute search)
  await index.updateStopWords(["the","a","an","in","at","of","for","and","or","by"]);
  console.log("  ✓ Stop words configured");

  // Synonyms — common abbreviations used in MH hackathon scene
  await index.updateSynonyms({
    "vjti":    ["veermata jijabai","vjti mumbai"],
    "spit":    ["sp jain", "spjimr"],
    "djsce":   ["dj sanghvi","d.j. sanghvi"],
    "coep":    ["college of engineering pune"],
    "mitwpu":  ["mit world peace university","mit pune"],
    "kjsieit": ["kj somaiya","k.j. somaiya"],
    "tsec":    ["thadomal shahani"],
    "pict":    ["pune institute of computer technology"],
    "hackathon":   ["hack","hackerspace","hackfest"],
    "ideathon":    ["idea pitch","ideation","pitch competition"],
    "datathon":    ["data challenge","ml challenge","data science competition"],
    "case study":  ["case competition","biz case","business case"],
  });
  console.log("  ✓ Synonyms configured");

  const stats = await index.getStats();
  console.log(`\n✅ Meilisearch setup complete. Documents indexed: ${stats.numberOfDocuments}`);
}

setupMeilisearch().catch(err => {
  console.error("❌ Meilisearch setup failed:", err);
  process.exit(1);
});
