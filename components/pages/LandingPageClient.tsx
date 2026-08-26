// components/pages/LandingPageClient.tsx
// Consumes RSC-prefetched TanStack Query cache.
// Zero loading states on first render.
//
// CHANGES:
//  - Stats / featured-carousel / this-week / how-it-works grids now collapse
//    responsively via useMediaQuery instead of fixed grid-template-columns.
//  - Added HeroRadarField (ambient 3D radar background) and YarnCat (mascot,
//    top-right of the hero, hidden on very small phones) — both in
//    components/three/.
//  - Fixed a latent bug: the How It Works loop returned unkeyed <> fragments;
//    now uses <Fragment key=...>.
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState, useEffect, Fragment } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Code2, Lightbulb, FileText, Database, Palette, Hammer, Terminal, Sparkles, Shield, type LucideIcon } from "lucide-react";
import { useFeaturedHackathons, useHackathons } from "@/lib/hooks/use-hackathons";
import { useAnimatedNumber, useMediaQuery } from "@/lib/hooks/utils";
import { LaserGrid } from "@/components/ui/LaserGrid";
import { GlowCard } from "@/components/ui/GlowCard";
import { LaserButton } from "@/components/ui/LaserButton";
import { StatusBadge, GenreBadge, CityBadge, PrizeBadge } from "@/components/ui/Badges";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { SearchBar } from "@/components/ui/SearchBar";
import { HeroRadarField } from "@/components/three/HeroRadarField";
import { YarnCat } from "@/components/three/YarnCat";
import { useRouter } from "next/navigation";
import { useFilterStore } from "@/lib/stores/filter.store";
import { formatEventDate, formatShortDate, GENRE_COLORS, GENRE_LABELS, CITY_LABELS } from "@/lib/utils";
import type { Hackathon, HackathonGenre } from "@/lib/hooks/use-hackathons";

// Shared breakpoints — kept in one place so the hero, carousel, and grids agree.
const STACK_QUERY = "(max-width: 860px)"; // fixed-sidebar-style 2-col layouts
const MOBILE_QUERY = "(max-width: 640px)"; // general mobile tightening

// ── Animated stat block ───────────────────────────────────────
function StatBlock({ target, suffix = "", prefix = "", label }: { target: number; suffix?: string; prefix?: string; label: string }) {
  const [val, ref] = useAnimatedNumber(target, 2200);
  return (
    <div ref={ref as any} style={{ textAlign: "center" }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: "clamp(28px,4vw,38px)", fontWeight: 800, color: "#00D4FF", lineHeight: 1 }}>
        {prefix}
        {val.toLocaleString("en-IN")}
        {suffix}
      </div>
      <div style={{ fontSize: 11, color: "#6B7A99", marginTop: 5, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 }}>{label}</div>
    </div>
  );
}

// ── Genre quick-access strip ──────────────────────────────────
const GENRE_STRIP: Array<{ key: HackathonGenre; nav: string }> = [
  { key: "HACKATHON", nav: "/hackathons" },
  { key: "IDEATHON", nav: "/ideathons" },
  { key: "CASE_STUDY", nav: "/case-studies" },
  { key: "DATATHON", nav: "/datathons" },
  { key: "DESIGN_SPRINT", nav: "/design" },
  { key: "BUILD_SPRINT", nav: "/build" },
  { key: "CODING_CONTEST", nav: "/coding" },
  { key: "OPEN_INNOVATION", nav: "/open" },
  { key: "CTF", nav: "/ctf" },
];

const GENRE_ICONS: Record<HackathonGenre, LucideIcon> = {
  HACKATHON:       Code2,
  IDEATHON:        Lightbulb,
  CASE_STUDY:      FileText,
  DATATHON:        Database,
  DESIGN_SPRINT:   Palette,
  BUILD_SPRINT:    Hammer,
  CODING_CONTEST:  Terminal,
  OPEN_INNOVATION: Sparkles,
  CTF:             Shield,
};

