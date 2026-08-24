import Link from "next/link";

export default function HackathonNotFound() {
  return (
    <div style={{
      minHeight:      "calc(100vh - 120px)",
      display:        "flex",
      flexDirection:  "column",
      alignItems:     "center",
      justifyContent: "center",
      padding:        24,
      textAlign:      "center",
      position:       "relative",
      zIndex:         1,
    }}>
      <div style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"#00D4FF", letterSpacing:"0.2em", textTransform:"uppercase", marginBottom:16 }}>
        404
      </div>
      <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:40, fontWeight:800, color:"#F0F4FF", margin:"0 0 12px" }}>
        Hackathon Not Found
      </h1>
      <p style={{ fontSize:16, color:"#6B7A99", maxWidth:420, marginBottom:32, lineHeight:1.6 }}>
        This event may have ended, been removed, or the URL has changed. Check the latest events below.
      </p>
      <div style={{ display:"flex", gap:12 }}>
        <Link href="/hackathons"
          style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"11px 22px", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.4)", borderRadius:6, color:"#00D4FF", textDecoration:"none", fontWeight:700, fontFamily:"var(--font-display)", fontSize:14 }}>
          Browse All Events →
        </Link>
        <Link href="/calendar"
          style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"11px 22px", background:"transparent", border:"1px solid #1C1E2E", borderRadius:6, color:"#6B7A99", textDecoration:"none", fontWeight:600, fontSize:14 }}>
          View Calendar
        </Link>
      </div>
    </div>
  );
}
