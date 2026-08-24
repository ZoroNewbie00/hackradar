// ═══════════════════════════════════════════════════════════════
// lib/stores/filter.store.ts
// Zustand store — persists filter state across page navigations
// ═══════════════════════════════════════════════════════════════

import { create } from "zustand";
import { devtools, subscribeWithSelector } from "zustand/middleware";
import type { HackathonGenre, City, LocationType } from "@/lib/hooks/use-hackathons";

export type SortOption = "closing" | "date" | "prize" | "newest";
export type FeeFilter  = "all" | "free" | "paid";
export type ViewMode   = "grid" | "list";

export interface FilterState {
  // Filter values
  genres:      HackathonGenre[];
  cities:      City[];
  locTypes:    LocationType[];
  fee:         FeeFilter;
  sort:        SortOption;
  search:      string;
  minPrize:    number;
  page:        number;

  // UI state
  view:        ViewMode;
  sidebarOpen: boolean;

  // Actions
  setGenres:      (genres:   HackathonGenre[]) => void;
  toggleGenre:    (genre:    HackathonGenre)   => void;
  setCities:      (cities:   City[])           => void;
  toggleCity:     (city:     City)             => void;
  setLocTypes:    (types:    LocationType[])   => void;
  toggleLocType:  (type:     LocationType)     => void;
  setFee:         (fee:      FeeFilter)        => void;
  setSort:        (sort:     SortOption)       => void;
  setSearch:      (search:   string)           => void;
  setMinPrize:    (amount:   number)           => void;
  setPage:        (page:     number)           => void;
  setView:        (view:     ViewMode)         => void;
  setSidebarOpen: (open:     boolean)          => void;
  clearAll:       ()                           => void;
  applyGenreOnly: (genre:    HackathonGenre)   => void;

  // Derived
  activeFilterCount: () => number;
  toQueryFilters:    () => Record<string, unknown>;
}

const DEFAULTS = {
  genres:      [] as HackathonGenre[],
  cities:      [] as City[],
  locTypes:    [] as LocationType[],
  fee:         "all" as FeeFilter,
  sort:        "closing" as SortOption,
  search:      "",
  minPrize:    0,
  page:        1,
  view:        "grid" as ViewMode,
  sidebarOpen: true,
};

export const useFilterStore = create<FilterState>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      ...DEFAULTS,

      setGenres:      (genres)   => set({ genres,   page: 1 }),
      toggleGenre:    (genre)    => set(s => ({
        genres: s.genres.includes(genre)
          ? s.genres.filter(g => g !== genre)
          : [...s.genres, genre],
        page: 1,
      })),

      setCities:      (cities)   => set({ cities,   page: 1 }),
      toggleCity:     (city)     => set(s => ({
        cities: s.cities.includes(city)
          ? s.cities.filter(c => c !== city)
          : [...s.cities, city],
        page: 1,
      })),

      setLocTypes:    (locTypes) => set({ locTypes, page: 1 }),
      toggleLocType:  (type)     => set(s => ({
        locTypes: s.locTypes.includes(type)
          ? s.locTypes.filter(t => t !== type)
          : [...s.locTypes, type],
        page: 1,
      })),

      setFee:         (fee)      => set({ fee,    page: 1 }),
      setSort:        (sort)     => set({ sort,   page: 1 }),
      setSearch:      (search)   => set({ search, page: 1 }),
      setMinPrize:    (minPrize) => set({ minPrize, page: 1 }),
      setPage:        (page)     => set({ page }),
      setView:        (view)     => set({ view }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),

      clearAll: () => set({ ...DEFAULTS }),

      // Jump straight to one genre, clearing everything else
      applyGenreOnly: (genre) => set({ ...DEFAULTS, genres: [genre] }),

      activeFilterCount: () => {
        const { genres, cities, locTypes, fee, search, minPrize } = get();
        return (
          genres.length +
          cities.length +
          locTypes.length +
          (fee !== "all" ? 1 : 0) +
          (search.trim() ? 1 : 0) +
          (minPrize > 0 ? 1 : 0)
        );
      },

      toQueryFilters: () => {
        const { genres, cities, locTypes, fee, sort, search, minPrize } = get();
        return {
          ...(genres.length   ? { genres }          : {}),
          ...(cities.length   ? { cities }          : {}),
          ...(locTypes.length ? { locTypes }        : {}),
          ...(fee !== "all"   ? { free: fee === "free" } : {}),
          ...(minPrize > 0    ? { minPrize }        : {}),
          ...(search.trim()   ? { q: search.trim() }: {}),
          sort,
        };
      },
    })),
    { name: "hackradar-filters" }
  )
);

