// components/pages/DiscoveryPageClient.tsx
// Filter sidebar + virtual-scroll hackathon grid
//
// CHANGES:
//  - Sidebar now behaves as a mobile drawer below 860px: a backdrop renders
//    behind it (click to close) instead of squeezing the grid, and it defaults
//    to closed on first mobile load / open on desktop.
// ═══════════════════════════════════════════════════════════════

"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { X, LayoutGrid, List, Filter } from "lucide-react";
import { HackathonGrid } from "@/components/hackathon/HackathonGrid";
import { FilterSidebar, SIDEBAR_MOBILE_QUERY } from "@/components/ui/FilterSidebar";
import { LaserButton } from "@/components/ui/LaserButton";
import { useFilterStore, useActiveFilterCount, useViewMode, useFilterActions } from "@/lib/stores/filter.store";
import { useMediaQuery } from "@/lib/hooks/utils";
import { GENRE_COLORS, GENRE_LABELS, CITY_LABELS } from "@/lib/utils";
import type { Hackathon, HackathonGenre } from "@/lib/hooks/use-hackathons";
import type { FilterState } from "@/lib/stores/filter.store";

interface DiscoveryPageClientProps {
  initialFilters?: Partial<FilterState>;
  genreLabel?: string;
  accentColor?: string;
}