// ── Featured carousel ─────────────────────────────────────────
function FeaturedCarousel({ hacks }: { hacks: Hackathon[] }) {
  const [idx, setIdx] = useState(0);
  const cur = hacks[idx] ?? hacks[0];
  const stack = useMediaQuery(STACK_QUERY);
  const mobile = useMediaQuery(MOBILE_QUERY);

  useEffect(() => {
    if (hacks.length <= 1) return;
    const iv = setInterval(() => setIdx((i) => (i + 1) % hacks.length), 4500);
    return () => clearInterval(iv);
  }, [hacks.length]);

  if (!cur) return null;
  const color = GENRE_COLORS[cur.genre] ?? "#00D4FF";

  return (
    <section aria-label="Featured hackathons" style={{ maxWidth: 1200, margin: "0 auto", padding: mobile ? "0 16px 56px" : "0 24px 80px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "#F0F4FF", margin: 0 }}>Featured Events</h2>
        <div style={{ display: "flex", gap: 8 }} aria-label="Carousel controls">
          {hacks.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              aria-label={`Go to featured event ${i + 1}`}
              style={{ width: i === idx ? 24 : 8, height: 8, borderRadius: 4, background: i === idx ? "#00D4FF" : "#1C1E2E", border: "none", cursor: "pointer", padding: 0, transition: "all 0.3s" }}
            />
          ))}
        </div>
      </div>

      <GlowCard color={color} key={cur.id}>
        <div style={{ display: "grid", gridTemplateColumns: stack ? "1fr" : "1fr 340px" }}>
          {/* Left: details */}
          <div style={{ padding: mobile ? "24px 20px" : "32px 36px" }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
              <GenreBadge genre={cur.genre} />
              <CityBadge city={cur.city} locationType={cur.locationType} />
              <StatusBadge status={cur.status} />
            </div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(20px,3vw,26px)", fontWeight: 800, color: "#F0F4FF", margin: "0 0 8px" }}>{cur.title}</h3>
            <p style={{ color: "#6B7A99", fontSize: 14, margin: "0 0 16px" }}>by {cur.organizer}</p>
            <p style={{ color: "#6B7A99", fontSize: 14, lineHeight: 1.7, margin: "0 0 20px" }}>{cur.shortDescription}</p>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13, color: "#6B7A99", marginBottom: 20 }}>
              <span>📅 {formatEventDate(cur.eventStartDate, cur.eventEndDate)}</span>
            </div>
            <Link href={`/hackathons/${cur.slug}`} style={{ textDecoration: "none" }}>
              <LaserButton>
                View Details <ArrowRight size={14} />
              </LaserButton>
            </Link>
          </div>

          {/* Right: countdown + prize */}
          <div
            style={{
              borderLeft: stack ? "none" : "1px solid #1C1E2E",
              borderTop: stack ? "1px solid #1C1E2E" : "none",
              padding: mobile ? "24px 20px" : "32px 28px",
              background: "rgba(15,16,24,0.5)",
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: "#3D4466", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600, marginBottom: 10 }}>Registration</div>
              <CountdownTimer target={cur.registrationClose} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#3D4466", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600, marginBottom: 10 }}>Prize Pool</div>
              <PrizeBadge prize={cur.prizePot ?? null} />
            </div>
          </div>
        </div>
      </GlowCard>
    </section>
  );
}

