"use client";

import { formatEventDate } from "@/lib/utils";

interface Round {
  roundNumber:     number;
  name:            string;
  description?:    string | null;
  startDate?:      string | null;
  endDate?:        string | null;
  isOnline:        boolean;
  submissionType?: string | null;
}

export function RoundTimeline({ rounds }: { rounds: Round[] }) {
  if (!rounds.length) return null;

  const now = Date.now();

  return (
    <ol style={{ listStyle:"none", padding:0, margin:0 }} aria-label="Competition rounds">
      {rounds.map((r, i) => {
        const startMs  = r.startDate ? new Date(r.startDate).getTime() : null;
        const endMs    = r.endDate   ? new Date(r.endDate).getTime()   : null;
        const isPast   = endMs   ? endMs < now   : false;
        const isActive = startMs ? startMs <= now && (!endMs || endMs >= now) : false;
        const isUpcoming = startMs ? startMs > now : !endMs;

        const dotColor  = isActive ? "#00D4FF" : isPast ? "#3D4466" : "#6B7A99";
        const dotFill   = isActive ? "#00D4FF" : isPast ? "#1C1E2E" : "#0A0B12";
        const nameColor = isPast   ? "#3D4466" : "#F0F4FF";

        const dateStr = r.startDate
          ? r.endDate && r.startDate !== r.endDate
            ? formatEventDate(r.startDate, r.endDate)
            : formatEventDate(r.startDate, r.startDate)
          : null;

        return (
          <li key={r.roundNumber} style={{ display:"flex", gap:16 }}>
            {/* Spine */}
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", flexShrink:0 }}>
              {/* Dot */}
              <div
                role="img"
                aria-label={isActive ? "Active round" : isPast ? "Completed round" : "Upcoming round"}
                style={{ width:12, height:12, borderRadius:"50%", border:`2px solid ${dotColor}`, background:dotFill, flexShrink:0, zIndex:1, position:"relative", transition:"all 0.2s" }}>
                {isActive && (
                  <div style={{ position:"absolute", inset:-3, borderRadius:"50%", border:"1px solid rgba(0,212,255,0.3)", animation:"pulse 2s ease-in-out infinite" }}/>
                )}
              </div>
              {/* Connector line */}
              {i < rounds.length - 1 && (
                <div style={{ width:1, flex:1, background: isPast ? "#1C1E2E" : "#1C1E2E", minHeight:24, margin:"2px 0" }}/>
              )}
            </div>

            {/* Content */}
            <div style={{ paddingBottom: i < rounds.length - 1 ? 20 : 0, flex:1 }}>
              {/* Round label + state */}
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4, flexWrap:"wrap" }}>
                <span style={{ fontFamily:"var(--font-mono,'JetBrains Mono',monospace)", fontSize:10, color:"#00D4FF", letterSpacing:"0.12em" }}>
                  ROUND {r.roundNumber}
                </span>
                {isActive && (
                  <span style={{ fontSize:10, fontWeight:700, color:"#00D4FF", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.3)", borderRadius:3, padding:"1px 6px", letterSpacing:"0.06em" }}>
                    ACTIVE
                  </span>
                )}
                {isPast && (
                  <span style={{ fontSize:10, color:"#3D4466", background:"rgba(61,68,102,0.12)", border:"1px solid rgba(61,68,102,0.2)", borderRadius:3, padding:"1px 6px" }}>
                    Completed
                  </span>
                )}
              </div>

              {/* Round name */}
              <div style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:15, fontWeight:600, color:nameColor, marginBottom:4 }}>
                {r.name}
              </div>

              {/* Date + mode + submission */}
              <div style={{ fontSize:12, color:"#6B7A99", lineHeight:1.6 }}>
                {dateStr && <span>{dateStr} · </span>}
                <span>{r.isOnline ? "Online" : "Offline"}</span>
                {r.submissionType && <span> · {r.submissionType}</span>}
              </div>

              {/* Description */}
              {r.description && (
                <p style={{ fontSize:12, color:"#6B7A99", marginTop:6, lineHeight:1.7 }}>{r.description}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