export function DiscoveryPageClient({ initialFilters, genreLabel, accentColor = "#00D4FF" }: DiscoveryPageClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const filters = useFilterStore();
  const activeCount = useActiveFilterCount();
  const view = useViewMode();
  const actions = useFilterActions();
  const isMobile = useMediaQuery(SIDEBAR_MOBILE_QUERY);

  // Seed the store from this page's own filters. The store survives
  // client-side navigation, so without this a genre picked on /hackathons
  // stays applied on /ideathons — the page prefetches one genre server-side
  // while the client queries another. Keyed on pathname so it re-seeds when
  // you move between genre pages but doesn't fight your own toggling here.
  const seededPath = useRef<string | null>(null);
  useEffect(() => {
    if (seededPath.current === pathname) return;
    seededPath.current = pathname;
    actions.applyPageFilters(initialFilters ?? {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Default the sidebar to closed on mobile / open on desktop the first time
  // each layout is seen, without fighting the user's own toggle afterward.
  const lastLayoutRef = useRef<boolean | null>(null);
  useEffect(() => {
    if (lastLayoutRef.current === null) {
      filters.setSidebarOpen(!isMobile);
    } else if (lastLayoutRef.current !== isMobile) {
      filters.setSidebarOpen(!isMobile);
    }
    lastLayoutRef.current = isMobile;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile]);

  const handleCardClick = useCallback(
    (hack: Hackathon) => {
      router.push(`/hackathons/${hack.slug}`);
    },
    [router]
  );

  // Active filter pills (genres + cities)
  const pills = [
    ...filters.genres.map((g) => ({
      key: `genre:${g}`,
      label: GENRE_LABELS[g] ?? g,
      color: GENRE_COLORS[g] ?? "#00D4FF",
      onRemove: () => actions.toggleGenre(g as HackathonGenre),
    })),
    ...filters.cities.map((c) => ({
      key: `city:${c}`,
      label: CITY_LABELS[c] ?? c,
      color: "#6B7A99",
      onRemove: () => actions.toggleCity(c as any),
    })),
    ...(filters.fee !== "all"
      ? [
          {
            key: "fee",
            label: filters.fee === "free" ? "Free Only" : "Paid Only",
            color: "#6B7A99",
            onRemove: () => actions.setFee("all"),
          },
        ]
      : []),
  ];

  return (
    // 100dvh, not 100vh: on mobile browsers 100vh includes the collapsing URL
    // bar, so the last row of cards sits permanently below the fold.
    <div style={{ display: "flex", height: "calc(100dvh - 60px)", overflow: "hidden", position: "relative", zIndex: 1 }}>
      {/* Backdrop — mobile drawer mode only */}
      {isMobile && filters.sidebarOpen && (
        <div
          onClick={() => filters.setSidebarOpen(false)}
          aria-hidden="true"
          style={{ position: "fixed", inset: 0, zIndex: 390, background: "rgba(5,5,8,0.6)", backdropFilter: "blur(2px)" }}
        />
      )}

      {/* Filter sidebar */}
      <FilterSidebar />

      {/* Main content */}
      <main style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", minWidth: 0 }} aria-label="Hackathon listings">
        {/* Toolbar */}
        <div style={{ padding: isMobile ? "12px 16px 10px" : "16px 28px 12px", borderBottom: "1px solid #1C1E2E", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", flexShrink: 0 }}>
          {/* Filter toggle */}
          <button
            onClick={() => filters.setSidebarOpen(!filters.sidebarOpen)}
            aria-label="Toggle filters"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              background: activeCount > 0 ? "rgba(0,212,255,0.1)" : "transparent",
              border: `1px solid ${activeCount > 0 ? "rgba(0,212,255,0.4)" : "#1C1E2E"}`,
              borderRadius: 6,
              color: activeCount > 0 ? "#00D4FF" : "#6B7A99",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Filter size={13} />
            Filters
            {activeCount > 0 && <span style={{ background: "#00D4FF", color: "#050508", borderRadius: 10, padding: "1px 6px", fontSize: 11, fontWeight: 800 }}>{activeCount}</span>}
          </button>

          {/* Page title if genre-specific */}
          {genreLabel && (
            <h1 style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, color: "#F0F4FF", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 4, height: 20, background: accentColor, borderRadius: 2, display: "inline-block" }} />
              {genreLabel}s
            </h1>
          )}

          {/* Active filter pills */}
          {pills.map((pill) => (
            <span key={pill.key} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 8px 3px 10px", background: `${pill.color}15`, border: `1px solid ${pill.color}44`, borderRadius: 4, fontSize: 12, color: pill.color }}>
              {pill.label}
              <button
                onClick={pill.onRemove}
                aria-label={`Remove ${pill.label} filter`}
                style={{ background: "transparent", border: "none", color: pill.color, cursor: "pointer", padding: 0, display: "flex" }}
              >
                <X size={11} />
              </button>
            </span>
          ))}

          {activeCount > 0 && (
            <button onClick={actions.clearAll} style={{ fontSize: 12, color: "#3D4466", background: "transparent", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
              <X size={11} /> Clear all
            </button>
          )}

          {/* Right side: sort + view */}
          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            <select
              value={filters.sort}
              onChange={(e) => actions.setSort(e.target.value as any)}
              aria-label="Sort events"
              style={{ padding: "6px 10px", background: "#0A0B12", border: "1px solid #1C1E2E", borderRadius: 6, color: "#6B7A99", fontSize: 12, cursor: "pointer", outline: "none" }}
            >
              {[["closing", "Closing Soon"], ["date", "Event Date"], ["prize", "Prize Pool"], ["newest", "Newest"]].map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>

            <div style={{ display: "flex", gap: 2 }}>
              {([["grid", <LayoutGrid size={14} key="g" />], ["list", <List size={14} key="l" />]] as const).map(([v, icon]) => (
                <button
                  key={v}
                  onClick={() => actions.setView(v as any)}
                  aria-label={`${v} view`}
                  style={{ padding: "6px 9px", background: view === v ? "rgba(0,212,255,0.1)" : "transparent", border: `1px solid ${view === v ? "rgba(0,212,255,0.4)" : "#1C1E2E"}`, borderRadius: 5, color: view === v ? "#00D4FF" : "#3D4466", cursor: "pointer" }}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Grid */}
        <HackathonGrid onCardClick={handleCardClick} view={view} />
      </main>
    </div>
  );
}
