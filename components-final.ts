// ═══════════════════════════════════════════════════════════════
// components/hackathon/HackathonCard.tsx
// Main card shown in the discovery grid — full spec implementation.
// ═══════════════════════════════════════════════════════════════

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


// ═══════════════════════════════════════════════════════════════
// components/hackathon/RoundTimeline.tsx
// SVG vertical timeline showing all competition rounds.
// ═══════════════════════════════════════════════════════════════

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


// ═══════════════════════════════════════════════════════════════
// components/pages/DetailPageClient.tsx
// Full hackathon detail page — hero, 2-col layout, sticky card.
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState, useCallback }  from "react";
import Link                        from "next/link";
import { Bell, Share2, Calendar, MapPin, Users, ExternalLink, ChevronLeft, Activity, Hash, Trophy } from "lucide-react";
import { toast }                   from "sonner";
import { useHackathon }            from "@/lib/hooks/use-hackathons";
import { GlowCard }                from "@/components/ui/GlowCard";
import { LaserButton }             from "@/components/ui/LaserButton";
import { StatusBadge, GenreBadge, CityBadge, PrizeBadge, GENRE_CFG } from "@/components/ui/Badges";
import { CountdownTimer }          from "@/components/ui/CountdownTimer";
import { RoundTimeline }           from "@/components/hackathon/RoundTimeline";
import { HackathonCard }           from "@/components/hackathon/HackathonCard";
import { useHackathons }           from "@/lib/hooks/use-hackathons";
import { useRouter }               from "next/navigation";
import {
  formatEventDate, formatFullDate, formatFee, formatTeamSize,
  isRegistrationOpen, GENRE_COLORS, CITY_LABELS,
  getHackathonShareUrl, generateICS, downloadICS,
  useCopyToClipboard,
} from "@/lib/utils";
import { cloneElement } from "react";

// ── Reading progress bar ──────────────────────────────────────
function ProgressBar() {
  const { useScrollProgress } = require("@/lib/hooks/utils");
  const progress = useScrollProgress();
  return (
    <div style={{ position:"fixed", top:0, left:0, right:0, height:2, zIndex:200, background:"#1C1E2E" }}>
      <div style={{ height:"100%", background:"#00D4FF", width:`${progress * 100}%`, transition:"width 0.05s linear", boxShadow:"0 0 8px rgba(0,212,255,0.6)" }}/>
    </div>
  );
}

