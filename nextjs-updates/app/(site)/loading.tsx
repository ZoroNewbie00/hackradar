// app/(site)/loading.tsx — Global route-transition loader
// ═══════════════════════════════════════════════════════════════
// Shown automatically by Next.js while a route segment's server component is
// resolving. Replaced the skeleton-card grid with the Three.js radar burst so
// navigating between pages feels like part of the brand rather than a generic
// loading state. NOTE: because Suspense controls exactly how long this stays
// mounted, this can appear for anywhere from ~0ms (cached data) to a few
// hundred ms (cold fetch) — if you'd rather keep a content-shaped skeleton for
// slower routes, the previous version is preserved below in a comment.

import { PageTransitionLoader } from "@/components/three/PageTransitionLoader";

export default function Loading() {
  return <PageTransitionLoader />;
}

/* Previous skeleton-grid version, kept for reference:

export default function Loading() {
  return (
    <div style={{ maxWidth:1200, margin:"80px auto", padding:"0 24px", display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:20 }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} style={{ background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:8, overflow:"hidden", opacity: 1 - i * 0.1 }}>
          <div style={{ height:90, background:"linear-gradient(90deg,#0F1018 25%,#151620 50%,#0F1018 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s ease-in-out infinite" }}/>
          <div style={{ padding:16 }}>
            <div style={{ height:10, background:"#1C1E2E", borderRadius:4, marginBottom:12, width:"60%" }}/>
            <div style={{ height:18, background:"#1C1E2E", borderRadius:4, marginBottom:8, width:"90%" }}/>
            <div style={{ height:14, background:"#1C1E2E", borderRadius:4, marginBottom:20, width:"50%" }}/>
            {[100, 80, 70, 90].map((w, j) => (
              <div key={j} style={{ height:10, background:"#1C1E2E", borderRadius:3, marginBottom:8, width:`${w}%` }}/>
            ))}
            <div style={{ height:36, background:"#1C1E2E", borderRadius:6, marginTop:16 }}/>
          </div>
        </div>
      ))}
      <style>{`@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
    </div>
  );
}
*/
