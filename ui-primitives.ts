// ═══════════════════════════════════════════════════════════════
// components/ui/LaserGrid.tsx
// Animated SVG perspective grid — fixed background element.
// ═══════════════════════════════════════════════════════════════

"use client";

import { useMemo } from "react";

export function LaserGrid() {
  const W = 1440, H = 900, VX = 720, VY = -60;

  const cols = useMemo(() => Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return { x1: VX, y1: VY, x2: -400 + t * (W + 800), y2: H + 60, i };
  }), []);

  const rows = useMemo(() => Array.from({ length: 9 }, (_, i) => {
    const t  = Math.pow((i + 1) / 10, 0.65);
    const y  = VY + t * (H - VY + 80);
    const hw = t * 820;
    return { x1: VX - hw, y1: y, x2: VX + hw, y2: y, op: 0.04 + t * 0.1, i };
  }), []);

  const nodes = useMemo(() => ([
    [420,220],[600,220],[720,220],[840,220],[1020,220],
    [280,400],[480,400],[640,400],[720,400],[800,400],[960,400],[1160,400],
    [200,580],[380,580],[540,580],[680,580],[720,580],[760,580],[880,580],[1060,580],[1240,580],
  ] as [number,number][]), []);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      style={{ position:"fixed", inset:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:0 }}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <filter id="laser-glow">
          <feGaussianBlur stdDeviation="1.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {/* Perspective column lines with scanning animation */}
      {cols.map(l => (
        <line key={l.i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
          stroke="#00D4FF" strokeWidth="0.5" strokeOpacity="0.065"
          strokeDasharray="5 30"
          style={{ animation: `scan ${6 + l.i * 0.45}s linear ${l.i * 0.18}s infinite` }}
        />
      ))}

      {/* Horizontal perspective rows */}
      {rows.map(r => (
        <line key={r.i} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2}
          stroke="#00D4FF" strokeWidth="0.5" strokeOpacity={r.op}
        />
      ))}

      {/* Pulsing node dots at grid intersections */}
      {nodes.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.8" fill="#00D4FF"
          style={{ animation: `np ${1.8 + i * 0.12}s ease-in-out ${i * 0.08}s infinite` }}
        />
      ))}

      {/* Animated laser beams */}
      <line x1="-60" y1="200" x2="1500" y2="680"
        stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.35"
        strokeDasharray="1800 1800" strokeDashoffset="1800"
        filter="url(#laser-glow)"
        style={{ animation: "bfly 9s 1.5s ease-in-out infinite" }}
      />
      <line x1="1500" y1="150" x2="-60" y2="560"
        stroke="#00D4FF" strokeWidth="0.7" strokeOpacity="0.2"
        strokeDasharray="1800 1800" strokeDashoffset="1800"
        filter="url(#laser-glow)"
        style={{ animation: "bfly 12s 6s ease-in-out infinite" }}
      />
    </svg>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/ui/GlowCard.tsx
// Card with SVG corner brackets + laser sweep on hover.
// ═══════════════════════════════════════════════════════════════

"use client";

import type { ReactNode, CSSProperties, MouseEventHandler } from "react";

interface GlowCardProps {
  children:   ReactNode;
  color?:     string;
  style?:     CSSProperties;
  className?: string;
  onClick?:   MouseEventHandler<HTMLDivElement>;
  as?:        "div" | "article" | "section" | "li";
  "data-testid"?: string;
}

