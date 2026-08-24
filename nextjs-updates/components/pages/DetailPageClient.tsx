// components/pages/DetailPageClient.tsx
// Full hackathon detail page — hero, 2-col layout, sticky card.
//
// CHANGES:
//  - The 1fr/340px two-column layout now stacks below 860px, and the register
//    card is reordered to appear *above* the description on mobile (via
//    useMediaQuery + flex `order`) instead of requiring a long scroll to reach it.
//  - Event-details grid collapses to one column below 480px.
//  - Hero banner switches from a fixed 180px height to auto/min-height on
//    mobile so wrapped titles don't get clipped.
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { Bell, Share2, Calendar, ExternalLink, ChevronLeft, Activity, Hash, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useHackathon } from "@/lib/hooks/use-hackathons";
import { GlowCard } from "@/components/ui/GlowCard";
import { LaserButton } from "@/components/ui/LaserButton";
import { StatusBadge, GenreBadge, CityBadge, GENRE_CFG } from "@/components/ui/Badges";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { RoundTimeline } from "@/components/hackathon/RoundTimeline";
import { NotifyModal } from "@/components/ui/NotifyModal";
import { HackathonCard } from "@/components/hackathon/HackathonCard";
import { useHackathons } from "@/lib/hooks/use-hackathons";
import { useRouter } from "next/navigation";
import { useMediaQuery, useScrollProgress, useCopyToClipboard } from "@/lib/hooks/utils";
import {
  formatEventDate,
  formatFullDate,
  formatFee,
  formatTeamSize,
  isRegistrationOpen,
  GENRE_COLORS,
  getHackathonShareUrl,
  generateICS,
  downloadICS,
} from "@/lib/utils";

const STACK_QUERY = "(max-width: 860px)";
const MOBILE_QUERY = "(max-width: 640px)";
const DETAILS_2COL_QUERY = "(max-width: 480px)";

// ── Reading progress bar ──────────────────────────────────────
function ProgressBar() {
  const progress = useScrollProgress();
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: 2, zIndex: 200, background: "#1C1E2E" }}>
      <div style={{ height: "100%", background: "#00D4FF", width: `${progress * 100}%`, transition: "width 0.05s linear", boxShadow: "0 0 8px rgba(0,212,255,0.6)" }} />
    </div>
  );
}

