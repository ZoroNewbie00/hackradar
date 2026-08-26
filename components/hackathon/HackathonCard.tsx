"use client";

import { memo }                   from "react";
import { cloneElement }           from "react";
import { Calendar, MapPin, Users, Star, ExternalLink } from "lucide-react";
import { GlowCard }               from "@/components/ui/GlowCard";
import { LaserButton }            from "@/components/ui/LaserButton";
import { StatusBadge, GenreBadge, CityBadge, PrizeBadge, GENRE_CFG } from "@/components/ui/Badges";
import { CountdownTimer }         from "@/components/ui/CountdownTimer";
import { formatEventDate, formatFee, formatTeamSize, isRegistrationOpen, GENRE_COLORS } from "@/lib/utils";
import type { Hackathon }         from "@/lib/hooks/use-hackathons";

// ── Card cover (circuit-board graphic + genre icon) ───────────
const GENRE_GRAD: Record<string, string> = {
  HACKATHON:       "linear-gradient(140deg,#020d1a,#031e33,#052c48)",
  IDEATHON:        "linear-gradient(140deg,#0a0318,#140525,#1e0733)",
  CASE_STUDY:      "linear-gradient(140deg,#140a00,#1e1000,#2a1800)",
  DATATHON:        "linear-gradient(140deg,#001a0a,#002814,#003820)",
  DESIGN_SPRINT:   "linear-gradient(140deg,#1a0010,#280018,#380022)",
  BUILD_SPRINT:    "linear-gradient(140deg,#1a0800,#281000,#381800)",
  CODING_CONTEST:  "linear-gradient(140deg,#010c2a,#011238,#011846)",
  OPEN_INNOVATION: "linear-gradient(140deg,#001a18,#002824,#003630)",
  CTF:             "linear-gradient(140deg,#1a0004,#280008,#38000e)",
};

function CardCover({ genre, orgShort }: { genre: string; orgShort: string }) {
  const color = GENRE_COLORS[genre] ?? "#00D4FF";
  const cfg   = GENRE_CFG[genre];

  return (
    <div style={{ height:90, background: GENRE_GRAD[genre] ?? GENRE_GRAD.HACKATHON, position:"relative", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 18px" }}>
      {/* Decorative circuit lines */}
      <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0.28 }}
        viewBox="0 0 300 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <line x1="30"  y1="30" x2="90"  y2="30" stroke={color} strokeWidth="0.8"/>
        <line x1="90"  y1="30" x2="90"  y2="65" stroke={color} strokeWidth="0.8"/>
        <line x1="90"  y1="65" x2="140" y2="65" stroke={color} strokeWidth="0.8"/>
        <circle cx="30"  cy="30" r="3"   fill={color}/>
        <circle cx="90"  cy="47" r="2"   fill={color}/>
        <circle cx="140" cy="65" r="3"   fill={color}/>
        <line x1="200" y1="20" x2="260" y2="20" stroke={color} strokeWidth="0.8"/>
        <line x1="260" y1="20" x2="260" y2="70" stroke={color} strokeWidth="0.8"/>
        <line x1="180" y1="70" x2="260" y2="70" stroke={color} strokeWidth="0.8"/>
        <circle cx="200" cy="20" r="2.5" fill={color}/>
        <circle cx="180" cy="70" r="2.5" fill={color}/>
        <line x1="145" y1="10" x2="195" y2="80" stroke={color} strokeWidth="0.4" strokeOpacity="0.5"/>
        <rect  x="155" y="36" width="8"  height="8" fill="none" stroke={color} strokeWidth="0.6"/>
      </svg>

      {/* Genre icon */}
      <div style={{ width:38, height:38, border:`1px solid ${color}55`, borderRadius:6, background:`${color}15`, display:"flex", alignItems:"center", justifyContent:"center", color, position:"relative", zIndex:1, flexShrink:0 }}>
        {cfg ? cloneElement(cfg.icon as React.ReactElement<{ size?: number }>, { size:18 }) : null}
      </div>

      {/* College code */}
      <span style={{ fontFamily:"var(--font-mono,'JetBrains Mono',monospace)", fontSize:10, color:`${color}88`, letterSpacing:"0.1em", textTransform:"uppercase", position:"relative", zIndex:1 }}>
        {orgShort}
      </span>
    </div>
  );
}

// ── Main card ─────────────────────────────────────────────────
interface HackathonCardProps {
  hack:    Hackathon;
  view?:   "grid" | "list";
  onClick: () => void;
}