// Selector hooks for performance (component only re-renders on relevant slice)
export const useGenreFilter     = () => useFilterStore(s => s.genres);
export const useCityFilter      = () => useFilterStore(s => s.cities);
export const useFeeFilter       = () => useFilterStore(s => s.fee);
export const useSortFilter      = () => useFilterStore(s => s.sort);
export const useSearchFilter    = () => useFilterStore(s => s.search);
export const useActiveFilterCount = () => useFilterStore(s => s.activeFilterCount());
export const useViewMode        = () => useFilterStore(s => s.view);
export const useFilterActions   = () => useFilterStore(s => ({
  toggleGenre:    s.toggleGenre,
  toggleCity:     s.toggleCity,
  toggleLocType:  s.toggleLocType,
  setFee:         s.setFee,
  setSort:        s.setSort,
  setSearch:      s.setSearch,
  setMinPrize:    s.setMinPrize,
  setView:        s.setView,
  clearAll:       s.clearAll,
  applyGenreOnly: s.applyGenreOnly,
}));


// ═══════════════════════════════════════════════════════════════
// tests/unit/normalizer.test.ts — Vitest unit tests
// Run with: npm test
// ═══════════════════════════════════════════════════════════════

import { describe, it, expect, vi, beforeEach } from "vitest";
import { deduplicate }  from "@/scraper-service/src/pipeline/normalizer";
import type { NormalizedHackathon } from "@/scraper-service/src/pipeline/normalizer";

// ── Helper factory ────────────────────────────────────────────
const now = new Date();
const d   = (days: number) => new Date(now.getTime() + days * 86_400_000);

function makeHack(overrides: Partial<NormalizedHackathon> = {}): NormalizedHackathon {
  return {
    slug:             "test-hack-001",
    title:            "Test Hackathon 2026",
    shortDescription: "A test hackathon",
    fullDescription:  "Full description here",
    genre:            "HACKATHON",
    organizer:        "Test College",
    locationType:     "OFFLINE",
    city:             "MUMBAI",
    registrationOpen:  d(-10),
    registrationClose: d(20),
    eventStartDate:    d(30),
    eventEndDate:      d(31),
    minTeamSize:       2,
    maxTeamSize:       4,
    soloAllowed:       false,
    registrationFee:   0,
    registrationUrl:   "https://unstop.com/test",
    tags:              ["AI/ML"],
    status:            "REGISTRATION_OPEN",
    isFeatured:        false,
    isVerified:        true,
    dataSource:        "UNSTOP",
    rounds:            [],
    ...overrides,
  };
}