function CornerBrackets({ color }: { color: string }) {
  const sz = 14, T = 1.5;
  const s  = sz - 1;
  return (
    <>
      <svg className="bkt bkt-tl" style={{ position:"absolute", top:-1, left:-1 }}
        width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} aria-hidden="true">
        <path d={`M${sz} 1 L1 1 L1 ${sz}`} fill="none" stroke={color} strokeWidth={T}/>
      </svg>
      <svg className="bkt bkt-tr" style={{ position:"absolute", top:-1, right:-1 }}
        width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} aria-hidden="true">
        <path d={`M0 1 L${s} 1 L${s} ${sz}`} fill="none" stroke={color} strokeWidth={T}/>
      </svg>
      <svg className="bkt bkt-bl" style={{ position:"absolute", bottom:-1, left:-1 }}
        width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} aria-hidden="true">
        <path d={`M${sz} ${s} L1 ${s} L1 0`} fill="none" stroke={color} strokeWidth={T}/>
      </svg>
      <svg className="bkt bkt-br" style={{ position:"absolute", bottom:-1, right:-1 }}
        width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`} aria-hidden="true">
        <path d={`M0 ${s} L${s} ${s} L${s} 0`} fill="none" stroke={color} strokeWidth={T}/>
      </svg>
    </>
  );
}

export function GlowCard({
  children, color = "#00D4FF", style, className = "", onClick,
  as: Tag = "div",
  "data-testid": testId,
}: GlowCardProps) {
  return (
    <Tag
      className={`gc ${className}`}
      onClick={onClick}
      data-testid={testId}
      style={{ position:"relative", ...style }}
    >
      <CornerBrackets color={color}/>
      <div
        className="gc-i"
        style={{
          background:  "var(--srf, #0A0B12)",
          border:      "1px solid rgba(0,212,255,0.15)",
          borderRadius:8,
          position:    "relative",
          overflow:    "hidden",
          transition:  "border-color 0.22s, box-shadow 0.22s",
          height:      "100%",
        }}
      >
        <div className="sw" aria-hidden="true"/>
        {children}
      </div>
    </Tag>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/ui/LaserButton.tsx
// Primary CTA button with shimmer sweep on hover.
// Renders as <a> when href provided, <button> otherwise.
// ═══════════════════════════════════════════════════════════════

"use client";

import type { ReactNode, CSSProperties, MouseEventHandler } from "react";

interface LaserButtonProps {
  children:   ReactNode;
  onClick?:   MouseEventHandler<HTMLButtonElement>;
  href?:      string;
  external?:  boolean;
  secondary?: boolean;
  small?:     boolean;
  full?:      boolean;
  disabled?:  boolean;
  style?:     CSSProperties;
  "aria-label"?: string;
  type?:      "button" | "submit" | "reset";
}

export function LaserButton({
  children, onClick, href, external = false,
  secondary = false, small = false, full = false,
  disabled = false, style, "aria-label": ariaLabel,
  type = "button",
}: LaserButtonProps) {
  const base: CSSProperties = {
    display:        "inline-flex",
    alignItems:     "center",
    gap:            8,
    padding:        small ? "8px 16px" : "11px 22px",
    borderRadius:   6,
    fontSize:       small ? 13 : 14,
    fontWeight:     700,
    fontFamily:     "var(--font-display, 'Space Grotesk', sans-serif)",
    letterSpacing:  "0.02em",
    textDecoration: "none",
    cursor:         disabled ? "not-allowed" : "pointer",
    opacity:        disabled ? 0.5 : 1,
    transition:     "all 0.2s",
    width:          full ? "100%" : undefined,
    justifyContent: full ? "center" : undefined,
    color:          "#00D4FF",
    background:     secondary ? "transparent" : "rgba(0,212,255,0.1)",
    border:         secondary ? "1px solid rgba(0,212,255,0.3)" : "1px solid rgba(0,212,255,0.4)",
    ...style,
  };

  if (href) {
    return (
      <a
        href={href}
        className="lb"
        aria-label={ariaLabel}
        style={base}
        {...(external ? { target:"_blank", rel:"noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type={type}
      className="lb"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      style={base}
    >
      {children}
    </button>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/ui/Badges.tsx
// StatusBadge, GenreBadge, CityBadge, PrizeBadge — all in one.
// ═══════════════════════════════════════════════════════════════

import { MapPin, Trophy, Cpu, Lightbulb, BarChart2, Brain, Palette, Zap, Code2, Globe } from "lucide-react";
import type { ReactElement } from "react";

// ── Shared pill style ─────────────────────────────────────────
function pill(color: string, bg: string, border: string): React.CSSProperties {
  return {
    display:       "inline-flex",
    alignItems:    "center",
    gap:           4,
    padding:       "3px 8px",
    background:    bg,
    border:        `1px solid ${border}`,
    borderRadius:  4,
    fontSize:      11,
    fontWeight:    600,
    color,
    letterSpacing: "0.06em",
    textTransform: "uppercase" as const,
    whiteSpace:    "nowrap" as const,
    fontFamily:    "var(--font-display, 'Space Grotesk', sans-serif)",
    lineHeight:    1.4,
  };
}

// ── Status badge ──────────────────────────────────────────────
const STATUS_CFG: Record<string, { label:string; c:string; bg:string }> = {
  UPCOMING:                  { label:"Upcoming",     c:"#6B7A99", bg:"rgba(107,122,153,0.1)" },
  REGISTRATION_OPEN:         { label:"Open",         c:"#00E676", bg:"rgba(0,230,118,0.1)"   },
  REGISTRATION_CLOSING_SOON: { label:"Closing Soon", c:"#FF6B35", bg:"rgba(255,107,53,0.1)"  },
  ONGOING:                   { label:"Live",         c:"#00D4FF", bg:"rgba(0,212,255,0.1)"   },
  RESULTS_PENDING:           { label:"Results",      c:"#7B2FBE", bg:"rgba(123,47,190,0.1)"  },
  CLOSED:                    { label:"Closed",       c:"#3D4466", bg:"rgba(61,68,102,0.1)"   },
  CANCELLED:                 { label:"Cancelled",    c:"#FF4444", bg:"rgba(255,68,68,0.1)"   },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.UPCOMING;
  return (
    <span data-testid="status-badge" style={pill(cfg.c, cfg.bg, `${cfg.c}33`)}>
      {status === "ONGOING" && (
        <span style={{ width:5, height:5, borderRadius:"50%", background:"#00D4FF", display:"inline-block", marginRight:2 }}/>
      )}
      {cfg.label}
    </span>
  );
}

// ── Genre badge ───────────────────────────────────────────────
export const GENRE_CFG: Record<string, { label:string; c:string; icon: ReactElement }> = {
  HACKATHON:       { label:"Hackathon",       c:"#00D4FF", icon:<Cpu      size={11}/> },
  IDEATHON:        { label:"Ideathon",        c:"#7B2FBE", icon:<Lightbulb size={11}/> },
  CASE_STUDY:      { label:"Case Study",      c:"#F59E0B", icon:<BarChart2 size={11}/> },
  DATATHON:        { label:"Datathon",        c:"#00E676", icon:<Brain     size={11}/> },
  DESIGN_SPRINT:   { label:"Design Sprint",   c:"#FF6B9D", icon:<Palette   size={11}/> },
  BUILD_SPRINT:    { label:"Build Sprint",    c:"#FF6B35", icon:<Zap       size={11}/> },
  CODING_CONTEST:  { label:"Coding Contest",  c:"#4299E1", icon:<Code2     size={11}/> },
  OPEN_INNOVATION: { label:"Open Innovation", c:"#38B2AC", icon:<Globe     size={11}/> },
};

export function GenreBadge({ genre }: { genre: string }) {
  const cfg = GENRE_CFG[genre];
  if (!cfg) return null;
  return (
    <span data-testid="genre-badge" style={pill(cfg.c, `${cfg.c}14`, `${cfg.c}33`)}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

// ── City + location type badge ────────────────────────────────
const CITY_LABELS: Record<string, string> = {
  MUMBAI:      "Mumbai",
  NAVI_MUMBAI: "Navi Mumbai",
  PUNE:        "Pune",
  DELHI:       "Delhi NCR",
  NATIONAL:    "National",
  OTHER:       "Other",
};

export function CityBadge({ city, locationType }: { city: string; locationType?: string }) {
  const label   = CITY_LABELS[city] ?? city;
  const modeSuf = locationType && locationType !== "OFFLINE"
    ? ` · ${locationType === "ONLINE" ? "Online" : "Hybrid"}`
    : "";
  return (
    <span data-testid="city-badge" style={pill("#6B7A99", "rgba(107,122,153,0.1)", "rgba(107,122,153,0.2)")}>
      <MapPin size={10}/>{label}{modeSuf}
    </span>
  );
}

// ── Prize badge ───────────────────────────────────────────────
export function PrizeBadge({ prize }: { prize?: string | null }) {
  if (!prize) return null;
  return (
    <span data-testid="prize-badge" style={{ display:"inline-flex", alignItems:"center", gap:4, color:"#F59E0B", fontWeight:700, fontSize:14, fontFamily:"var(--font-display,'Space Grotesk',sans-serif)" }}>
      <Trophy size={13}/>{prize}
    </span>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/ui/CountdownTimer.tsx
// Live countdown in JetBrains Mono — updates every second.
// ═══════════════════════════════════════════════════════════════

"use client";

import { Clock } from "lucide-react";
import { useCountdown } from "@/lib/hooks/utils";

interface CountdownTimerProps {
  target:     Date | string;
  label?:     string;
  showIcon?:  boolean;
  compact?:   boolean;
}

export function CountdownTimer({
  target,
  label    = "Closes in",
  showIcon = true,
  compact  = false,
}: CountdownTimerProps) {
  const { d, h, m, s, ms } = useCountdown(target);
  const pad = (n: number) => String(n).padStart(2, "0");

  if (ms <= 0) {
    return (
      <span
        data-testid="countdown-timer"
        style={{ fontFamily:"var(--font-mono,'JetBrains Mono',monospace)", fontSize:12, color:"#3D4466" }}>
        Registration closed
      </span>
    );
  }

  const isUrgent = ms < 86_400_000;          // < 1 day
  const isSoon   = ms < 3 * 86_400_000;      // < 3 days
  const color    = isUrgent ? "#FF6B35" : isSoon ? "#FF6B35" : "#00D4FF";

  const display = compact
    ? d > 0 ? `${d}d ${pad(h)}h` : `${pad(h)}:${pad(m)}:${pad(s)}`
    : d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}:${pad(m)}:${pad(s)}`;

  return (
    <span
      data-testid="countdown-timer"
      style={{ display:"inline-flex", alignItems:"center", gap:5, color, fontFamily:"var(--font-mono,'JetBrains Mono',monospace)", fontSize: compact ? 12 : 13, letterSpacing:"0.04em" }}>
      {showIcon && <Clock size={11}/>}
      {!compact && `${label}: `}
      {display}
    </span>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/ui/FilterSidebar.tsx
// Glassmorphism filter panel — genre, city, location, fee, sort.
// Reads from and writes to Zustand filter store.
// ═══════════════════════════════════════════════════════════════

"use client";

import { Search, X } from "lucide-react";
import { useFilterStore, useFilterActions, useActiveFilterCount } from "@/lib/stores/filter.store";
import { GENRE_CFG }  from "@/components/ui/Badges";
import { CITY_LABELS } from "@/lib/utils";
import type { HackathonGenre } from "@/lib/hooks/use-hackathons";

const CITY_KEYS  = ["MUMBAI","NAVI_MUMBAI","PUNE","DELHI","NATIONAL"] as const;
const LOC_KEYS   = ["OFFLINE","ONLINE","HYBRID"] as const;
const LOC_LABELS = { OFFLINE:"Offline", ONLINE:"Online", HYBRID:"Hybrid" };

export function FilterSidebar() {
  const filters      = useFilterStore();
  const actions      = useFilterActions();
  const activeCount  = useActiveFilterCount();
  const sidebarOpen  = useFilterStore(s => s.sidebarOpen);

  if (!sidebarOpen) return null;

  // Section header
  const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <div style={{ fontSize:10, color:"#3D4466", letterSpacing:"0.12em", textTransform:"uppercase", fontWeight:700, marginBottom:12, marginTop:20 }}>
      {children}
    </div>
  );

  // Checkbox row
  const CheckRow = ({
    checked, onChange, label, color = "#00D4FF", count,
  }: {
    checked: boolean; onChange: () => void; label: string; color?: string; count?: number;
  }) => (
    <button
      onClick={onChange}
      aria-pressed={checked}
      style={{ display:"flex", alignItems:"center", gap:8, width:"100%", background:"transparent", border:"none", cursor:"pointer", padding:"4px 0", textAlign:"left" }}>
      <div style={{ width:15, height:15, border:`1px solid ${checked ? color : "#1C1E2E"}`, borderRadius:3, background: checked ? `${color}18` : "transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s", flexShrink:0 }}>
        {checked && (
          <svg width="8" height="6" viewBox="0 0 8 6" aria-hidden="true">
            <polyline points="1,3 3,5 7,1" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
      <span style={{ fontSize:13, color: checked ? "#F0F4FF" : "#6B7A99", flex:1 }}>{label}</span>
      {count !== undefined && (
        <span style={{ fontSize:11, color:"#3D4466", fontFamily:"var(--font-mono,'JetBrains Mono',monospace)" }}>{count}</span>
      )}
    </button>
  );

  // Radio row
  const RadioRow = ({ value, current, onChange, label }: { value: string; current: string; onChange: (v: string) => void; label: string }) => (
    <button
      onClick={() => onChange(value)}
      aria-pressed={current === value}
      style={{ display:"flex", alignItems:"center", gap:8, width:"100%", background:"transparent", border:"none", cursor:"pointer", padding:"4px 0", textAlign:"left" }}>
      <div style={{ width:14, height:14, borderRadius:"50%", border:`1.5px solid ${current === value ? "#00D4FF" : "#1C1E2E"}`, background: current === value ? "#00D4FF" : "transparent", transition:"all 0.15s", flexShrink:0 }}/>
      <span style={{ fontSize:13, color: current === value ? "#F0F4FF" : "#6B7A99" }}>{label}</span>
    </button>
  );

  return (
    <aside
      aria-label="Filter panel"
      style={{
        width:           266,
        flexShrink:      0,
        borderRight:     "1px solid #1C1E2E",
        background:      "rgba(10,11,18,0.85)",
        backdropFilter:  "blur(14px)",
        WebkitBackdropFilter:"blur(14px)",
        padding:         "20px 18px 32px",
        overflowY:       "auto",
        overflowX:       "hidden",
        display:         "flex",
        flexDirection:   "column",
      }}>

      {/* Search within results */}
      <div style={{ display:"flex", alignItems:"center", gap:8, background:"#050508", border:"1px solid #1C1E2E", borderRadius:6, padding:"8px 12px", marginBottom:4 }}>
        <Search size={13} style={{ color:"#3D4466" }} aria-hidden="true"/>
        <input
          type="search"
          value={filters.search}
          onChange={e => actions.setSearch(e.target.value)}
          placeholder="Filter events…"
          aria-label="Filter events by keyword"
          style={{ background:"transparent", border:"none", outline:"none", color:"#F0F4FF", fontSize:13, flex:1, fontFamily:"inherit" }}
        />
        {filters.search && (
          <button onClick={() => actions.setSearch("")} aria-label="Clear search" style={{ background:"transparent", border:"none", color:"#3D4466", cursor:"pointer", padding:0, display:"flex" }}>
            <X size={12}/>
          </button>
        )}
      </div>

      {/* ── Genre ── */}
      <SectionTitle>Genre</SectionTitle>
      {Object.entries(GENRE_CFG).map(([key, cfg]) => (
        <CheckRow
          key={key}
          checked={filters.genres.includes(key as HackathonGenre)}
          onChange={() => actions.toggleGenre(key as HackathonGenre)}
          label={cfg.label}
          color={cfg.c}
        />
      ))}

      {/* ── City ── */}
      <SectionTitle>City</SectionTitle>
      {CITY_KEYS.map(city => (
        <CheckRow
          key={city}
          checked={filters.cities.includes(city)}
          onChange={() => actions.toggleCity(city)}
          label={CITY_LABELS[city] ?? city}
        />
      ))}

      {/* ── Location type ── */}
      <SectionTitle>Location</SectionTitle>
      {LOC_KEYS.map(loc => (
        <CheckRow
          key={loc}
          checked={filters.locTypes.includes(loc)}
          onChange={() => actions.toggleLocType(loc)}
          label={LOC_LABELS[loc]}
        />
      ))}

      {/* ── Registration fee ── */}
      <SectionTitle>Registration Fee</SectionTitle>
      {([["all","All"],["free","Free Only"],["paid","Paid Only"]] as const).map(([v, label]) => (
        <RadioRow key={v} value={v} current={filters.fee} onChange={v => actions.setFee(v as any)} label={label}/>
      ))}

      {/* ── Sort ── */}
      <SectionTitle>Sort By</SectionTitle>
      {([["closing","Closing Soon"],["date","Event Date"],["prize","Prize Pool"],["newest","Newest Added"]] as const).map(([v, label]) => (
        <RadioRow key={v} value={v} current={filters.sort} onChange={v => actions.setSort(v as any)} label={label}/>
      ))}

      {/* ── Footer ── */}
      <div style={{ marginTop:"auto", paddingTop:24, borderTop:"1px solid #1C1E2E" }}>
        {activeCount > 0 && (
          <div style={{ fontSize:12, color:"#3D4466", marginBottom:10 }}>
            {activeCount} filter{activeCount !== 1 ? "s" : ""} active
          </div>
        )}
        <button
          onClick={actions.clearAll}
          disabled={activeCount === 0}
          aria-label="Clear all filters"
          style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, width:"100%", padding:"9px", background:"transparent", border:"1px solid #1C1E2E", borderRadius:6, color: activeCount ? "#6B7A99" : "#3D4466", fontSize:13, cursor: activeCount ? "pointer" : "default", opacity: activeCount ? 1 : 0.5, transition:"all 0.15s" }}>
          <X size={13}/> Clear All Filters
        </button>
      </div>
    </aside>
  );
}
