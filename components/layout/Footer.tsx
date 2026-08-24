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