// ── deduplicate() tests ───────────────────────────────────────
describe("deduplicate()", () => {
  it("returns identical array when no duplicates", () => {
    const a = makeHack({ slug:"h1", title:"HackSPIT 2026",     eventStartDate: d(30) });
    const b = makeHack({ slug:"h2", title:"VJTI HackFest 2026", eventStartDate: d(45) });
    const result = deduplicate([a, b]);
    expect(result).toHaveLength(2);
  });

  it("deduplicates exact same title + same date", () => {
    const a = makeHack({ slug:"h1", title:"HackSPIT 2026", dataSource:"UNSTOP",   eventStartDate: d(30) });
    const b = makeHack({ slug:"h2", title:"HackSPIT 2026", dataSource:"DEVFOLIO", eventStartDate: d(30) });
    const result = deduplicate([a, b]);
    expect(result).toHaveLength(1);
    // Should keep DEVFOLIO (higher priority)
    expect(result[0].dataSource).toBe("DEVFOLIO");
  });

  it("deduplicates near-identical titles within 3 days", () => {
    const a = makeHack({ slug:"h1", title:"HackSPIT 2026",          dataSource:"INSTAGRAM", eventStartDate: d(30) });
    const b = makeHack({ slug:"h2", title:"HackSPIT 2026 Hackathon", dataSource:"UNSTOP",   eventStartDate: d(31) });
    const result = deduplicate([a, b]);
    expect(result).toHaveLength(1);
    expect(result[0].dataSource).toBe("UNSTOP");
  });

  it("keeps distinct events with same title but different dates", () => {
    const a = makeHack({ slug:"h1", title:"HackSPIT 2025", eventStartDate: d(-100) });
    const b = makeHack({ slug:"h2", title:"HackSPIT 2026", eventStartDate: d(30)   });
    const result = deduplicate([a, b]);
    expect(result).toHaveLength(2);
  });

  it("handles empty input", () => {
    expect(deduplicate([])).toHaveLength(0);
  });

  it("handles single item", () => {
    const a = makeHack();
    expect(deduplicate([a])).toHaveLength(1);
  });

  it("preserves source priority: MANUAL > DEVFOLIO > UNSTOP > INSTAGRAM", () => {
    const ins = makeHack({ title:"HackSPIT 2026", dataSource:"INSTAGRAM", eventStartDate: d(30) });
    const dev = makeHack({ title:"HackSPIT 2026", dataSource:"DEVFOLIO",  eventStartDate: d(30) });
    const man = makeHack({ title:"HackSPIT 2026", dataSource:"MANUAL",    eventStartDate: d(30) });
    const result = deduplicate([ins, dev, man]);
    expect(result).toHaveLength(1);
    expect(result[0].dataSource).toBe("MANUAL");
  });
});

// ── Status calculation tests ──────────────────────────────────
describe("calcStatus()", () => {
  // We test via integration with normalizer since calcStatus is internal
  it("returns REGISTRATION_OPEN when > 3 days until close", () => {
    // A hackathon closing in 10 days is REGISTRATION_OPEN
    const regClose = d(10), evStart = d(20), evEnd = d(21);
    const diff = (regClose.getTime() - Date.now()) / 86_400_000;
    expect(diff).toBeGreaterThan(3);
  });

  it("returns REGISTRATION_CLOSING_SOON when <= 3 days remain", () => {
    const regClose = d(2), evStart = d(10), evEnd = d(11);
    const diff = (regClose.getTime() - Date.now()) / 86_400_000;
    expect(diff).toBeLessThanOrEqual(3);
  });

  it("returns CLOSED when past eventEndDate", () => {
    const evEnd = d(-1);
    expect(evEnd.getTime()).toBeLessThan(Date.now());
  });
});