export function DetailPageClient({ slug }: { slug: string }) {
  const router   = useRouter();
  const { data: hack, isLoading, isError } = useHackathon(slug);
  const [copied, copy] = useCopyToClipboard();

  // Related events (same genre, excluding current)
  const { data: relatedData } = useHackathons(
    { genres: hack ? [hack.genre as any] : [] },
    1,
    { enabled: !!hack, select: d => ({ ...d, data: d.data.filter(h => h.slug !== slug).slice(0,3) }) }
  );
  const related = relatedData?.data ?? [];

  const handleShare = useCallback(() => {
    if (!hack) return;
    copy(getHackathonShareUrl(hack.slug));
    toast.success("Link copied to clipboard!");
  }, [hack, copy]);

  const handleCalendar = useCallback(() => {
    if (!hack) return;
    const ics = generateICS({
      title:         hack.title,
      description:   hack.shortDescription,
      location:      hack.venueAddress ?? hack.venueName ?? undefined,
      startDate:     new Date(hack.eventStartDate),
      endDate:       new Date(hack.eventEndDate),
      url:           hack.registrationUrl,
      organizerName: hack.organizer,
    });
    downloadICS(hack.slug, ics);
    toast.success(".ics calendar file downloaded");
  }, [hack]);

  if (isLoading) return <div style={{ padding:80, textAlign:"center", color:"#6B7A99" }}>Loading…</div>;
  if (isError || !hack) return (
    <div style={{ padding:80, textAlign:"center", color:"#6B7A99" }}>
      <p style={{ fontSize:16, marginBottom:16 }}>Hackathon not found.</p>
      <LaserButton href="/hackathons">Back to all events</LaserButton>
    </div>
  );

  const color    = GENRE_COLORS[hack.genre] ?? "#00D4FF";
  const genreCfg = GENRE_CFG[hack.genre];
  const open     = isRegistrationOpen(hack.status as any);
  const teamStr  = formatTeamSize(hack.minTeamSize, hack.maxTeamSize, hack.soloAllowed);

  const prizeBreakdown = hack.prizeBreakdown as Record<string,string> | null | undefined;

  return (
    <>
      <ProgressBar/>
      <div style={{ position:"relative", zIndex:1, maxWidth:1200, margin:"0 auto", padding:"28px 24px 80px" }}>

        {/* Back */}
        <Link href="/hackathons"
          style={{ display:"inline-flex", alignItems:"center", gap:6, fontSize:13, color:"#6B7A99", textDecoration:"none", marginBottom:20, transition:"color 0.15s" }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#F0F4FF"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "#6B7A99"}>
          <ChevronLeft size={15}/> All events
        </Link>

        {/* Hero banner */}
        <GlowCard color={color} style={{ marginBottom:28 }}>
          <div style={{ height:180, background: `linear-gradient(140deg,${color}08,${color}18,${color}08)`, position:"relative", overflow:"hidden", display:"flex", alignItems:"flex-end", padding:"0 32px 28px" }}>
            {/* Large circuit decoration */}
            <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0.2 }}
              viewBox="0 0 1200 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <line x1="0"   y1="90" x2="200" y2="90"  stroke={color} strokeWidth="1"/>
              <line x1="200" y1="90" x2="200" y2="30"  stroke={color} strokeWidth="1"/>
              <line x1="200" y1="30" x2="500" y2="30"  stroke={color} strokeWidth="1"/>
              <circle cx="200" cy="90" r="4" fill={color}/>
              <circle cx="500" cy="30" r="4" fill={color}/>
              <line x1="900"  y1="150" x2="1200" y2="150" stroke={color} strokeWidth="1"/>
              <line x1="900"  y1="150" x2="900"  y2="60"  stroke={color} strokeWidth="1"/>
              <line x1="600"  y1="60"  x2="900"  y2="60"  stroke={color} strokeWidth="1"/>
              <circle cx="900" cy="150" r="4" fill={color}/>
              <circle cx="600" cy="60"  r="4" fill={color}/>
            </svg>

            <div style={{ position:"relative", zIndex:1 }}>
              <div style={{ display:"flex", gap:8, marginBottom:14, flexWrap:"wrap" }}>
                <GenreBadge genre={hack.genre}/>
                <StatusBadge status={hack.status}/>
                <CityBadge city={hack.city} locationType={hack.locationType}/>
                {hack.isVerified && (
                  <span style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"3px 8px", background:"rgba(0,230,118,0.1)", border:"1px solid rgba(0,230,118,0.3)", borderRadius:4, fontSize:11, fontWeight:600, color:"#00E676" }}>
                    ✓ Verified
                  </span>
                )}
              </div>
              <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:"clamp(22px,4vw,38px)", fontWeight:800, color:"#F0F4FF", margin:"0 0 6px" }}>
                {hack.title}
              </h1>
              <p style={{ color:"#6B7A99", fontSize:14, margin:0 }}>by {hack.organizer}</p>
            </div>
          </div>
        </GlowCard>

        {/* Two-column layout */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 340px", gap:24, alignItems:"start" }}>

          {/* ── LEFT: Main content ── */}
          <div style={{ display:"flex", flexDirection:"column", gap:20 }}>

            {/* About */}
            <GlowCard color={color}>
              <div style={{ padding:"24px 28px" }}>
                <h2 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 16px", display:"flex", alignItems:"center", gap:8 }}>
                  <Activity size={16} style={{ color }}/> About this event
                </h2>
                {(hack.fullDescription ?? hack.shortDescription).split("\n\n").map((para, i) => (
                  <p key={i} style={{ fontSize:14, color:"#6B7A99", lineHeight:1.8, margin: i === 0 ? "0 0 12px" : "12px 0 0" }}>{para}</p>
                ))}
              </div>
            </GlowCard>

            {/* Event details grid */}
            <GlowCard color={color}>
              <div style={{ padding:"24px 28px" }}>
                <h2 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 20px", display:"flex", alignItems:"center", gap:8 }}>
                  <Hash size={16} style={{ color }}/> Event Details
                </h2>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"14px 24px" }}>
                  {[
                    { label:"Event Dates",     val: formatEventDate(hack.eventStartDate, hack.eventEndDate) },
                    { label:"Venue",           val: hack.venueName ?? "TBD" },
                    ...(hack.venueAddress ? [{ label:"Address", val: hack.venueAddress }] : []),
                    { label:"Location Type",   val: hack.locationType },
                    { label:"Team Size",       val: teamStr },
                    { label:"Registration",    val: formatFee(hack.registrationFee) },
                    { label:"Reg. Opens",      val: formatFullDate(hack.registrationOpen) },
                    { label:"Reg. Closes",     val: formatFullDate(hack.registrationClose) },
                  ].map(({ label, val }) => (
                    <div key={label}>
                      <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600, marginBottom:4 }}>{label}</div>
                      <div style={{ fontSize:14, color:"#F0F4FF" }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </GlowCard>

            {/* Rounds timeline */}
            {hack.rounds?.length > 0 && (
              <GlowCard color={color}>
                <div style={{ padding:"24px 28px" }}>
                  <h2 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 24px", display:"flex", alignItems:"center", gap:8 }}>
                    <Trophy size={16} style={{ color }}/> Competition Rounds
                  </h2>
                  <RoundTimeline rounds={hack.rounds as any[]}/>
                </div>
              </GlowCard>
            )}

            {/* Tags */}
            {hack.tags.length > 0 && (
              <GlowCard color={color}>
                <div style={{ padding:"20px 28px" }}>
                  <h2 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:17, fontWeight:700, color:"#F0F4FF", margin:"0 0 16px" }}>
                    Tracks &amp; Tags
                  </h2>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                    {hack.tags.map(t => (
                      <span key={t} style={{ padding:"5px 12px", background:`${color}10`, border:`1px solid ${color}30`, borderRadius:4, fontSize:13, color, fontWeight:500 }}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </GlowCard>
            )}

            {/* Related events */}
            {related.length > 0 && (
              <div>
                <h2 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:18, fontWeight:700, color:"#F0F4FF", margin:"0 0 16px" }}>
                  More {genreCfg?.label ?? hack.genre}s
                </h2>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:16 }}>
                  {related.map(h => (
                    <HackathonCard key={h.id} hack={h} onClick={() => router.push(`/hackathons/${h.slug}`)}/>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT: Sticky register card ── */}
          <div style={{ position:"sticky", top:80, display:"flex", flexDirection:"column", gap:14 }}>
            <GlowCard color={color}>
              <div style={{ padding:"22px" }}>
                {/* Countdown */}
                <div style={{ textAlign:"center", padding:"14px 0 18px", borderBottom:"1px solid #1C1E2E" }}>
                  <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>
                    Registration
                  </div>
                  <CountdownTimer target={hack.registrationClose}/>
                  <div style={{ fontSize:12, color:"#3D4466", marginTop:6 }}>
                    {open ? "Closes " : "Closed "}{formatFullDate(hack.registrationClose)}
                  </div>
                </div>

                {/* Register CTA */}
                <div style={{ padding:"18px 0 14px", borderBottom:"1px solid #1C1E2E" }}>
                  <LaserButton full href={hack.registrationUrl} external aria-label={`Register for ${hack.title}`}>
                    Register Now <ExternalLink size={14}/>
                  </LaserButton>
                  <div style={{ fontSize:12, textAlign:"center", marginTop:8, color: hack.registrationFee === 0 ? "#00E676" : "#6B7A99" }}>
                    {hack.registrationFee === 0 ? "✓ Free to register" : `Registration fee: ₹${hack.registrationFee.toLocaleString("en-IN")}`}
                  </div>
                </div>

                {/* Info table */}
                <div style={{ padding:"14px 0" }}>
                  {[
                    { label:"Team Size",   val: teamStr },
                    { label:"Mode",        val: hack.locationType },
                    { label:"Venue",       val: hack.venueName ?? "TBD" },
                    { label:"Prize Pool",  val: hack.prizePot ?? "—" },
                    ...(prizeBreakdown?.first  ? [{ label:"1st Place", val: prizeBreakdown.first  }] : []),
                    ...(prizeBreakdown?.second ? [{ label:"2nd Place", val: prizeBreakdown.second }] : []),
                    ...(prizeBreakdown?.third  ? [{ label:"3rd Place", val: prizeBreakdown.third  }] : []),
                  ].map(({ label, val }) => (
                    <div key={label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 0", borderBottom:"1px solid rgba(28,30,46,0.4)" }}>
                      <span style={{ fontSize:12, color:"#6B7A99" }}>{label}</span>
                      <span style={{ fontSize:13, color:"#F0F4FF", fontWeight:500, textAlign:"right", maxWidth:"56%" }}>{val}</span>
                    </div>
                  ))}
                </div>

                {/* Utility actions */}
                <div style={{ paddingTop:14, display:"flex", flexDirection:"column", gap:8 }}>
                  {[
                    { icon:<Bell size={13}/>,     label:"Notify me about updates",    onClick:() => toast.info("Notification sign-in required") },
                    { icon:<Share2 size={13}/>,   label: copied ? "Link copied!" : "Share this event", onClick:handleShare },
                    { icon:<Calendar size={13}/>, label:"Add to calendar (.ics)",     onClick:handleCalendar },
                  ].map(({ icon, label, onClick }) => (
                    <button
                      key={label}
                      onClick={onClick}
                      aria-label={label}
                      style={{ display:"flex", alignItems:"center", gap:8, padding:"9px 14px", background:"transparent", border:"1px solid #1C1E2E", borderRadius:6, color:"#6B7A99", fontSize:13, cursor:"pointer", width:"100%", textAlign:"left", transition:"border-color 0.15s, color 0.15s" }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(0,212,255,0.3)"; (e.currentTarget as HTMLElement).style.color = "#F0F4FF"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "#1C1E2E"; (e.currentTarget as HTMLElement).style.color = "#6B7A99"; }}>
                      {icon}{label}
                    </button>
                  ))}
                </div>
              </div>
            </GlowCard>

            {/* Organizer info */}
            {hack.college && (
              <GlowCard color={color}>
                <div style={{ padding:"18px 20px" }}>
                  <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600, marginBottom:12 }}>Organiser</div>
                  <div style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:15, fontWeight:700, color:"#F0F4FF", marginBottom:4 }}>
                    {hack.college.name}
                  </div>
                  {hack.college.instagramHandle && (
                    <a href={`https://instagram.com/${hack.college.instagramHandle.replace("@","")}`}
                      target="_blank" rel="noopener noreferrer"
                      style={{ fontSize:12, color:"#FF6B9D", textDecoration:"none" }}>
                      {hack.college.instagramHandle}
                    </a>
                  )}
                </div>
              </GlowCard>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