export const HackathonCard = memo(function HackathonCard({ hack, view = "grid", onClick }: HackathonCardProps) {
  const color    = GENRE_COLORS[hack.genre] ?? "#00D4FF";
  const teamStr  = formatTeamSize(hack.minTeamSize, hack.maxTeamSize, hack.soloAllowed);
  const feeStr   = formatFee(hack.registrationFee);
  const open     = isRegistrationOpen(hack.status as any);

  // ── List item layout ────────────────────────────────────────
  if (view === "list") {
    return (
      <GlowCard
        color={color}
        onClick={onClick}
        data-testid="hackathon-list-item"
        style={{ cursor:"pointer" }}
      >
        <div style={{ display:"flex", alignItems:"center", gap:16, padding:"13px 20px" }}>
          {/* Genre dot */}
          <div style={{ width:10, height:10, borderRadius:"50%", background:color, flexShrink:0 }}/>

          {/* Title + org */}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:15, fontWeight:700, color:"#F0F4FF", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
              {hack.title}
            </div>
            <div style={{ fontSize:12, color:"#6B7A99", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
              {hack.organizer} · {formatEventDate(hack.eventStartDate, hack.eventEndDate)}
            </div>
          </div>

          {/* Meta */}
          <div style={{ display:"flex", alignItems:"center", gap:12, flexShrink:0 }}>
            <PrizeBadge prize={hack.prizePot}/>
            <StatusBadge status={hack.status}/>
            {open && <CountdownTimer target={hack.registrationClose} compact showIcon={false}/>}
            <LaserButton small href={hack.registrationUrl} external onClick={e => e.stopPropagation()}
              aria-label={`Register for ${hack.title}`}>
              Register <ExternalLink size={11}/>
            </LaserButton>
          </div>
        </div>
      </GlowCard>
    );
  }

  // ── Grid card layout ────────────────────────────────────────
  return (
    <GlowCard
      color={color}
      onClick={onClick}
      as="article"
      data-testid="hackathon-card"
      style={{ cursor:"pointer", height:"100%", display:"flex", flexDirection:"column" }}
    >
      {/* Cover */}
      <CardCover genre={hack.genre} orgShort={hack.organizer.slice(0,12)}/>

      {/* Badges */}
      <div style={{ padding:"11px 15px 7px", display:"flex", gap:5, flexWrap:"wrap" }}>
        <GenreBadge genre={hack.genre}/>
        <StatusBadge status={hack.status}/>
        <CityBadge city={hack.city} locationType={hack.locationType}/>
      </div>

      {/* Title + organizer */}
      <div style={{ padding:"0 15px 12px", flex:1 }}>
        <h3 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 3px", lineHeight:1.3 }}>
          {hack.title}
          {hack.isVerified && (
            <span aria-label="Verified" style={{ display:"inline-block", marginLeft:6, width:13, height:13, background:"#00E67644", border:"1px solid #00E67666", borderRadius:"50%", verticalAlign:"middle", position:"relative", top:-1 }}>
              <svg viewBox="0 0 10 10" style={{ position:"absolute", inset:1 }} aria-hidden="true">
                <polyline points="2,5 4.5,7.5 8,3" fill="none" stroke="#00E676" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </span>
          )}
        </h3>
        <p style={{ fontSize:12, color:"#6B7A99", margin:0 }}>by {hack.organizer}</p>
      </div>

      {/* Meta rows */}
      <div style={{ borderTop:"1px solid #1C1E2E", padding:"0 15px" }}>
        {[
          { Icon:Calendar, val: formatEventDate(hack.eventStartDate, hack.eventEndDate) },
          { Icon:MapPin,   val: hack.venueName ?? (hack.locationType === "ONLINE" ? "Online" : "TBD") },
          { Icon:Users,    val: teamStr },
          { Icon:Star,     val: hack.registrationFee === 0 ? "Free to register" : `Registration: ${feeStr}` },
        ].map(({ Icon, val }, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 0", borderBottom:"1px solid rgba(28,30,46,0.4)", color:"#6B7A99", fontSize:12 }}>
            <Icon size={12} style={{ color:"#3D4466", flexShrink:0 }} aria-hidden="true"/>
            <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{val}</span>
          </div>
        ))}

        {/* Prize */}
        <div style={{ padding:"10px 0 8px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <PrizeBadge prize={hack.prizePot ?? undefined}/>
          {hack.subGenre && <span style={{ fontSize:11, color:"#3D4466", fontStyle:"italic" }}>{hack.subGenre}</span>}
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding:"12px 15px 14px", borderTop:"1px solid #1C1E2E", marginTop:"auto" }}>
        {open && (
          <div style={{ marginBottom:10 }}>
            <CountdownTimer target={hack.registrationClose}/>
          </div>
        )}
        <LaserButton
          full
          href={hack.registrationUrl}
          external
          aria-label={`Register for ${hack.title}`}
          onClick={e => e.stopPropagation()}
        >
          Register Now <ExternalLink size={13}/>
        </LaserButton>
      </div>
    </GlowCard>
  );
});
