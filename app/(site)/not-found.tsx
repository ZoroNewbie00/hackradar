import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, textAlign:"center", position:"relative", zIndex:1 }}>
      <div style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--laser)", letterSpacing:"0.2em", textTransform:"uppercase", marginBottom:16 }}>404</div>
      <h1 style={{ fontFamily:"var(--font-display)", fontSize:40, fontWeight:800, color:"var(--t1)", margin:"0 0 12px" }}>
        Page Not Found
      </h1>
      <p style={{ fontSize:16, color:"var(--t2)", marginBottom:32 }}>
        This hackathon may have ended, or the URL changed.
      </p>
      <Link href="/hackathons" style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"11px 22px", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.4)", borderRadius:6, color:"var(--laser)", textDecoration:"none", fontWeight:700, fontFamily:"var(--font-display)", fontSize:14 }}>
        Browse All Events →
      </Link>
    </div>
  );
}