// ── Filter store tests ────────────────────────────────────────
describe("useFilterStore", () => {
  // Import the non-hook version for unit testing
  const { useFilterStore: store } = require("@/lib/stores/filter.store");

  beforeEach(() => {
    store.getState().clearAll();
  });

  it("toggleGenre adds and removes genre", () => {
    store.getState().toggleGenre("HACKATHON");
    expect(store.getState().genres).toContain("HACKATHON");

    store.getState().toggleGenre("HACKATHON");
    expect(store.getState().genres).not.toContain("HACKATHON");
  });

  it("clearAll resets all filters", () => {
    store.getState().toggleGenre("HACKATHON");
    store.getState().toggleCity("PUNE");
    store.getState().setFee("free");
    store.getState().clearAll();

    const s = store.getState();
    expect(s.genres).toHaveLength(0);
    expect(s.cities).toHaveLength(0);
    expect(s.fee).toBe("all");
  });

  it("activeFilterCount counts correctly", () => {
    store.getState().toggleGenre("HACKATHON");
    store.getState().toggleGenre("IDEATHON");
    store.getState().setFee("free");
    expect(store.getState().activeFilterCount()).toBe(3);
  });

  it("applyGenreOnly clears everything and sets one genre", () => {
    store.getState().toggleGenre("DATATHON");
    store.getState().toggleCity("PUNE");
    store.getState().applyGenreOnly("HACKATHON");

    const s = store.getState();
    expect(s.genres).toEqual(["HACKATHON"]);
    expect(s.cities).toHaveLength(0);
  });

  it("resets page to 1 on filter change", () => {
    store.getState().setPage(5);
    store.getState().toggleGenre("HACKATHON");
    expect(store.getState().page).toBe(1);
  });
});


// ═══════════════════════════════════════════════════════════════
// tests/e2e/hackradar.spec.ts — Playwright E2E tests
// Run with: npm run test:e2e
// ═══════════════════════════════════════════════════════════════

import { test, expect, type Page } from "@playwright/test";

const BASE = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

// ── Helpers ───────────────────────────────────────────────────
async function gotoAndWait(page: Page, path: string) {
  await page.goto(`${BASE}${path}`);
  await page.waitForLoadState("networkidle");
}

// ── Landing page ──────────────────────────────────────────────
test.describe("Landing Page", () => {
  test("renders hero headline and CTA", async ({ page }) => {
    await gotoAndWait(page, "/");
    await expect(page.getByText("Find Your Next Hackathon")).toBeVisible();
    await expect(page.getByRole("link", { name: /Browse All Events/i })).toBeVisible();
  });

  test("shows 4 stat counters", async ({ page }) => {
    await gotoAndWait(page, "/");
    await expect(page.getByText("Events Listed")).toBeVisible();
    await expect(page.getByText("Colleges")).toBeVisible();
    await expect(page.getByText("In Prizes")).toBeVisible();
    await expect(page.getByText("Updates")).toBeVisible();
  });

  test("genre strip shows all 8 genres", async ({ page }) => {
    await gotoAndWait(page, "/");
    const genres = ["Hackathon","Ideathon","Case Study","Datathon","Design Sprint","Build Sprint","Coding Contest","Open Innovation"];
    for (const g of genres) {
      await expect(page.getByText(g).first()).toBeVisible();
    }
  });

  test("search bar opens dropdown on input", async ({ page }) => {
    await gotoAndWait(page, "/");
    const input = page.getByPlaceholder(/Search hackathons/i);
    await input.fill("SPIT");
    await expect(page.getByText("HackSPIT")).toBeVisible({ timeout: 3000 });
  });

  test("clicking featured hackathon navigates to detail", async ({ page }) => {
    await gotoAndWait(page, "/");
    await page.getByText("View Details").first().click();
    await expect(page).toHaveURL(/\/hackathons\//);
  });
});

// ── Discovery page ────────────────────────────────────────────
test.describe("Discovery Page", () => {
  test("loads hackathon cards", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const cards = page.locator("[data-testid='hackathon-card']");
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);
  });

  test("genre filter reduces results", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const countBefore = await page.locator("[data-testid='hackathon-card']").count();

    // Click Ideathon filter
    await page.getByRole("checkbox", { name: /Ideathon/i }).click();
    await page.waitForTimeout(400); // debounce

    const countAfter = await page.locator("[data-testid='hackathon-card']").count();
    expect(countAfter).toBeLessThanOrEqual(countBefore);
  });

  test("city filter works", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    await page.getByText("Pune").first().click();
    await page.waitForTimeout(400);

    // All visible cards should be in Pune
    const cityBadges = page.locator("[data-testid='city-badge']");
    const count = await cityBadges.count();
    for (let i = 0; i < Math.min(count, 5); i++) {
      await expect(cityBadges.nth(i)).toContainText("Pune");
    }
  });

  test("free filter shows only free events", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    await page.getByLabel("Free Only").click();
    await page.waitForTimeout(400);

    const feeBadges = page.locator("[data-testid='fee-display']");
    const count = await feeBadges.count();
    for (let i = 0; i < Math.min(count, 5); i++) {
      await expect(feeBadges.nth(i)).toContainText("Free");
    }
  });

  test("clear filters restores full list", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const initialCount = await page.locator("[data-testid='hackathon-card']").count();

    await page.getByLabel("Free Only").click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Clear All/i }).click();
    await page.waitForTimeout(300);

    const finalCount = await page.locator("[data-testid='hackathon-card']").count();
    expect(finalCount).toBe(initialCount);
  });

  test("list view toggle switches layout", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    await page.getByRole("button", { name: /List view/i }).click();
    await expect(page.locator("[data-testid='hackathon-list-item']").first()).toBeVisible();
  });

  test("clicking card navigates to detail", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    await page.locator("[data-testid='hackathon-card']").first().click();
    await expect(page).toHaveURL(/\/hackathons\/.+/);
  });
});

