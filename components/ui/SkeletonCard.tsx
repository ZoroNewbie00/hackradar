"use client";

interface SkeletonCardProps {
  delay?: number;
}

export function SkeletonCard({ delay = 0 }: SkeletonCardProps) {
  return (
    <div
      style={{
        background:   "#0A0B12",
        border:       "1px solid #1C1E2E",
        borderRadius: 8,
        overflow:     "hidden",
        animationDelay: `${delay}ms`,
      }}
    >
      <style>{`
        @keyframes shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .skel {
          background: linear-gradient(90deg, #0F1018 25%, #151620 50%, #0F1018 75%);
          background-size: 200% 100%;
          animation: shimmer 1.6s ease-in-out infinite;
          border-radius: 4px;
        }
      `}</style>

      {/* Cover */}
      <div className="skel" style={{ height: 90 }}/>

      <div style={{ padding: "12px 16px 16px" }}>
        {/* Badge row */}
        <div style={{ display:"flex", gap:6, marginBottom:12 }}>
          <div className="skel" style={{ height:20, width:80, borderRadius:4 }}/>
          <div className="skel" style={{ height:20, width:60, borderRadius:4 }}/>
          <div className="skel" style={{ height:20, width:90, borderRadius:4 }}/>
        </div>

        {/* Title */}
        <div className="skel" style={{ height:20, width:"85%", marginBottom:6 }}/>
        {/* Organizer */}
        <div className="skel" style={{ height:14, width:"55%", marginBottom:18 }}/>

        {/* Meta rows */}
        {[95, 80, 70, 90].map((w, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
            <div className="skel" style={{ width:12, height:12, borderRadius:"50%", flexShrink:0 }}/>
            <div className="skel" style={{ height:12, width:`${w}%` }}/>
          </div>
        ))}

        {/* Prize */}
        <div style={{ display:"flex", justifyContent:"space-between", margin:"12px 0" }}>
          <div className="skel" style={{ height:18, width:80 }}/>
          <div className="skel" style={{ height:18, width:60 }}/>
        </div>

        {/* CTA button */}
        <div className="skel" style={{ height:38, width:"100%", borderRadius:6, marginTop:8 }}/>
      </div>
    </div>
  );
}
