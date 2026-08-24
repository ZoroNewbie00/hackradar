// ═══════════════════════════════════════════════════════════════
// components/layout/Navbar.tsx
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState, useEffect, useRef } from "react";
import Link                              from "next/link";
import { usePathname }                   from "next/navigation";
import { useAuth, UserButton }           from "@clerk/nextjs";
import { Menu, X, ChevronDown }          from "lucide-react";
import { SearchBar }                     from "@/components/ui/SearchBar";
import { useMediaQuery }                 from "@/lib/hooks/utils";
import { cn }                            from "@/lib/utils";

const NAV_LINKS = [
  { label: "Hackathons",   href: "/hackathons",   genre: "HACKATHON"  },
  { label: "Ideathons",    href: "/ideathons",    genre: "IDEATHON"   },
  { label: "Case Studies", href: "/case-studies", genre: "CASE_STUDY" },
  { label: "Datathons",    href: "/datathons",    genre: "DATATHON"   },
] as const;

const MORE_LINKS = [
  { label: "Design Sprints",  href: "/design"   },
  { label: "Build Sprints",   href: "/build"    },
  { label: "Coding Contests", href: "/coding"   },
  { label: "Open Innovation", href: "/open"     },
  { label: "📅 Calendar",     href: "/calendar" },
  { label: "🗺 Map View",     href: "/map"      },
  { label: "🏫 Colleges",     href: "/colleges" },
] as const;

