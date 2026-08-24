// components/ui/FilterSidebar.tsx
// Glassmorphism filter panel — genre, city, location, fee, sort.
// Reads from and writes to Zustand filter store.
//
// CHANGES:
//  - Added a header row with a small ✕ close button (calls setSidebarOpen(false)).
//  - Below 860px it now renders as a fixed slide-in drawer instead of squeezing
//    the grid next to it — DiscoveryPageClient renders the matching backdrop.
// ═══════════════════════════════════════════════════════════════

"use client";

import { Search, X } from "lucide-react";
import { useFilterStore, useFilterActions, useActiveFilterCount } from "@/lib/stores/filter.store";
import { GENRE_CFG } from "@/components/ui/Badges";
import { CITY_LABELS } from "@/lib/utils";
import { useMediaQuery } from "@/lib/hooks/utils";
import type { HackathonGenre } from "@/lib/hooks/use-hackathons";

const CITY_KEYS = ["MUMBAI", "NAVI_MUMBAI", "PUNE", "DELHI", "NATIONAL"] as const;
const LOC_KEYS = ["OFFLINE", "ONLINE", "HYBRID"] as const;
const LOC_LABELS = { OFFLINE: "Offline", ONLINE: "Online", HYBRID: "Hybrid" };

// Keep this in sync with the check in DiscoveryPageClient.tsx.
export const SIDEBAR_MOBILE_QUERY = "(max-width: 860px)";

