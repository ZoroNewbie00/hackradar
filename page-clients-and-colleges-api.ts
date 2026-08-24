// ═══════════════════════════════════════════════════════════════
// components/pages/LandingPageClient.tsx
// Consumes RSC-prefetched TanStack Query cache.
// Zero loading states on first render.
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState, useEffect }          from "react";
import Link                               from "next/link";
import { ArrowRight, ChevronRight }       from "lucide-react";
import { useFeaturedHackathons, useHackathons } from "@/lib/hooks/use-hackathons";
import { useAnimatedNumber }             from "@/lib/hooks/utils";
import { LaserGrid }                     from "@/components/ui/LaserGrid";
import { GlowCard }                      from "@/components/ui/GlowCard";
import { LaserButton }                   from "@/components/ui/LaserButton";
import { HackathonCard }                 from "@/components/hackathon/HackathonCard";
import { StatusBadge }                   from "@/components/ui/StatusBadge";
import { GenreBadge }                    from "@/components/ui/GenreBadge";
import { CityBadge }                     from "@/components/ui/CityBadge";
import { PrizeBadge }                    from "@/components/ui/PrizeBadge";
import { CountdownTimer }                from "@/components/ui/CountdownTimer";
import { SearchBar }                     from "@/components/ui/SearchBar";
import { useRouter }                     from "next/navigation";
import { useFilterStore }                from "@/lib/stores/filter.store";
import { formatEventDate, formatShortDate, GENRE_COLORS, GENRE_LABELS, CITY_LABELS } from "@/lib/utils";
import type { Hackathon, HackathonGenre } from "@/lib/hooks/use-hackathons";

// ── Animated stat block ───────────────────────────────────────
function StatBlock({ target, suffix = "", prefix = "", label }: {
  target: number; suffix?: string; prefix?: string; label: string;
}) {
  const [val, ref] = useAnimatedNumber(target, 2200);
  return (
    <div ref={ref as any} style={{ textAlign:"center" }}>
      <div style={{ fontFamily:"var(--font-display)", fontSize:"clamp(28px,4vw,38px)", fontWeight:800, color:"#00D4FF", lineHeight:1 }}>
        {prefix}{val.toLocaleString("en-IN")}{suffix}
      </div>
      <div style={{ fontSize:11, color:"#6B7A99", marginTop:5, letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600 }}>
        {label}
      </div>
    </div>
  );
}

// ── Genre quick-access strip ──────────────────────────────────
const GENRE_STRIP: Array<{ key: HackathonGenre; nav: string }> = [
  { key:"HACKATHON",       nav:"/hackathons"   },
  { key:"IDEATHON",        nav:"/ideathons"    },
  { key:"CASE_STUDY",      nav:"/case-studies" },
  { key:"DATATHON",        nav:"/datathons"    },
  { key:"DESIGN_SPRINT",   nav:"/design"       },
  { key:"BUILD_SPRINT",    nav:"/build"        },
  { key:"CODING_CONTEST",  nav:"/coding"       },
  { key:"OPEN_INNOVATION", nav:"/open"         },
];

