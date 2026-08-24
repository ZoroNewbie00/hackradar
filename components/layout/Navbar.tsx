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
