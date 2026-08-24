"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter }                       from "next/navigation";
import { Search, X, ArrowRight }           from "lucide-react";
import { useSearchHackathons }             from "@/lib/hooks/use-hackathons";
import { useDebounce, useOnClickOutside }  from "@/lib/hooks/utils";
import { GENRE_COLORS, GENRE_LABELS }      from "@/lib/utils";
import type { Hackathon }                  from "@/lib/hooks/use-hackathons";

interface SearchBarProps {
  compact?:  boolean;
  style?:    React.CSSProperties;
  onSelect?: (hack: Hackathon) => void;
  placeholder?: string;
}

export function SearchBar({
  compact = false,
  style,
  onSelect,
  placeholder = "Search hackathons, colleges, tracks…",
}: SearchBarProps) {
  const router      = useRouter();
  const [input, setInput]     = useState("");
  const [focused, setFocused] = useState(false);
  const containerRef = useOnClickOutside<HTMLDivElement>(() => setFocused(false));

  const debounced = useDebounce(input, 300);
  const { data: results = [], isLoading } = useSearchHackathons(debounced);

  const showDropdown = focused && (debounced.length >= 2);
  const hasResults   = results.length > 0;

  const handleSelect = useCallback((hack: Hackathon) => {
    setInput("");
    setFocused(false);
    if (onSelect) {
      onSelect(hack);
    } else {
      router.push(`/hackathons/${hack.slug}`);
    }
  }, [onSelect, router]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && input.trim().length >= 2) {
      setFocused(false);
      router.push(`/search?q=${encodeURIComponent(input.trim())}`);
    }
    if (e.key === "Escape") {
      setFocused(false);
      setInput("");
    }
  };

  return (
    <div
      ref={containerRef}
      style={{ position:"relative", width: compact ? 220 : "100%", ...style }}
    >
      {/* Input */}
      <div style={{
        display:      "flex",
        alignItems:   "center",
        gap:          10,
        background:   focused ? "#0F1018" : "#0A0B12",
        border:       `1px solid ${focused ? "rgba(0,212,255,0.4)" : "#1C1E2E"}`,
        borderRadius: 8,
        padding:      compact ? "0 12px" : "0 16px",
        transition:   "border-color 0.2s, background 0.2s",
        boxShadow:    focused ? "0 0 0 1px rgba(0,212,255,0.15), 0 4px 24px rgba(0,0,0,0.4)" : "none",
      }}>
        <Search
          size={focused ? 16 : 15}
          style={{ color: focused ? "#00D4FF" : "#3D4466", flexShrink:0, transition:"color 0.2s" }}
          aria-hidden="true"
        />
        <input
          type="search"
          value={input}
          onChange={e => setInput(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder={compact ? "Search…" : placeholder}
          aria-label="Search hackathons"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          aria-controls={showDropdown ? "search-results" : undefined}
          style={{
            flex:        1,
            background:  "transparent",
            border:      "none",
            outline:     "none",
            color:       "#F0F4FF",
            fontSize:    compact ? 13 : 15,
            padding:     compact ? "9px 0" : "14px 0",
            fontFamily:  "inherit",
            minWidth:    0,
          }}
        />
        {input && (
          <button
            onClick={() => { setInput(""); setFocused(false); }}
            aria-label="Clear search"
            style={{ background:"transparent", border:"none", color:"#3D4466", cursor:"pointer", padding:0, flexShrink:0, display:"flex" }}>
            <X size={14}/>
          </button>
        )}
      </div>

      {/* Results dropdown */}
      {showDropdown && (
        <div
          id="search-results"
          role="listbox"
          aria-label="Search results"
          style={{
            position:     "absolute",
            top:          "calc(100% + 6px)",
            left:         0,
            right:        0,
            background:   "#0F1018",
            border:       "1px solid #1C1E2E",
            borderRadius: 8,
            overflow:     "hidden",
            zIndex:       200,
            boxShadow:    "0 8px 32px rgba(0,0,0,0.7)",
            minWidth:     280,
          }}
        >
          {isLoading && (
            <div style={{ padding:"16px 20px", color:"#3D4466", fontSize:13 }}>Searching…</div>
          )}

          {!isLoading && !hasResults && debounced.length >= 2 && (
            <div style={{ padding:"16px 20px", color:"#3D4466", fontSize:13 }}>
              No results for "{debounced}"
            </div>
          )}

          {!isLoading && hasResults && (
            <>
              {results.map((hack, i) => {
                const color = GENRE_COLORS[hack.genre] ?? "#00D4FF";
                return (
                  <button
                    key={hack.id}
                    role="option"
                    aria-selected="false"
                    onClick={() => handleSelect(hack)}
                    style={{
                      display:       "flex",
                      alignItems:    "center",
                      gap:           12,
                      width:         "100%",
                      padding:       "11px 16px",
                      background:    "transparent",
                      border:        "none",
                      borderBottom:  i < results.length - 1 ? "1px solid #1C1E2E22" : "none",
                      cursor:        "pointer",
                      textAlign:     "left",
                      transition:    "background 0.1s",
                    }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#0A0B12"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                  >
                    {/* Genre dot */}
                    <div style={{ width:8, height:8, borderRadius:"50%", background:color, flexShrink:0 }}/>

                    {/* Info */}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:14, fontWeight:600, color:"#F0F4FF", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                        {hack.title}
                      </div>
                      <div style={{ fontSize:12, color:"#6B7A99" }}>
                        {hack.organizer}
                        <span style={{ margin:"0 6px", color:"#3D4466" }}>·</span>
                        <span style={{ color }}>{GENRE_LABELS[hack.genre] ?? hack.genre}</span>
                      </div>
                    </div>

                    {/* Status */}
                    <span style={{
                      fontSize:   10,
                      fontWeight: 600,
                      color:      hack.status === "REGISTRATION_OPEN" ? "#00E676" : hack.status === "REGISTRATION_CLOSING_SOON" ? "#FF6B35" : "#6B7A99",
                      flexShrink: 0,
                      letterSpacing: "0.06em",
                      textTransform:"uppercase",
                    }}>
                      {hack.status === "REGISTRATION_OPEN" ? "Open" : hack.status === "REGISTRATION_CLOSING_SOON" ? "Closing" : "Upcoming"}
                    </span>
                  </button>
                );
              })}

              {/* View all results link */}
              <button
                onClick={() => { setFocused(false); router.push(`/search?q=${encodeURIComponent(debounced)}`); }}
                style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, width:"100%", padding:"10px 16px", background:"#0A0B12", border:"none", borderTop:"1px solid #1C1E2E", color:"#00D4FF", cursor:"pointer", fontSize:12, fontWeight:600 }}>
                See all results for "{debounced}" <ArrowRight size={12}/>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