export function DetailPageClient({ slug }: { slug: string }) {
  const router = useRouter();
  const { data: hack, isLoading, isError } = useHackathon(slug);
  const [copied, copy] = useCopyToClipboard();
  const [notifyOpen, setNotifyOpen] = useState(false);
  const stack = useMediaQuery(STACK_QUERY);
  const mobile = useMediaQuery(MOBILE_QUERY);
  const details2colStack = useMediaQuery(DETAILS_2COL_QUERY);

  // Related events (same genre, excluding current)
  const { data: relatedData } = useHackathons(
    { genres: hack ? [hack.genre as any] : [] },
    1,
    { enabled: !!hack, select: (d) => ({ ...d, data: d.data.filter((h) => h.slug !== slug).slice(0, 3) }) }
  );
  const related = relatedData?.data ?? [];

  const handleShare = useCallback(() => {
    if (!hack) return;
    copy(getHackathonShareUrl(hack.slug));
    toast.success("Link copied to clipboard!");
  }, [hack, copy]);

  const handleCalendar = useCallback(() => {
    if (!hack) return;
    const venue = hack.venueAddress ?? hack.venueName;
    const ics = generateICS({
      title: hack.title,
      description: hack.shortDescription,
      ...(venue ? { location: venue } : {}),
      startDate: new Date(hack.eventStartDate),
      endDate: new Date(hack.eventEndDate),
      url: hack.registrationUrl,
      organizerName: hack.organizer,
    });
    downloadICS(hack.slug, ics);
    toast.success(".ics calendar file downloaded");
  }, [hack]);

  if (isLoading) return <div style={{ padding: 80, textAlign: "center", color: "#6B7A99" }}>Loading…</div>;
  if (isError || !hack)
    return (
      <div style={{ padding: 80, textAlign: "center", color: "#6B7A99" }}>
        <p style={{ fontSize: 16, marginBottom: 16 }}>Hackathon not found.</p>
        <LaserButton href="/hackathons">Back to all events</LaserButton>
      </div>
    );

  const color = GENRE_COLORS[hack.genre] ?? "#00D4FF";
  const genreCfg = GENRE_CFG[hack.genre];
  const open = isRegistrationOpen(hack.status as any);
  const teamStr = formatTeamSize(hack.minTeamSize, hack.maxTeamSize, hack.soloAllowed);

  const prizeBreakdown = hack.prizeBreakdown as Record<string, string> | null | undefined;

  return (
    <>
      <ProgressBar />
      <div style={{ position: "relative", zIndex: 1, maxWidth: 1200, margin: "0 auto", padding: mobile ? "20px 16px 56px" : "28px 24px 80px" }}>
        {/* Back */}
        <Link
          href="/hackathons"
          style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "#6B7A99", textDecoration: "none", marginBottom: 20, transition: "color 0.15s" }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#F0F4FF")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#6B7A99")}
        >
          <ChevronLeft size={15} /> All events
        </Link>

        {/* Hero banner */}
        <GlowCard color={color} style={{ marginBottom: 28 }}>
          <div
            style={{
              height: mobile ? "auto" : 180,
              minHeight: mobile ? 150 : undefined,
              background: `linear-gradient(140deg,${color}08,${color}18,${color}08)`,
              position: "relative",
              overflow: "hidden",
              display: "flex",
              alignItems: "flex-end",
              padding: mobile ? "20px 20px 22px" : "0 32px 28px",
            }}
          >
            {/* Large circuit decoration */}
            <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.2 }} viewBox="0 0 1200 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <line x1="0" y1="90" x2="200" y2="90" stroke={color} strokeWidth="1" />
              <line x1="200" y1="90" x2="200" y2="30" stroke={color} strokeWidth="1" />
              <line x1="200" y1="30" x2="500" y2="30" stroke={color} strokeWidth="1" />
              <circle cx="200" cy="90" r="4" fill={color} />
              <circle cx="500" cy="30" r="4" fill={color} />
              <line x1="900" y1="150" x2="1200" y2="150" stroke={color} strokeWidth="1" />
              <line x1="900" y1="150" x2="900" y2="60" stroke={color} strokeWidth="1" />
              <line x1="600" y1="60" x2="900" y2="60" stroke={color} strokeWidth="1" />
              <circle cx="900" cy="150" r="4" fill={color} />
              <circle cx="600" cy="60" r="4" fill={color} />
            </svg>

            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                <GenreBadge genre={hack.genre} />
                <StatusBadge status={hack.status} />
                <CityBadge city={hack.city} locationType={hack.locationType} />
                {hack.isVerified && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", background: "rgba(0,230,118,0.1)", border: "1px solid rgba(0,230,118,0.3)", borderRadius: 4, fontSize: 11, fontWeight: 600, color: "#00E676" }}>
                    ✓ Verified
                  </span>
                )}
              </div>
              <h1 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: "clamp(22px,4vw,38px)", fontWeight: 800, color: "#F0F4FF", margin: "0 0 6px" }}>{hack.title}</h1>
              <p style={{ color: "#6B7A99", fontSize: 14, margin: 0 }}>by {hack.organizer}</p>
            </div>
          </div>
        </GlowCard>

        {/* Two-column layout */}
        <div style={{ display: "grid", gridTemplateColumns: stack ? "1fr" : "1fr 340px", gap: 24, alignItems: "start" }}>
          {/* ── LEFT: Main content ── */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20, order: stack ? 2 : 1 }}>
            {/* About */}
            <GlowCard color={color}>
              <div style={{ padding: mobile ? "18px 18px" : "24px 28px" }}>
                <h2 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 17, fontWeight: 700, color: "#F0F4FF", margin: "0 0 16px", display: "flex", alignItems: "center", gap: 8 }}>
                  <Activity size={16} style={{ color }} /> About this event
                </h2>
                {hack.shortDescription.split("\n\n").map((para: string, i: number) => (
                  <p key={i} style={{ fontSize: 14, color: "#6B7A99", lineHeight: 1.8, margin: i === 0 ? "0 0 12px" : "12px 0 0" }}>
                    {para}
                  </p>
                ))}
              </div>
            </GlowCard>

            {/* Event details grid */}
            <GlowCard color={color}>
              <div style={{ padding: mobile ? "18px 18px" : "24px 28px" }}>
                <h2 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 17, fontWeight: 700, color: "#F0F4FF", margin: "0 0 20px", display: "flex", alignItems: "center", gap: 8 }}>
                  <Hash size={16} style={{ color }} /> Event Details
                </h2>
                <div style={{ display: "grid", gridTemplateColumns: details2colStack ? "1fr" : "1fr 1fr", gap: "14px 24px" }}>
                  {[
                    { label: "Event Dates", val: formatEventDate(hack.eventStartDate, hack.eventEndDate) },
                    { label: "Venue", val: hack.venueName ?? "TBD" },
                    ...(hack.venueAddress ? [{ label: "Address", val: hack.venueAddress }] : []),
                    { label: "Location Type", val: hack.locationType },
                    { label: "Team Size", val: teamStr },
                    { label: "Registration", val: formatFee(hack.registrationFee) },
                  ].map(({ label, val }) => (
                    <div key={label}>
                      <div style={{ fontSize: 11, color: "#3D4466", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600, marginBottom: 4 }}>{label}</div>
                      <div style={{ fontSize: 14, color: "#F0F4FF" }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </GlowCard>

            {/* Rounds timeline */}
            {hack.rounds?.length > 0 && (
              <GlowCard color={color}>
                <div style={{ padding: mobile ? "18px 18px" : "24px 28px" }}>
                  <h2 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 17, fontWeight: 700, color: "#F0F4FF", margin: "0 0 24px", display: "flex", alignItems: "center", gap: 8 }}>
                    <Trophy size={16} style={{ color }} /> Competition Rounds
                  </h2>
                  <RoundTimeline rounds={hack.rounds as any[]} />
                </div>
              </GlowCard>
            )}

            {/* Tags */}
            {hack.tags.length > 0 && (
              <GlowCard color={color}>
                <div style={{ padding: mobile ? "18px 18px" : "20px 28px" }}>
                  <h2 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 17, fontWeight: 700, color: "#F0F4FF", margin: "0 0 16px" }}>Tracks &amp; Tags</h2>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {hack.tags.map((t) => (
                      <span key={t} style={{ padding: "5px 12px", background: `${color}10`, border: `1px solid ${color}30`, borderRadius: 4, fontSize: 13, color, fontWeight: 500 }}>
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
                <h2 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 18, fontWeight: 700, color: "#F0F4FF", margin: "0 0 16px" }}>More {genreCfg?.label ?? hack.genre}s</h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 16 }}>
                  {related.map((h) => (
                    <HackathonCard key={h.id} hack={h} onClick={() => router.push(`/hackathons/${h.slug}`)} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT: register card — promoted above the description on mobile ── */}
          <div style={{ position: stack ? "static" : "sticky", top: 80, display: "flex", flexDirection: "column", gap: 14, order: stack ? 1 : 2 }}>
            <GlowCard color={color}>
              <div style={{ padding: "22px" }}>
                {/* Countdown */}
                <div style={{ textAlign: "center", padding: "14px 0 18px", borderBottom: "1px solid #1C1E2E" }}>
                  <div style={{ fontSize: 11, color: "#3D4466", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600, marginBottom: 10 }}>Registration</div>
                  <CountdownTimer target={hack.registrationClose} />
                  <div style={{ fontSize: 12, color: "#3D4466", marginTop: 6 }}>
                    {open ? "Closes " : "Closed "}
                    {formatFullDate(hack.registrationClose)}
                  </div>
                </div>

                {/* Register CTA */}
                <div style={{ padding: "18px 0 14px", borderBottom: "1px solid #1C1E2E" }}>
                  <LaserButton full href={hack.registrationUrl} external aria-label={`Register for ${hack.title}`}>
                    Register Now <ExternalLink size={14} />
                  </LaserButton>
                  <div style={{ fontSize: 12, textAlign: "center", marginTop: 8, color: hack.registrationFee === 0 ? "#00E676" : "#6B7A99" }}>
                    {hack.registrationFee === 0 ? "✓ Free to register" : `Registration fee: ₹${hack.registrationFee.toLocaleString("en-IN")}`}
                  </div>
                </div>

                {/* Info table */}
                <div style={{ padding: "14px 0" }}>
                  {[
                    { label: "Team Size", val: teamStr },
                    { label: "Mode", val: hack.locationType },
                    { label: "Venue", val: hack.venueName ?? "TBD" },
                    { label: "Prize Pool", val: hack.prizePot ?? "—" },
                    ...(prizeBreakdown?.first ? [{ label: "1st Place", val: prizeBreakdown.first }] : []),
                    ...(prizeBreakdown?.second ? [{ label: "2nd Place", val: prizeBreakdown.second }] : []),
                    ...(prizeBreakdown?.third ? [{ label: "3rd Place", val: prizeBreakdown.third }] : []),
                  ].map(({ label, val }) => (
                    <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid rgba(28,30,46,0.4)" }}>
                      <span style={{ fontSize: 12, color: "#6B7A99" }}>{label}</span>
                      <span style={{ fontSize: 13, color: "#F0F4FF", fontWeight: 500, textAlign: "right", maxWidth: "56%" }}>{val}</span>
                    </div>
                  ))}
                </div>

                {/* Utility actions */}
                <div style={{ paddingTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    { icon: <Bell size={13} />, label: "Notify me about updates", onClick: () => setNotifyOpen(true) },
                    { icon: <Share2 size={13} />, label: copied ? "Link copied!" : "Share this event", onClick: handleShare },
                    { icon: <Calendar size={13} />, label: "Add to calendar (.ics)", onClick: handleCalendar },
                  ].map(({ icon, label, onClick }) => (
                    <button
                      key={label}
                      onClick={onClick}
                      aria-label={label}
                      style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 14px", background: "transparent", border: "1px solid #1C1E2E", borderRadius: 6, color: "#6B7A99", fontSize: 13, cursor: "pointer", width: "100%", textAlign: "left", transition: "border-color 0.15s, color 0.15s" }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.borderColor = "rgba(0,212,255,0.3)";
                        (e.currentTarget as HTMLElement).style.color = "#F0F4FF";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.borderColor = "#1C1E2E";
                        (e.currentTarget as HTMLElement).style.color = "#6B7A99";
                      }}
                    >
                      {icon}
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </GlowCard>

            {/* Organizer info */}
            {hack.college && (
              <GlowCard color={color}>
                <div style={{ padding: "18px 20px" }}>
                  <div style={{ fontSize: 11, color: "#3D4466", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600, marginBottom: 12 }}>Organiser</div>
                  <div style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: 15, fontWeight: 700, color: "#F0F4FF", marginBottom: 4 }}>{hack.college.name}</div>
                  {hack.college.instagramHandle && (
                    <a href={`https://instagram.com/${hack.college.instagramHandle.replace("@", "")}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#FF6B9D", textDecoration: "none" }}>
                      {hack.college.instagramHandle}
                    </a>
                  )}
                </div>
              </GlowCard>
            )}
          </div>
        </div>
      </div>
      <NotifyModal open={notifyOpen} onClose={() => setNotifyOpen(false)} hackathonId={hack.id} hackathonTitle={hack.title} />
    </>
  );
}