export function LandingPageClient() {
  const router = useRouter();
  const applyGenreOnly = useFilterStore((s) => s.applyGenreOnly);
  const stack = useMediaQuery(STACK_QUERY);
  const mobile = useMediaQuery(MOBILE_QUERY);
  const showCat = !useMediaQuery("(max-width: 560px)");
  const catSize = stack ? 104 : 142;

  const { data: featuredData } = useFeaturedHackathons();
  const featured = featuredData ?? [];

  const { data: mumbaiData } = useHackathons({ cities: ["MUMBAI", "MUMBAI", "NAVI_MUMBAI"], sort: "closing" }, 1);
  const { data: puneData } = useHackathons({ cities: ["PUNE"], sort: "closing" }, 1);

  const mumbaiHacks = (mumbaiData?.data ?? []).slice(0, 4);
  const puneHacks = (puneData?.data ?? []).slice(0, 4);

  const handleGenreClick = (key: HackathonGenre, nav: string) => {
    applyGenreOnly(key);
    router.push(nav);
  };

  return (
    <div style={{ position: "relative", zIndex: 1 }}>
      <LaserGrid />

      {/* ── HERO ── */}
      <section
        aria-label="Hero"
        style={{
          minHeight: "calc(100vh - 60px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: mobile ? "44px 18px 60px" : "60px 24px 80px",
          textAlign: "center",
          position: "relative",
        }}
      >
        {/* Ambient 3D radar field, behind everything in the hero */}
        <HeroRadarField />

        {/* Yarn cat mascot, top-right beside the mobile hamburger / nav —
            hidden on very small phones to keep the headline clear */}
        {showCat && (
          <div style={{ position: "absolute", top: 2, right: 14, pointerEvents: "none", zIndex: 2 }}>
            <YarnCat size={catSize} />
          </div>
        )}

        {/* Eyebrow */}
        <div className="au" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24, padding: "6px 16px", background: "rgba(0,212,255,0.08)", border: "1px solid rgba(0,212,255,0.2)", borderRadius: 20 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#00E676", display: "inline-block" }} />
          <span style={{ fontSize: 12, color: "#00D4FF", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>Live — Updated Every 6 Hours</span>
        </div>

        <h1 className="au d1" style={{ fontFamily: "var(--font-display)", fontSize: "clamp(40px,7vw,76px)", fontWeight: 800, lineHeight: 1.05, color: "#F0F4FF", margin: "0 0 20px", maxWidth: 900, letterSpacing: "-0.03em" }}>
          Find Your Next <span style={{ color: "#00D4FF" }}>Hackathon.</span>
        </h1>

        <p className="au d2" style={{ fontSize: "clamp(15px,2vw,19px)", color: "#6B7A99", maxWidth: 640, margin: "0 0 48px", lineHeight: 1.6 }}>
          Every ideathon, hackathon, and case competition across Mumbai &amp; Pune — in one live feed. Verified data. Real countdowns.
        </p>

        {/* Search */}
        <div className="au d3" style={{ width: "100%", maxWidth: 560, marginBottom: 32 }}>
          <SearchBar />
        </div>

        {/* CTAs */}
        <div className="au d4" style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <LaserButton href="/hackathons">
            Browse All Events <ArrowRight size={15} />
          </LaserButton>
          <LaserButton secondary href="/map">
            Map View <ChevronRight size={15} />
          </LaserButton>
        </div>

        {/* Stats */}
        <div
          className="au d5"
          style={{
            display: "grid",
            gridTemplateColumns: stack ? "repeat(2,1fr)" : "repeat(4,1fr)",
            gap: mobile ? "22px 16px" : stack ? "28px 24px" : "32px 40px",
            maxWidth: 700,
            width: "100%",
            marginTop: 72,
            padding: mobile ? "22px 18px" : stack ? "26px 28px" : "32px 40px",
            background: "rgba(10,11,18,0.6)",
            border: "1px solid #1C1E2E",
            borderRadius: 12,
            backdropFilter: "blur(12px)",
          }}
        >
          <StatBlock target={247} suffix="+" label="Events Listed" />
          <StatBlock target={38} label="Colleges" />
          <StatBlock target={12} suffix="L+" prefix="₹" label="In Prizes" />
          <div style={{ textAlign: "center" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#00E676", display: "inline-block" }} />
              <span style={{ fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 800, color: "#00E676", lineHeight: 1 }}>Live</span>
            </div>
            <div style={{ fontSize: 11, color: "#6B7A99", marginTop: 5, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 }}>Updates</div>
          </div>
        </div>
      </section>

      {/* ── GENRE STRIP ── */}
      <section aria-label="Browse by genre" style={{ padding: mobile ? "0 16px 56px" : "0 24px 80px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "#F0F4FF", margin: 0 }}>Browse by Category</h2>
            <LaserButton small secondary href="/hackathons">
              View All <ChevronRight size={13} />
            </LaserButton>
          </div>
          <div className="hscroll">
            <div style={{ display: "flex", gap: 12, paddingBottom: 8, width: "max-content" }}>
              {GENRE_STRIP.map(({ key, nav }) => {
                const color = GENRE_COLORS[key] ?? "#00D4FF";
                const Icon = GENRE_ICONS[key];
                return (
                  <GlowCard key={key} color={color} onClick={() => handleGenreClick(key, nav)} style={{ cursor: "pointer", width: 152, flexShrink: 0 }}>
                    <div style={{ padding: "18px 16px 16px" }}>
                      <div style={{ width: 36, height: 36, background: `${color}18`, border: `1px solid ${color}44`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color, marginBottom: 12 }}>
                        <Icon size={18} />
                      </div>
                      <div style={{ fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 700, color: "#F0F4FF", marginBottom: 4 }}>{GENRE_LABELS[key]}</div>
                    </div>
                  </GlowCard>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURED ── */}
      {featured.length > 0 && <FeaturedCarousel hacks={featured} />}

      {/* ── THIS WEEK ── */}
      <section aria-label="This week's events" style={{ padding: mobile ? "0 16px 56px" : "0 24px 80px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: mobile ? 28 : 40 }}>
          {[
            { label: "This Week in Mumbai", hacks: mumbaiHacks },
            { label: "This Week in Pune", hacks: puneHacks },
          ].map(({ label, hacks }) => (
            <div key={label}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, color: "#F0F4FF", margin: 0 }}>{label}</h2>
                <LaserButton small secondary href="/hackathons">
                  View All
                </LaserButton>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {hacks.map((h) => {
                  const color = GENRE_COLORS[h.genre] ?? "#00D4FF";
                  return (
                    <Link key={h.id} href={`/hackathons/${h.slug}`} style={{ textDecoration: "none" }}>
                      <GlowCard color={color} style={{ cursor: "pointer" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 16px" }}>
                          <div style={{ width: 10, height: 10, borderRadius: "50%", background: color, flexShrink: 0 }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 700, color: "#F0F4FF", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.title}</div>
                            <div style={{ fontSize: 12, color: "#6B7A99" }}>
                              {formatShortDate(h.eventStartDate)} · {CITY_LABELS[h.city]}
                            </div>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                            <StatusBadge status={h.status} />
                            <PrizeBadge prize={h.prizePot ?? null} />
                          </div>
                        </div>
                      </GlowCard>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section aria-label="How HackRadar works" style={{ padding: mobile ? "0 16px 72px" : "0 24px 100px" }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "#F0F4FF", textAlign: "center", marginBottom: 48 }}>How It Works</h2>
          <div style={{ display: "grid", gridTemplateColumns: stack ? "1fr" : "1fr auto 1fr auto 1fr", gap: stack ? 14 : 0, alignItems: "center" }}>
            {[
              { n: "01", title: "Discover", desc: "Browse 247+ verified events from 38 colleges, updated every 6 hours from Unstop, Devfolio, HackerEarth, and Instagram." },
              { n: "02", title: "Filter & Match", desc: "Narrow by genre, city, prize pool, team size, fee, and registration deadline. Save your search." },
              { n: "03", title: "Register in 1 Click", desc: "Direct link to the official registration page. No middlemen, no account required." },
            ].map((step, i) => (
              <Fragment key={step.n}>
                <GlowCard>
                  <div style={{ padding: "28px 24px", textAlign: "center" }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "#00D4FF", letterSpacing: "0.2em", marginBottom: 12 }}>{step.n}</div>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700, color: "#F0F4FF", marginBottom: 10 }}>{step.title}</div>
                    <div style={{ fontSize: 13, color: "#6B7A99", lineHeight: 1.6 }}>{step.desc}</div>
                  </div>
                </GlowCard>
                {i < 2 && (
                  <div style={{ padding: "0 8px", display: "flex", justifyContent: "center", transform: stack ? "rotate(90deg)" : "none" }}>
                    <svg width="32" height="12" viewBox="0 0 32 12" aria-hidden="true">
                      <line x1="0" y1="6" x2="26" y2="6" stroke="#1C1E2E" strokeWidth="1" />
                      <polygon points="22,3 32,6 22,9" fill="#00D4FF" opacity="0.5" />
                    </svg>
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