export function FilterSidebar() {
  const filters = useFilterStore();
  const actions = useFilterActions();
  const activeCount = useActiveFilterCount();
  const sidebarOpen = useFilterStore((s) => s.sidebarOpen);
  const setSidebarOpen = useFilterStore((s) => s.setSidebarOpen);
  const isMobile = useMediaQuery(SIDEBAR_MOBILE_QUERY);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  if (!sidebarOpen) return null;

  // Section header
  const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <div style={{ fontSize: 10, color: "#3D4466", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700, marginBottom: 12, marginTop: 20 }}>
      {children}
    </div>
  );

  // Checkbox row
  const CheckRow = ({
    checked,
    onChange,
    label,
    color = "#00D4FF",
    count,
  }: {
    checked: boolean;
    onChange: () => void;
    label: string;
    color?: string;
    count?: number;
  }) => (
    <button
      onClick={onChange}
      aria-pressed={checked}
      style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", background: "transparent", border: "none", cursor: "pointer", padding: "4px 0", textAlign: "left" }}
    >
      <div
        style={{
          width: 15,
          height: 15,
          border: `1px solid ${checked ? color : "#1C1E2E"}`,
          borderRadius: 3,
          background: checked ? `${color}18` : "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "all 0.15s",
          flexShrink: 0,
        }}
      >
        {checked && (
          <svg width="8" height="6" viewBox="0 0 8 6" aria-hidden="true">
            <polyline points="1,3 3,5 7,1" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <span style={{ fontSize: 13, color: checked ? "#F0F4FF" : "#6B7A99", flex: 1 }}>{label}</span>
      {count !== undefined && <span style={{ fontSize: 11, color: "#3D4466", fontFamily: "var(--font-mono,'JetBrains Mono',monospace)" }}>{count}</span>}
    </button>
  );

  // Radio row
  const RadioRow = ({ value, current, onChange, label }: { value: string; current: string; onChange: (v: string) => void; label: string }) => (
    <button
      onClick={() => onChange(value)}
      aria-pressed={current === value}
      style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", background: "transparent", border: "none", cursor: "pointer", padding: "4px 0", textAlign: "left" }}
    >
      <div
        style={{
          width: 14,
          height: 14,
          borderRadius: "50%",
          border: `1.5px solid ${current === value ? "#00D4FF" : "#1C1E2E"}`,
          background: current === value ? "#00D4FF" : "transparent",
          transition: "all 0.15s",
          flexShrink: 0,
        }}
      />
      <span style={{ fontSize: 13, color: current === value ? "#F0F4FF" : "#6B7A99" }}>{label}</span>
    </button>
  );

  return (
    <aside
      aria-label="Filter panel"
      style={{
        width: isMobile ? "min(84vw, 300px)" : 266,
        flexShrink: 0,
        borderRight: isMobile ? "1px solid rgba(0,212,255,0.18)" : "1px solid #1C1E2E",
        background: "rgba(10,11,18,0.85)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        padding: "16px 18px 32px",
        overflowY: "auto",
        overflowX: "hidden",
        display: "flex",
        flexDirection: "column",
        ...(isMobile
          ? {
              position: "fixed",
              top: 60,
              left: 0,
              bottom: 0,
              zIndex: 400,
              boxShadow: "12px 0 40px rgba(0,0,0,0.5)",
              animation: reducedMotion ? "none" : "hrDrawerIn 0.26s cubic-bezier(0.16,1,0.3,1) both",
            }
          : {}),
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 10, color: "#3D4466", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700 }}>Filters</span>
        <button
          onClick={() => setSidebarOpen(false)}
          aria-label="Close filters"
          style={{
            background: "transparent",
            border: "1px solid #1C1E2E",
            borderRadius: 5,
            width: 22,
            height: 22,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#6B7A99",
            cursor: "pointer",
            padding: 0,
            flexShrink: 0,
          }}
        >
          <X size={13} />
        </button>
      </div>

      {/* Search within results */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#050508", border: "1px solid #1C1E2E", borderRadius: 6, padding: "8px 12px", marginTop: 12, marginBottom: 4 }}>
        <Search size={13} style={{ color: "#3D4466" }} aria-hidden="true" />
        <input
          type="search"
          value={filters.search}
          onChange={(e) => actions.setSearch(e.target.value)}
          placeholder="Filter events…"
          aria-label="Filter events by keyword"
          style={{ background: "transparent", border: "none", outline: "none", color: "#F0F4FF", fontSize: 13, flex: 1, fontFamily: "inherit" }}
        />
        {filters.search && (
          <button onClick={() => actions.setSearch("")} aria-label="Clear search" style={{ background: "transparent", border: "none", color: "#3D4466", cursor: "pointer", padding: 0, display: "flex" }}>
            <X size={12} />
          </button>
        )}
      </div>

      {/* ── Genre ── */}
      <SectionTitle>Genre</SectionTitle>
      {Object.entries(GENRE_CFG).map(([key, cfg]) => (
        <CheckRow key={key} checked={filters.genres.includes(key as HackathonGenre)} onChange={() => actions.toggleGenre(key as HackathonGenre)} label={cfg.label} color={cfg.c} />
      ))}

      {/* ── City ── */}
      <SectionTitle>City</SectionTitle>
      {CITY_KEYS.map((city) => (
        <CheckRow key={city} checked={filters.cities.includes(city)} onChange={() => actions.toggleCity(city)} label={CITY_LABELS[city] ?? city} />
      ))}

      {/* ── Location type ── */}
      <SectionTitle>Location</SectionTitle>
      {LOC_KEYS.map((loc) => (
        <CheckRow key={loc} checked={filters.locTypes.includes(loc)} onChange={() => actions.toggleLocType(loc)} label={LOC_LABELS[loc]} />
      ))}

      {/* ── Registration fee ── */}
      <SectionTitle>Registration Fee</SectionTitle>
      {([["all", "All"], ["free", "Free Only"], ["paid", "Paid Only"]] as const).map(([v, label]) => (
        <RadioRow key={v} value={v} current={filters.fee} onChange={(v) => actions.setFee(v as any)} label={label} />
      ))}

      {/* ── Sort ── */}
      <SectionTitle>Sort By</SectionTitle>
      {([["closing", "Closing Soon"], ["date", "Event Date"], ["prize", "Prize Pool"], ["newest", "Newest Added"]] as const).map(([v, label]) => (
        <RadioRow key={v} value={v} current={filters.sort} onChange={(v) => actions.setSort(v as any)} label={label} />
      ))}

      {/* ── Footer ── */}
      <div style={{ marginTop: "auto", paddingTop: 24, borderTop: "1px solid #1C1E2E" }}>
        {activeCount > 0 && (
          <div style={{ fontSize: 12, color: "#3D4466", marginBottom: 10 }}>
            {activeCount} filter{activeCount !== 1 ? "s" : ""} active
          </div>
        )}
        <button
          onClick={actions.clearAll}
          disabled={activeCount === 0}
          aria-label="Clear all filters"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            width: "100%",
            padding: "9px",
            background: "transparent",
            border: "1px solid #1C1E2E",
            borderRadius: 6,
            color: activeCount ? "#6B7A99" : "#3D4466",
            fontSize: 13,
            cursor: activeCount ? "pointer" : "default",
            opacity: activeCount ? 1 : 0.5,
            transition: "all 0.15s",
          }}
        >
          <X size={13} /> Clear All Filters
        </button>
      </div>
    </aside>
  );
}
