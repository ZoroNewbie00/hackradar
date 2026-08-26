"use client";

import { useRef, useMemo, useCallback } from "react";
import { useVirtualizer }               from "@tanstack/react-virtual";
import { useFilterStore }               from "@/lib/stores/filter.store";
import { useInfiniteHackathons }        from "@/lib/hooks/use-hackathons";
import { HackathonCard }                from "./HackathonCard";
import { SkeletonCard }                 from "@/components/ui/SkeletonCard";
import { useMediaQuery }                from "@/lib/hooks/utils";
import type { Hackathon }               from "@/lib/hooks/use-hackathons";

interface HackathonGridProps {
  onCardClick: (hack: Hackathon) => void;
  view:        "grid" | "list";
}

// How many columns at each breakpoint.
// Capped at 2 deliberately: the filter sidebar eats ~266px of the row, so a
// third column only ever rendered as a sliver clipped by the scroll container.
function useColumnCount(): number {
  const isNarrow = useMediaQuery("(max-width: 700px)");
  return isNarrow ? 1 : 2;
}

const CARD_HEIGHT_GRID = 420; // px — approximate card height in grid view
const CARD_HEIGHT_LIST = 80;  // px — list item height
const GAP              = 20;  // px — gap between cards

export function HackathonGrid({ onCardClick, view }: HackathonGridProps) {
  const parentRef  = useRef<HTMLDivElement>(null);
  const cols       = useColumnCount();
  const isNarrow   = useMediaQuery("(max-width: 700px)");
  const pad        = isNarrow ? "16px 14px" : "24px 28px";
  const filters    = useFilterStore(s => s.toQueryFilters());

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useInfiniteHackathons(filters as any);

  // Flatten paginated results into a single array
  const hacks: Hackathon[] = useMemo(() =>
    data?.pages.flatMap(p => p.data) ?? [],
  [data]);

  // In grid view, virtualise rows (each row = cols cards)
  const rows = useMemo(() =>
    view === "grid"
      ? Array.from({ length: Math.ceil(hacks.length / cols) }, (_, i) =>
          hacks.slice(i * cols, i * cols + cols)
        )
      : hacks.map(h => [h]),
  [hacks, cols, view]);

  const rowVirtualiser = useVirtualizer({
    count:       rows.length + (hasNextPage ? 1 : 0), // +1 for sentinel
    getScrollElement: () => parentRef.current,
    estimateSize: () => view === "grid" ? CARD_HEIGHT_GRID + GAP : CARD_HEIGHT_LIST + GAP,
    overscan:    3,
  });

  // Infinite scroll — trigger fetchNextPage when last row is visible
  const lastRowRef = useCallback((node: HTMLDivElement | null) => {
    if (!node || isFetchingNextPage || !hasNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry?.isIntersecting) fetchNextPage(); },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isFetchingNextPage, hasNextPage, fetchNextPage]);

  // Rows have variable real height (card content varies), but estimateSize
  // above is a fixed guess — without measuring the actual rendered height,
  // react-virtual keeps stacking rows at the estimated offset and later rows
  // visually overlap earlier ones. measureElement corrects each row's height
  // after it renders.
  const measureRow = useCallback((node: HTMLDivElement | null, isSentinel: boolean) => {
    if (isSentinel) lastRowRef(node);
    if (node) rowVirtualiser.measureElement(node);
  }, [lastRowRef, rowVirtualiser]);

  // Loading state
  if (isLoading) {
    return (
      <div style={{
        display:             "grid",
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gap:                 GAP,
        padding:             pad,
      }}>
        {Array.from({ length: cols * 2 }).map((_, i) => (
          <SkeletonCard key={i} delay={i * 80}/>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div style={{ padding:"60px 28px", textAlign:"center", color:"#6B7A99" }}>
        <p style={{ fontSize:16, marginBottom:12 }}>Failed to load hackathons.</p>
        <button
          onClick={() => window.location.reload()}
          style={{ padding:"8px 20px", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.4)", borderRadius:6, color:"#00D4FF", cursor:"pointer", fontSize:13 }}>
          Retry
        </button>
      </div>
    );
  }

  if (hacks.length === 0) {
    return (
      <div style={{ padding:"80px 28px", textAlign:"center", color:"#6B7A99" }}>
        <div style={{ fontSize:32, marginBottom:12, opacity:0.4 }}>🔍</div>
        <p style={{ fontSize:16, marginBottom:8 }}>No hackathons match your filters.</p>
        <p style={{ fontSize:13, color:"#3D4466" }}>Try clearing some filters or broadening your search.</p>
      </div>
    );
  }

  const totalHeight = rowVirtualiser.getTotalSize();
  const virtualRows = rowVirtualiser.getVirtualItems();

  return (
    <div
      ref={parentRef}
      style={{ flex:1, overflowY:"auto", overflowX:"hidden", position:"relative", padding:pad }}
      data-testid="hackathon-grid"
    >
      {/* Virtual scroll container */}
      <div style={{ height: totalHeight, position:"relative" }}>
        {virtualRows.map(virtualRow => {
          const isLastRow   = virtualRow.index === rows.length;
          const rowHacks    = rows[virtualRow.index] ?? [];
          const isSentinel  = isLastRow;

          return (
            <div
              key={virtualRow.index}
              ref={node => measureRow(node, isSentinel)}
              data-index={virtualRow.index}
              style={{
                position:  "absolute",
                top:       0,
                left:      0,
                width:     "100%",
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              {isSentinel ? (
                isFetchingNextPage ? (
                  <div style={{
                    display:             "grid",
                    gridTemplateColumns: view === "grid" ? `repeat(${cols}, minmax(0, 1fr))` : "1fr",
                    gap:                 GAP,
                    marginBottom:        GAP,
                  }}>
                    {Array.from({ length: cols }).map((_, i) => <SkeletonCard key={i}/>)}
                  </div>
                ) : null
              ) : (
                <div style={{
                  display:             view === "grid" ? "grid" : "flex",
                  gridTemplateColumns: view === "grid" ? `repeat(${cols}, minmax(0, 1fr))` : undefined,
                  flexDirection:       view === "list" ? "column" : undefined,
                  gap:                 GAP,
                  marginBottom:        GAP,
                }}>
                  {rowHacks.map(hack => (
                    <HackathonCard
                      key={hack.id}
                      hack={hack}
                      view={view}
                      onClick={() => onCardClick(hack)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* End-of-list message */}
      {!hasNextPage && hacks.length > 0 && (
        <div style={{ textAlign:"center", padding:"24px 0 8px", color:"#3D4466", fontSize:13 }}>
          All {hacks.length} events shown
        </div>
      )}
    </div>
  );
}