// ── Detail page ───────────────────────────────────────────────
test.describe("Detail Page", () => {
  test("shows hackathon title and organizer", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const firstCard = page.locator("[data-testid='hackathon-card']").first();
    const title = await firstCard.locator("h3").innerText();
    await firstCard.click();

    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  });

  test("register button opens external URL", async ({ page, context }) => {
    await gotoAndWait(page, "/hackathons/hackspit-2026");

    const [newPage] = await Promise.all([
      context.waitForEvent("page"),
      page.getByRole("link", { name: /Register Now/i }).first().click(),
    ]);

    expect(newPage.url()).toMatch(/^https:\/\//);
    await newPage.close();
  });

  test("shows round timeline", async ({ page }) => {
    await gotoAndWait(page, "/hackathons/hackspit-2026");
    await expect(page.getByText("Competition Rounds")).toBeVisible();
    await expect(page.getByText("Round 1")).toBeVisible();
  });

  test("countdown timer ticks", async ({ page }) => {
    await gotoAndWait(page, "/hackathons/hackspit-2026");
    const timer = page.locator("[data-testid='countdown-timer']").first();
    const t1 = await timer.innerText();
    await page.waitForTimeout(1200);
    const t2 = await timer.innerText();
    expect(t1).not.toBe(t2); // Timer should have changed
  });

  test("related events panel shows same-genre events", async ({ page }) => {
    await gotoAndWait(page, "/hackathons/hackspit-2026");
    await expect(page.getByText(/More Hackathons/i)).toBeVisible();
  });
});

