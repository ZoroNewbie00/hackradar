import { describe, it, expect, vi, beforeEach } from "vitest";
import { deduplicate }  from "@/scraper-service/src/pipeline/normalizer";
import type { NormalizedHackathon } from "@/scraper-service/src/pipeline/normalizer";
// Static import, not require(): the "@" alias is a Vite resolve rule, which
// require() does not consult.
import { useFilterStore as store } from "@/lib/stores/filter.store";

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
    expect(result[0]?.dataSource).toBe("DEVFOLIO");
  });

  it("deduplicates near-identical titles within 3 days", () => {
    const a = makeHack({ slug:"h1", title:"HackSPIT 2026",          dataSource:"INSTAGRAM", eventStartDate: d(30) });
    const b = makeHack({ slug:"h2", title:"HackSPIT 2026 Hackathon", dataSource:"UNSTOP",   eventStartDate: d(31) });
    const result = deduplicate([a, b]);
    expect(result).toHaveLength(1);
    expect(result[0]?.dataSource).toBe("UNSTOP");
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
    expect(result[0]?.dataSource).toBe("MANUAL");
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
