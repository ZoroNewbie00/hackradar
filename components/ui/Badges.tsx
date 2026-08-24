// StatusBadge, GenreBadge, CityBadge, PrizeBadge — all in one.

import { MapPin, Trophy, Cpu, Lightbulb, BarChart2, Brain, Palette, Zap, Code2, Globe, Shield } from "lucide-react";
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
// Held separately so it can also serve as the lookup fallback: under
// noUncheckedIndexedAccess a Record lookup is always possibly-undefined,
// including STATUS_CFG.UPCOMING itself.
const STATUS_FALLBACK = { label:"Upcoming", c:"#6B7A99", bg:"rgba(107,122,153,0.1)" };

const STATUS_CFG: Record<string, { label:string; c:string; bg:string }> = {
  UPCOMING:                  STATUS_FALLBACK,
  REGISTRATION_OPEN:         { label:"Open",         c:"#00E676", bg:"rgba(0,230,118,0.1)"   },
  REGISTRATION_CLOSING_SOON: { label:"Closing Soon", c:"#FF6B35", bg:"rgba(255,107,53,0.1)"  },
  ONGOING:                   { label:"Live",         c:"#00D4FF", bg:"rgba(0,212,255,0.1)"   },
  RESULTS_PENDING:           { label:"Results",      c:"#7B2FBE", bg:"rgba(123,47,190,0.1)"  },
  CLOSED:                    { label:"Closed",       c:"#3D4466", bg:"rgba(61,68,102,0.1)"   },
  CANCELLED:                 { label:"Cancelled",    c:"#FF4444", bg:"rgba(255,68,68,0.1)"   },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_FALLBACK;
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
  CTF:             { label:"CTF",             c:"#EF4444", icon:<Shield    size={11}/> },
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
// `| undefined` is explicit because exactOptionalPropertyTypes distinguishes
// "prop absent" from "prop passed as undefined", and callers pass the latter.
export function PrizeBadge({ prize }: { prize?: string | null | undefined }) {
  if (!prize) return null;
  return (
    <span data-testid="prize-badge" style={{ display:"inline-flex", alignItems:"center", gap:4, color:"#F59E0B", fontWeight:700, fontSize:14, fontFamily:"var(--font-display,'Space Grotesk',sans-serif)" }}>
      <Trophy size={13}/>{prize}
    </span>
  );
}