export function Navbar() {
  const pathname     = usePathname();
  const { isSignedIn } = useAuth();
  const isMobile     = useMediaQuery("(max-width: 768px)");

  const [scrolled,     setScrolled]     = useState(false);
  const [mobileOpen,   setMobileOpen]   = useState(false);
  const [moreOpen,     setMoreOpen]     = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // Scroll detection for glass effect
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", fn, { passive: true });
    fn();
    return () => window.removeEventListener("scroll", fn);
  }, []);

  // Close "More" dropdown on outside click
  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  // Close mobile nav on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <>
      <header
        style={{
          position:            "sticky",
          top:                 0,
          zIndex:              100,
          height:              60,
          borderBottom:        scrolled ? "1px solid rgba(28,30,46,0.8)" : "1px solid transparent",
          background:          scrolled ? "rgba(5,5,8,0.88)" : "transparent",
          backdropFilter:      scrolled ? "blur(16px)" : "none",
          WebkitBackdropFilter:scrolled ? "blur(16px)" : "none",
          transition:          "all 0.25s ease",
          display:             "flex",
          alignItems:          "center",
          padding:             "0 24px",
          gap:                 24,
        }}
        aria-label="Main navigation"
      >
        {/* Logo */}
        <Link href="/" aria-label="HackRadar home"
          style={{ display:"flex", alignItems:"center", gap:10, textDecoration:"none", flexShrink:0 }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <circle cx="14" cy="14" r="12" stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.4"/>
            <circle cx="14" cy="14" r="7"  stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.6"/>
            <circle cx="14" cy="14" r="2.5" fill="#00D4FF"/>
            <line   x1="14" y1="14" x2="22" y2="6" stroke="#00D4FF" strokeWidth="1.2" strokeOpacity="0.8"/>
            <circle cx="22" cy="6"  r="1.5" fill="#00D4FF"/>
          </svg>
          <span style={{
            fontFamily:    "var(--font-display), sans-serif",
            fontSize:      20,
            fontWeight:    800,
            color:         "#F0F4FF",
            letterSpacing: "-0.02em",
          }}>
            Hack<span style={{ color:"#00D4FF" }}>Radar</span>
          </span>
        </Link>

        {/* Desktop nav */}
        {!isMobile && (
          <nav style={{ display:"flex", alignItems:"center", gap:2, flex:1 }} aria-label="Site links">
            {NAV_LINKS.map(link => (
              <Link key={link.href} href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                style={{
                  padding:       "6px 12px",
                  borderRadius:  6,
                  fontSize:      14,
                  fontWeight:    600,
                  color:         isActive(link.href) ? "#00D4FF" : "#6B7A99",
                  textDecoration:"none",
                  borderBottom:  isActive(link.href) ? "1px solid #00D4FF" : "1px solid transparent",
                  transition:    "color 0.15s",
                  letterSpacing: "0.01em",
                  whiteSpace:    "nowrap",
                }}>
                {link.label}
              </Link>
            ))}

            {/* "More" dropdown */}
            <div ref={moreRef} style={{ position:"relative" }}>
              <button
                onClick={() => setMoreOpen(o => !o)}
                aria-expanded={moreOpen}
                aria-haspopup="true"
                aria-label="More event types"
                style={{
                  display:       "flex",
                  alignItems:    "center",
                  gap:           4,
                  padding:       "6px 12px",
                  borderRadius:  6,
                  background:    "transparent",
                  border:        "none",
                  color:         "#6B7A99",
                  fontSize:      14,
                  fontWeight:    600,
                  cursor:        "pointer",
                  letterSpacing: "0.01em",
                }}>
                More <ChevronDown size={13} style={{ transition:"transform 0.2s", transform: moreOpen ? "rotate(180deg)" : "none" }}/>
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  style={{
                    position:     "absolute",
                    top:          "calc(100% + 8px)",
                    left:         0,
                    minWidth:     180,
                    background:   "#0F1018",
                    border:       "1px solid #1C1E2E",
                    borderRadius: 8,
                    overflow:     "hidden",
                    boxShadow:    "0 8px 32px rgba(0,0,0,0.6)",
                  }}>
                  {MORE_LINKS.map(link => (
                    <Link key={link.href} href={link.href} role="menuitem"
                      style={{
                        display:         "block",
                        padding:         "10px 16px",
                        fontSize:        13,
                        color:           isActive(link.href) ? "#00D4FF" : "#6B7A99",
                        textDecoration:  "none",
                        borderBottom:    "1px solid #1C1E2E11",
                        transition:      "background 0.1s, color 0.1s",
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#0A0B12"; (e.currentTarget as HTMLElement).style.color = "#F0F4FF"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = isActive(link.href) ? "#00D4FF" : "#6B7A99"; }}>
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>
        )}

        {/* Spacer */}
        <div style={{ flex: isMobile ? 1 : "0 0 auto" }}/>

        {/* Right side: search + auth */}
        <div style={{ display:"flex", alignItems:"center", gap:12, flexShrink:0 }}>
          {!isMobile && <SearchBar compact/>}

          {isSignedIn ? (
            <UserButton afterSignOutUrl="/" appearance={{ elements: { avatarBox: { width:30, height:30 } } }}/>
          ) : (
            !isMobile && (
              <Link href="/sign-in"
                style={{ padding:"7px 16px", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.35)", borderRadius:6, color:"#00D4FF", textDecoration:"none", fontSize:13, fontWeight:700, fontFamily:"var(--font-display)" }}>
                Sign in
              </Link>
            )
          )}

          {/* Mobile hamburger */}
          {isMobile && (
            <button
              onClick={() => setMobileOpen(o => !o)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              style={{ background:"transparent", border:"none", color:"#6B7A99", cursor:"pointer", padding:4 }}>
              {mobileOpen ? <X size={22}/> : <Menu size={22}/>}
            </button>
          )}
        </div>
      </header>

      {/* Mobile nav drawer */}
      {isMobile && mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          style={{
            position:   "fixed",
            top:        60,
            left:       0,
            right:      0,
            bottom:     0,
            background: "rgba(5,5,8,0.97)",
            backdropFilter:"blur(20px)",
            zIndex:     99,
            overflowY:  "auto",
            padding:    "20px 24px 40px",
          }}>
          <SearchBar style={{ marginBottom:20 }}/>

          {[...NAV_LINKS, ...MORE_LINKS].map(link => (
            <Link key={link.href} href={link.href}
              style={{
                display:        "block",
                padding:        "14px 0",
                borderBottom:   "1px solid #1C1E2E33",
                fontSize:       16,
                fontWeight:     600,
                color:          isActive(link.href) ? "#00D4FF" : "#F0F4FF",
                textDecoration: "none",
                fontFamily:     "var(--font-display)",
              }}>
              {link.label}
            </Link>
          ))}

          {!isSignedIn && (
            <Link href="/sign-in"
              style={{ display:"block", marginTop:24, padding:"12px 0", textAlign:"center", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.35)", borderRadius:6, color:"#00D4FF", textDecoration:"none", fontSize:14, fontWeight:700 }}>
              Sign in
            </Link>
          )}
        </nav>
      )}
    </>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/layout/Footer.tsx
// ═══════════════════════════════════════════════════════════════

import Link from "next/link";

const FOOTER_LINKS = {
  Browse: [
    { label:"All Hackathons",   href:"/hackathons"   },
    { label:"Ideathons",        href:"/ideathons"    },
    { label:"Case Studies",     href:"/case-studies" },
    { label:"Datathons",        href:"/datathons"    },
    { label:"Design Sprints",   href:"/design"       },
    { label:"Coding Contests",  href:"/coding"       },
  ],
  Discover: [
    { label:"Map View",         href:"/map"          },
    { label:"Calendar",         href:"/calendar"     },
    { label:"College Directory",href:"/colleges"     },
    { label:"Submit an Event",  href:"/submit"       },
  ],
  Company: [
    { label:"About",            href:"/about"        },
    { label:"Privacy Policy",   href:"/privacy"      },
    { label:"Terms of Service", href:"/terms"        },
    { label:"Contact",          href:"mailto:hello@hackradar.in" },
  ],
};

export function Footer() {
  return (
    <footer
      style={{
        borderTop:  "1px solid #1C1E2E",
        background: "#050508",
        padding:    "48px 24px 32px",
        marginTop:  "auto",
        position:   "relative",
        zIndex:     1,
      }}
      aria-label="Site footer"
    >
      <div style={{ maxWidth:1200, margin:"0 auto" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1.5fr repeat(3,1fr)", gap:40, marginBottom:48 }}>
          {/* Brand column */}
          <div>
            <Link href="/" style={{ display:"flex", alignItems:"center", gap:10, textDecoration:"none", marginBottom:16 }}>
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <circle cx="14" cy="14" r="12" stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.5"/>
                <circle cx="14" cy="14" r="7"  stroke="#00D4FF" strokeWidth="1" strokeOpacity="0.7"/>
                <circle cx="14" cy="14" r="2.5" fill="#00D4FF"/>
                <line   x1="14" y1="14" x2="22" y2="6" stroke="#00D4FF" strokeWidth="1.2" strokeOpacity="0.8"/>
              </svg>
              <span style={{ fontFamily:"var(--font-display)", fontSize:18, fontWeight:800, color:"#F0F4FF", letterSpacing:"-0.02em" }}>
                Hack<span style={{ color:"#00D4FF" }}>Radar</span>
              </span>
            </Link>
            <p style={{ fontSize:13, color:"#6B7A99", lineHeight:1.7, maxWidth:240, marginBottom:20 }}>
              Every hackathon, ideathon, and case competition across Mumbai &amp; Pune — in one live feed.
            </p>
            <div style={{ display:"flex", gap:8 }}>
              {[
                { href:"https://twitter.com/hackradar_in",       label:"Twitter",   icon:"𝕏" },
                { href:"https://instagram.com/hackradar.in",     label:"Instagram", icon:"📸" },
                { href:"https://linkedin.com/company/hackradar", label:"LinkedIn",  icon:"in" },
              ].map(s => (
                <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer"
                  aria-label={s.label}
                  style={{ width:32, height:32, display:"flex", alignItems:"center", justifyContent:"center", background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:6, color:"#6B7A99", textDecoration:"none", fontSize:12, fontWeight:700, transition:"border-color 0.15s, color 0.15s" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor="#00D4FF44"; (e.currentTarget as HTMLElement).style.color="#00D4FF"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor="#1C1E2E"; (e.currentTarget as HTMLElement).style.color="#6B7A99"; }}>
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([section, links]) => (
            <div key={section}>
              <div style={{ fontSize:11, color:"#3D4466", letterSpacing:"0.12em", textTransform:"uppercase", fontWeight:700, marginBottom:16 }}>
                {section}
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {links.map(link => (
                  <Link key={link.href} href={link.href}
                    style={{ fontSize:13, color:"#6B7A99", textDecoration:"none", transition:"color 0.15s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#F0F4FF"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "#6B7A99"}>
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", paddingTop:24, borderTop:"1px solid #1C1E2E33", flexWrap:"wrap", gap:12 }}>
          <p style={{ fontSize:12, color:"#3D4466" }}>
            © {new Date().getFullYear()} HackRadar. Built with obsessive attention to detail in Mumbai.
          </p>
          <div style={{ display:"flex", gap:16 }}>
            <span style={{ fontSize:12, color:"#3D4466", display:"flex", alignItems:"center", gap:4 }}>
              <span style={{ width:6, height:6, borderRadius:"50%", background:"#00E676", display:"inline-block" }}/>
              Live — scraped every 6 hours
            </span>
            <span style={{ fontSize:12, color:"#3D4466", fontFamily:"var(--font-mono)" }}>
              v0.1.0
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/ui/SearchBar.tsx
// Instant search with Meilisearch, debounced input, dropdown results
// ═══════════════════════════════════════════════════════════════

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