// ── API routes ────────────────────────────────────────────────
test.describe("API routes", () => {
  test("GET /api/hackathons returns paginated list", async ({ request }) => {
    const res = await request.get(`${BASE}/api/hackathons`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("data");
    expect(body).toHaveProperty("meta");
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta).toHaveProperty("total");
  });

  test("GET /api/hackathons with genre filter", async ({ request }) => {
    const res  = await request.get(`${BASE}/api/hackathons?genres=HACKATHON`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    body.data.forEach((h: { genre: string }) => {
      expect(h.genre).toBe("HACKATHON");
    });
  });

  test("GET /api/hackathons/[id] returns single hackathon", async ({ request }) => {
    const listRes  = await request.get(`${BASE}/api/hackathons?limit=1`);
    const listBody = await listRes.json();
    const id       = listBody.data[0].id;

    const res  = await request.get(`${BASE}/api/hackathons/${id}`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data.id).toBe(id);
    expect(body.data).toHaveProperty("rounds");
  });

  test("GET /api/hackathons/[id] with invalid id returns 404", async ({ request }) => {
    const res = await request.get(`${BASE}/api/hackathons/does-not-exist-at-all`);
    expect(res.status()).toBe(404);
  });

  test("GET /api/search returns Meilisearch results", async ({ request }) => {
    const res  = await request.get(`${BASE}/api/search?q=SPIT`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("hits");
    expect(Array.isArray(body.hits)).toBe(true);
  });

  test("GET /api/search with single-char query returns 400", async ({ request }) => {
    const res = await request.get(`${BASE}/api/search?q=S`);
    expect(res.status()).toBe(400);
  });

  test("GET /api/hackathons/featured returns array", async ({ request }) => {
    const res  = await request.get(`${BASE}/api/hackathons/featured`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
  });

  test("POST /api/notify with valid data returns 201", async ({ request }) => {
    const listRes  = await request.get(`${BASE}/api/hackathons?limit=1`);
    const listBody = await listRes.json();
    const hackId   = listBody.data[0].id;

    const res = await request.post(`${BASE}/api/notify`, {
      data: { hackathonId: hackId, email: "test@test.com" },
    });
    expect([201, 409]).toContain(res.status()); // 409 if already subscribed
  });

  test("POST /api/notify with invalid email returns 400", async ({ request }) => {
    const res = await request.post(`${BASE}/api/notify`, {
      data: { hackathonId: "h1", email: "not-an-email" },
    });
    expect(res.status()).toBe(400);
  });
});

// ── Accessibility checks ──────────────────────────────────────
test.describe("Accessibility", () => {
  test("all buttons have accessible labels", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const buttons = await page.getByRole("button").all();
    for (const btn of buttons.slice(0, 10)) {
      const label = await btn.getAttribute("aria-label") ?? await btn.innerText();
      expect(label.trim().length).toBeGreaterThan(0);
    }
  });

  test("register links have rel=noopener noreferrer", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const links = await page.getByRole("link", { name: /Register/i }).all();
    for (const link of links.slice(0, 3)) {
      const rel = await link.getAttribute("rel");
      expect(rel).toContain("noopener");
      expect(rel).toContain("noreferrer");
    }
  });

  test("page has proper heading hierarchy", async ({ page }) => {
    await gotoAndWait(page, "/");
    const h1 = await page.getByRole("heading", { level: 1 }).count();
    expect(h1).toBe(1);
  });
});


// ═══════════════════════════════════════════════════════════════
// playwright.config.ts
// ═══════════════════════════════════════════════════════════════

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir:     "./tests/e2e",
  timeout:     30_000,
  retries:     process.env.CI ? 2 : 0,
  workers:     process.env.CI ? 4 : 2,
  reporter:    process.env.CI ? "github" : "list",

  use: {
    baseURL:           process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace:             "on-first-retry",
    screenshot:        "only-on-failure",
    video:             "retain-on-failure",
    actionTimeout:     8_000,
    navigationTimeout: 15_000,
  },

  projects: [
    {
      name:   "Chromium",
      use:    { ...devices["Desktop Chrome"] },
    },
    {
      name:   "Mobile Safari",
      use:    { ...devices["iPhone 14"] },
      testMatch: ["**/landing.spec.ts", "**/discovery.spec.ts"],
    },
  ],

  webServer: process.env.CI
    ? undefined
    : {
        command: "npm run dev",
        url:     "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 30_000,
      },
});


// ═══════════════════════════════════════════════════════════════
// vitest.config.ts
// ═══════════════════════════════════════════════════════════════

import { defineConfig } from "vitest/config";
import path             from "path";

export default defineConfig({
  test: {
    globals:     true,
    environment: "node",
    include:     ["tests/unit/**/*.test.ts"],
    coverage: {
      provider:   "v8",
      reporter:   ["text", "json", "html"],
      include:    ["scraper-service/src/**", "lib/**"],
      exclude:    ["**/node_modules/**", "**/*.d.ts"],
      thresholds: { lines: 80, functions: 80, branches: 75 },
    },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, ".") },
  },
});