// ── Featured carousel ─────────────────────────────────────────
function FeaturedCarousel({ hacks }: { hacks: Hackathon[] }) {
  const [idx, setIdx] = useState(0);
  const cur           = hacks[idx] ?? hacks[0];

  useEffect(() => {
    if (hacks.length <= 1) return;
    const iv = setInterval(() => setIdx(i => (i + 1) % hacks.length), 4500);
    return () => clearInterval(iv);
  }, [hacks.length]);

  if (!cur) return null;
  const color = GENRE_COLORS[cur.genre] ?? "#00D4FF";

  return (
    <section aria-label="Featured hackathons" style={{ maxWidth:1200, margin:"0 auto", padding:"0 24px 80px" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24 }}>
        <h2 style={{ fontFamily:"var(--font-display)", fontSize:22, fontWeight:700, color:"#F0F4FF", margin:0 }}>
          Featured Events
        </h2>
        <div style={{ display:"flex", gap:8 }} aria-label="Carousel controls">
          {hacks.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)} aria-label={`Go to featured event ${i + 1}`}
              style={{ width: i === idx ? 24 : 8, height:8, borderRadius:4, background: i === idx ? "#00D4FF" : "#1C1E2E", border:"none", cursor:"pointer", padding:0, transition:"all 0.3s" }}/>
          ))}
        </div>
      </div>

      <GlowCard color={color} key={cur.id}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 340px" }}>
          {/* Left: details */}
          <div style={{ padding:"32px 36px" }}>
            <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap" }}>
              <GenreBadge genre={cur.genre}/> <StatusBadge status={cur.status}/> <CityBadge city={cur.city} locationType={cur.locationType}/>
            </div>
            <h3 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(22px,3vw,30px)", fontWeight:800, color:"#F0F4FF", margin:"0 0 8px" }}>
              {cur.title}
            </h3>
            <p style={{ fontSize:14, color:"#6B7A99", marginBottom:28, lineHeight:1.6 }}>{cur.shortDescription}</p>

            <div style={{ display:"flex", gap:24, marginBottom:28, flexWrap:"wrap" }}>
              {[
                { icon:"📅", val: formatEventDate(cur.eventStartDate, cur.eventEndDate) },
                { icon:"📍", val: cur.venueName ?? CITY_LABELS[cur.city] },
                { icon:"👥", val: `${cur.minTeamSize}–${cur.maxTeamSize} members` },
              ].map(row => (
                <span key={row.icon} style={{ display:"flex", alignItems:"center", gap:6, color:"#6B7A99", fontSize:13 }}>
                  <span>{row.icon}</span>{row.val}
                </span>
              ))}
            </div>

            <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap" }}>
              <LaserButton href={`/hackathons/${cur.slug}`}>View Details <ChevronRight size={14}/></LaserButton>
              <LaserButton secondary href={cur.registrationUrl} external>Register <ArrowRight size={13}/></LaserButton>
              <PrizeBadge prize={cur.prizePot}/>
            </div>
          </div>

          {/* Right: countdown + prize + rounds */}
          <div style={{ borderLeft:"1px solid #1C1E2E", padding:"32px 28px", background:"rgba(15,16,24,0.5)", display:"flex", flexDirection:"column", gap:22 }}>
            <div>
              <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Reg. Closes</div>
              <CountdownTimer target={cur.registrationClose}/>
              <div style={{ fontSize:12, color:"#3D4466", marginTop:6 }}>{formatShortDate(cur.registrationClose)}</div>
            </div>
            {cur.prizePot && (
              <div>
                <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Prize Pool</div>
                <PrizeBadge prize={cur.prizePot}/>
                {cur.prizeBreakdown && typeof cur.prizeBreakdown === "object" && (
                  <div style={{ marginTop:8 }}>
                    {Object.entries(cur.prizeBreakdown as Record<string,string>).slice(0,3).map(([k,v]) => (
                      <div key={k} style={{ fontSize:12, color:"#6B7A99", marginBottom:3 }}>
                        <span style={{ textTransform:"capitalize" }}>{k}</span>: {v}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {cur.tags.length > 0 && (
              <div>
                <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Tracks</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {cur.tags.slice(0,5).map(t => (
                    <span key={t} style={{ padding:"3px 8px", background:"#0F1018", border:"1px solid #1C1E2E", borderRadius:4, fontSize:11, color:"#6B7A99" }}>{t}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </GlowCard>
    </section>
  );
}

// ── Main landing page ─────────────────────────────────────────
export function LandingPageClient() {
  const router        = useRouter();
  const applyGenreOnly = useFilterStore(s => s.applyGenreOnly);

  const { data: featuredData } = useFeaturedHackathons();
  const featured = featuredData ?? [];

  const { data: mumbaiData } = useHackathons({ cities:["MUMBAI","MUMBAI","NAVI_MUMBAI"], sort:"closing" }, 1);
  const { data: puneData   } = useHackathons({ cities:["PUNE"], sort:"closing" }, 1);

  const mumbaiHacks = (mumbaiData?.data ?? []).slice(0, 4);
  const puneHacks   = (puneData?.data   ?? []).slice(0, 4);

  const handleGenreClick = (key: HackathonGenre, nav: string) => {
    applyGenreOnly(key);
    router.push(nav);
  };

  return (
    <div style={{ position:"relative", zIndex:1 }}>
      <LaserGrid/>

      {/* ── HERO ── */}
      <section
        aria-label="Hero"
        style={{ minHeight:"calc(100vh - 60px)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"60px 24px 80px", textAlign:"center" }}>

        {/* Eyebrow */}
        <div className="au" style={{ display:"flex", alignItems:"center", gap:8, marginBottom:24, padding:"6px 16px", background:"rgba(0,212,255,0.08)", border:"1px solid rgba(0,212,255,0.2)", borderRadius:20 }}>
          <span style={{ width:6, height:6, borderRadius:"50%", background:"#00E676", display:"inline-block" }}/>
          <span style={{ fontSize:12, color:"#00D4FF", fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase" }}>Live — Updated Every 6 Hours</span>
        </div>

        <h1 className="au d1" style={{ fontFamily:"var(--font-display)", fontSize:"clamp(40px,7vw,76px)", fontWeight:800, lineHeight:1.05, color:"#F0F4FF", margin:"0 0 20px", maxWidth:900, letterSpacing:"-0.03em" }}>
          Find Your Next <span style={{ color:"#00D4FF" }}>Hackathon.</span>
        </h1>

        <p className="au d2" style={{ fontSize:"clamp(15px,2vw,19px)", color:"#6B7A99", maxWidth:640, margin:"0 0 48px", lineHeight:1.6 }}>
          Every ideathon, hackathon, and case competition across Mumbai &amp; Pune — in one live feed. Verified data. Real countdowns.
        </p>

        {/* Search */}
        <div className="au d3" style={{ width:"100%", maxWidth:560, marginBottom:32 }}>
          <SearchBar/>
        </div>

        {/* CTAs */}
        <div className="au d4" style={{ display:"flex", gap:12, flexWrap:"wrap", justifyContent:"center" }}>
          <LaserButton href="/hackathons">Browse All Events <ArrowRight size={15}/></LaserButton>
          <LaserButton secondary href="/map">Map View <ChevronRight size={15}/></LaserButton>
        </div>

        {/* Stats */}
        <div className="au d5" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:"32px 40px", maxWidth:700, width:"100%", marginTop:72, padding:"32px 40px", background:"rgba(10,11,18,0.6)", border:"1px solid #1C1E2E", borderRadius:12, backdropFilter:"blur(12px)" }}>
          <StatBlock target={247} suffix="+" label="Events Listed"/>
          <StatBlock target={38}            label="Colleges"/>
          <StatBlock target={12} suffix="L+" prefix="₹" label="In Prizes"/>
          <div style={{ textAlign:"center" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
              <span style={{ width:6, height:6, borderRadius:"50%", background:"#00E676", display:"inline-block" }}/>
              <span style={{ fontFamily:"var(--font-display)", fontSize:38, fontWeight:800, color:"#00E676", lineHeight:1 }}>Live</span>
            </div>
            <div style={{ fontSize:11, color:"#6B7A99", marginTop:5, letterSpacing:"0.1em", textTransform:"uppercase", fontWeight:600 }}>Updates</div>
          </div>
        </div>
      </section>

      {/* ── GENRE STRIP ── */}
      <section aria-label="Browse by genre" style={{ padding:"0 24px 80px" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24 }}>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:22, fontWeight:700, color:"#F0F4FF", margin:0 }}>Browse by Category</h2>
            <LaserButton small secondary href="/hackathons">View All <ChevronRight size={13}/></LaserButton>
          </div>
          <div className="hscroll">
            <div style={{ display:"flex", gap:12, paddingBottom:8, width:"max-content" }}>
              {GENRE_STRIP.map(({ key, nav }) => {
                const color = GENRE_COLORS[key];
                return (
                  <GlowCard key={key} color={color} onClick={() => handleGenreClick(key, nav)} style={{ cursor:"pointer", width:152, flexShrink:0 }}>
                    <div style={{ padding:"18px 16px 16px" }}>
                      <div style={{ width:36, height:36, background:`${color}18`, border:`1px solid ${color}44`, borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center", color, marginBottom:12, fontSize:18 }}>
                        {/* genre icons rendered by GenreBadge internally */}
                      </div>
                      <div style={{ fontFamily:"var(--font-display)", fontSize:14, fontWeight:700, color:"#F0F4FF", marginBottom:4 }}>{GENRE_LABELS[key]}</div>
                    </div>
                  </GlowCard>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURED ── */}
      {featured.length > 0 && <FeaturedCarousel hacks={featured}/>}

      {/* ── THIS WEEK ── */}
      <section aria-label="This week's events" style={{ padding:"0 24px 80px" }}>
        <div style={{ maxWidth:1200, margin:"0 auto", display:"grid", gridTemplateColumns:"1fr 1fr", gap:40 }}>
          {[
            { label:"This Week in Mumbai", hacks: mumbaiHacks },
            { label:"This Week in Pune",   hacks: puneHacks   },
          ].map(({ label, hacks }) => (
            <div key={label}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
                <h2 style={{ fontFamily:"var(--font-display)", fontSize:20, fontWeight:700, color:"#F0F4FF", margin:0 }}>{label}</h2>
                <LaserButton small secondary href="/hackathons">View All</LaserButton>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {hacks.map(h => {
                  const color = GENRE_COLORS[h.genre] ?? "#00D4FF";
                  return (
                    <Link key={h.id} href={`/hackathons/${h.slug}`} style={{ textDecoration:"none" }}>
                      <GlowCard color={color} style={{ cursor:"pointer" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:14, padding:"13px 16px" }}>
                          <div style={{ width:10, height:10, borderRadius:"50%", background:color, flexShrink:0 }}/>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontFamily:"var(--font-display)", fontSize:14, fontWeight:700, color:"#F0F4FF", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{h.title}</div>
                            <div style={{ fontSize:12, color:"#6B7A99" }}>{formatShortDate(h.eventStartDate)} · {CITY_LABELS[h.city]}</div>
                          </div>
                          <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:4, flexShrink:0 }}>
                            <StatusBadge status={h.status}/>
                            <PrizeBadge prize={h.prizePot}/>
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
      <section aria-label="How HackRadar works" style={{ padding:"0 24px 100px" }}>
        <div style={{ maxWidth:900, margin:"0 auto" }}>
          <h2 style={{ fontFamily:"var(--font-display)", fontSize:22, fontWeight:700, color:"#F0F4FF", textAlign:"center", marginBottom:48 }}>How It Works</h2>
          <div style={{ display:"grid", gridTemplateColumns:"1fr auto 1fr auto 1fr", gap:0, alignItems:"center" }}>
            {[
              { n:"01", title:"Discover",          desc:"Browse 247+ verified events from 38 colleges, updated every 6 hours from Unstop, Devfolio, HackerEarth, and Instagram." },
              { n:"02", title:"Filter & Match",    desc:"Narrow by genre, city, prize pool, team size, fee, and registration deadline. Save your search." },
              { n:"03", title:"Register in 1 Click", desc:"Direct link to the official registration page. No middlemen, no account required." },
            ].map((step, i) => (
              <>
                <GlowCard key={step.n}>
                  <div style={{ padding:"28px 24px", textAlign:"center" }}>
                    <div style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"#00D4FF", letterSpacing:"0.2em", marginBottom:12 }}>{step.n}</div>
                    <div style={{ fontFamily:"var(--font-display)", fontSize:18, fontWeight:700, color:"#F0F4FF", marginBottom:10 }}>{step.title}</div>
                    <div style={{ fontSize:13, color:"#6B7A99", lineHeight:1.6 }}>{step.desc}</div>
                  </div>
                </GlowCard>
                {i < 2 && (
                  <div key={`arr${i}`} style={{ padding:"0 8px", display:"flex", justifyContent:"center" }}>
                    <svg width="32" height="12" viewBox="0 0 32 12" aria-hidden="true">
                      <line x1="0" y1="6" x2="26" y2="6" stroke="#1C1E2E" strokeWidth="1"/>
                      <polygon points="22,3 32,6 22,9" fill="#00D4FF" opacity="0.5"/>
                    </svg>
                  </div>
                )}
              </>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/pages/DiscoveryPageClient.tsx
// Filter sidebar + virtual-scroll hackathon grid
// ═══════════════════════════════════════════════════════════════

"use client";

import { useCallback }        from "react";
import { useRouter }          from "next/navigation";
import { X, LayoutGrid, List, Filter } from "lucide-react";
import { HackathonGrid }      from "@/components/hackathon/HackathonGrid";
import { FilterSidebar }      from "@/components/ui/FilterSidebar";
import { LaserButton }        from "@/components/ui/LaserButton";
import { useFilterStore, useActiveFilterCount, useViewMode, useFilterActions } from "@/lib/stores/filter.store";
import { GENRE_COLORS, GENRE_LABELS, CITY_LABELS } from "@/lib/utils";
import type { Hackathon, HackathonGenre } from "@/lib/hooks/use-hackathons";
import type { FilterState }   from "@/lib/stores/filter.store";

interface DiscoveryPageClientProps {
  initialFilters?: Partial<FilterState>;
  genreLabel?:     string;
  accentColor?:    string;
}

export function DiscoveryPageClient({
  initialFilters,
  genreLabel,
  accentColor = "#00D4FF",
}: DiscoveryPageClientProps) {
  const router       = useRouter();
  const filters      = useFilterStore();
  const activeCount  = useActiveFilterCount();
  const view         = useViewMode();
  const actions      = useFilterActions();

  const handleCardClick = useCallback((hack: Hackathon) => {
    router.push(`/hackathons/${hack.slug}`);
  }, [router]);

  // Active filter pills (genres + cities)
  const pills = [
    ...filters.genres.map(g => ({
      key:   `genre:${g}`,
      label: GENRE_LABELS[g] ?? g,
      color: GENRE_COLORS[g] ?? "#00D4FF",
      onRemove: () => actions.toggleGenre(g as HackathonGenre),
    })),
    ...filters.cities.map(c => ({
      key:      `city:${c}`,
      label:    CITY_LABELS[c] ?? c,
      color:    "#6B7A99",
      onRemove: () => actions.toggleCity(c as any),
    })),
    ...(filters.fee !== "all" ? [{
      key:      "fee",
      label:    filters.fee === "free" ? "Free Only" : "Paid Only",
      color:    "#6B7A99",
      onRemove: () => actions.setFee("all"),
    }] : []),
  ];

  return (
    <div style={{ display:"flex", height:"calc(100vh - 60px)", overflow:"hidden", position:"relative", zIndex:1 }}>

      {/* Filter sidebar */}
      <FilterSidebar/>

      {/* Main content */}
      <main style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }} aria-label="Hackathon listings">

        {/* Toolbar */}
        <div style={{ padding:"16px 28px 12px", borderBottom:"1px solid #1C1E2E", display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", flexShrink:0 }}>
          {/* Filter toggle */}
          <button
            onClick={() => filters.setSidebarOpen(!filters.sidebarOpen)}
            aria-label="Toggle filters"
            style={{ display:"flex", alignItems:"center", gap:6, padding:"6px 12px", background: activeCount > 0 ? "rgba(0,212,255,0.1)" : "transparent", border:`1px solid ${activeCount > 0 ? "rgba(0,212,255,0.4)" : "#1C1E2E"}`, borderRadius:6, color: activeCount > 0 ? "#00D4FF" : "#6B7A99", fontSize:13, fontWeight:600, cursor:"pointer" }}>
            <Filter size={13}/>Filters
            {activeCount > 0 && <span style={{ background:"#00D4FF", color:"#050508", borderRadius:10, padding:"1px 6px", fontSize:11, fontWeight:800 }}>{activeCount}</span>}
          </button>

          {/* Page title if genre-specific */}
          {genreLabel && (
            <h1 style={{ fontFamily:"var(--font-display)", fontSize:20, fontWeight:700, color:"#F0F4FF", margin:0, display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ width:4, height:20, background:accentColor, borderRadius:2, display:"inline-block" }}/>
              {genreLabel}s
            </h1>
          )}

          {/* Active filter pills */}
          {pills.map(pill => (
            <span key={pill.key}
              style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 8px 3px 10px", background:`${pill.color}15`, border:`1px solid ${pill.color}44`, borderRadius:4, fontSize:12, color:pill.color }}>
              {pill.label}
              <button onClick={pill.onRemove} aria-label={`Remove ${pill.label} filter`}
                style={{ background:"transparent", border:"none", color:pill.color, cursor:"pointer", padding:0, display:"flex" }}>
                <X size={11}/>
              </button>
            </span>
          ))}

          {activeCount > 0 && (
            <button onClick={actions.clearAll}
              style={{ fontSize:12, color:"#3D4466", background:"transparent", border:"none", cursor:"pointer", display:"flex", alignItems:"center", gap:4 }}>
              <X size={11}/> Clear all
            </button>
          )}

          {/* Right side: sort + view */}
          <div style={{ marginLeft:"auto", display:"flex", gap:8, alignItems:"center" }}>
            <select
              value={filters.sort}
              onChange={e => actions.setSort(e.target.value as any)}
              aria-label="Sort events"
              style={{ padding:"6px 10px", background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:6, color:"#6B7A99", fontSize:12, cursor:"pointer", outline:"none" }}>
              {[["closing","Closing Soon"],["date","Event Date"],["prize","Prize Pool"],["newest","Newest"]].map(([v,l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>

            <div style={{ display:"flex", gap:2 }}>
              {([["grid",<LayoutGrid size={14}/>],["list",<List size={14}/>]] as const).map(([v, icon]) => (
                <button key={v} onClick={() => actions.setView(v as any)} aria-label={`${v} view`}
                  style={{ padding:"6px 9px", background: view === v ? "rgba(0,212,255,0.1)" : "transparent", border:`1px solid ${view === v ? "rgba(0,212,255,0.4)" : "#1C1E2E"}`, borderRadius:5, color: view === v ? "#00D4FF" : "#3D4466", cursor:"pointer" }}>
                  {icon}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Grid */}
        <HackathonGrid onCardClick={handleCardClick} view={view}/>
      </main>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// app/api/colleges/route.ts  — College directory API
// ═══════════════════════════════════════════════════════════════

import { NextRequest, NextResponse as NRE } from "next/server";
import { Ratelimit }  from "@upstash/ratelimit";
import { Redis }      from "@upstash/redis";
import { prisma }     from "@/lib/prisma";
import { z }          from "zod";

const redis   = Redis.fromEnv();
const limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(60,"1 m") });
const CACHE_KEY = "colleges:list";
const CACHE_TTL  = 3600; // 1 hour — colleges don't change often

const QuerySchema = z.object({
  city:   z.enum(["MUMBAI","MUMBAI","NAVI_MUMBAI","PUNE","OTHER"]).optional(),
  search: z.string().max(80).trim().optional(),
  withUpcoming: z.coerce.boolean().default(false),
});

export async function GET(req: NextRequest): Promise<NRE> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "anon";
  const { success } = await limiter.limit(ip);
  if (!success) return NRE.json({ error:"Rate limit exceeded" }, { status:429 });

  const params = req.nextUrl.searchParams;
  const parsed  = QuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return NRE.json({ error:"Invalid params" }, { status:400 });

  const { city, search, withUpcoming } = parsed.data;
  const cacheKey = `${CACHE_KEY}:${city ?? "all"}:${search ?? ""}:${withUpcoming}`;

  const cached = await redis.get<string>(cacheKey);
  if (cached) return NRE.json(JSON.parse(cached), { headers:{ "X-Cache":"HIT" } });

  const colleges = await prisma.college.findMany({
    where: {
      ...(city   ? { city }                                       : {}),
      ...(search ? { OR: [
        { name:      { contains: search, mode:"insensitive" } },
        { shortName: { contains: search, mode:"insensitive" } },
      ]} : {}),
    },
    include: {
      _count: { select:{ hackathons:true } },
      ...(withUpcoming ? {
        hackathons: {
          where:   { status: { notIn:["CLOSED","CANCELLED"] } },
          select:  { id:true, slug:true, title:true, genre:true, status:true, eventStartDate:true },
          orderBy: { registrationClose:"asc" },
          take:    3,
        },
      } : {}),
    },
    orderBy: [{ city:"asc" }, { name:"asc" }],
  });

  const response = { data: colleges };
  await redis.set(cacheKey, JSON.stringify(response), { ex: CACHE_TTL });

  return NRE.json(response, {
    headers: { "X-Cache":"MISS", "Cache-Control":`public, s-maxage=${CACHE_TTL}` },
  });
}
