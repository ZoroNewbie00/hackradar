import type { Metadata }  from "next";
import { prisma }         from "@/lib/prisma";
import { CITY_LABELS }    from "@/lib/utils";
import Link               from "next/link";
import { collegeSlug }    from "@/lib/utils";

export const metadata: Metadata = {
  title:       "College Directory · HackRadar",
  description: "38 Mumbai & Pune engineering and management colleges tracked on HackRadar. View each college's upcoming hackathons.",
  alternates:  { canonical: "https://hackradar.in/colleges" },
};
export const revalidate = 3600;

export default async function CollegesPage() {
  const colleges = await prisma.college.findMany({
    orderBy: [{ city: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { hackathons: true } },
      hackathons: {
        where:   { status: { notIn: ["CLOSED","CANCELLED"] } },
        select:  { id:true, title:true, status:true, genre:true },
        orderBy: { registrationClose: "asc" },
        take:    3,
      },
    },
  });

  const cityGroups = (["MUMBAI","MUMBAI","NAVI_MUMBAI","PUNE"] as const).map(city => ({
    city,
    label:    CITY_LABELS[city] ?? city,
    colleges: colleges.filter(c => c.city === city),
  }));

  const GENRE_COLORS: Record<string,string> = {
    HACKATHON:"#00D4FF", IDEATHON:"#7B2FBE", CASE_STUDY:"#F59E0B",
    DATATHON:"#00E676",  DESIGN_SPRINT:"#FF6B9D", BUILD_SPRINT:"#FF6B35",
    CODING_CONTEST:"#4299E1", OPEN_INNOVATION:"#38B2AC",
  };

  const STATUS_C: Record<string,string> = {
    REGISTRATION_OPEN:"#00E676", REGISTRATION_CLOSING_SOON:"#FF6B35",
    UPCOMING:"#6B7A99", ONGOING:"#00D4FF",
  };

  return (
    <div style={{ maxWidth:1200, margin:"0 auto", padding:"40px 24px 80px", position:"relative", zIndex:1 }}>
      <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:32, fontWeight:800, color:"#F0F4FF", margin:"0 0 8px" }}>
        College Directory
      </h1>
      <p style={{ color:"#6B7A99", fontSize:16, marginBottom:48 }}>
        {colleges.length} colleges across Mumbai &amp; Pune tracked on HackRadar.
      </p>

      {cityGroups.map(({ city, label, colleges: group }) => {
        if (!group.length) return null;
        return (
          <section key={city} style={{ marginBottom:52 }}>
            <h2 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:18, fontWeight:700, color:"#F0F4FF", margin:"0 0 20px", display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ width:24, height:2, background:"#00D4FF", display:"inline-block" }}/>
              {label}
              <span style={{ fontSize:13, color:"#3D4466", fontWeight:400 }}>({group.length})</span>
            </h2>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:16 }}>
              {group.map(col => (
                <Link key={col.id} href={`/colleges/${collegeSlug(col.shortName)}`}
                  style={{ display:"block", background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:8, padding:20, textDecoration:"none", transition:"border-color 0.2s,box-shadow 0.2s" }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor="rgba(0,212,255,0.4)"; el.style.boxShadow="0 0 20px rgba(0,212,255,0.08)"; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor="#1C1E2E"; el.style.boxShadow="none"; }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                    <div>
                      <div style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:15, fontWeight:700, color:"#F0F4FF" }}>{col.name}</div>
                      <div style={{ fontSize:11, color:"#3D4466", fontFamily:"var(--font-mono,'JetBrains Mono',monospace)", marginTop:2 }}>{col.shortName}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontSize:22, fontWeight:800, color:"#00D4FF", fontFamily:"var(--font-display,'Space Grotesk',sans-serif)" }}>{col._count.hackathons}</div>
                      <div style={{ fontSize:10, color:"#3D4466" }}>events</div>
                    </div>
                  </div>
                  {col.hackathons.length > 0 && (
                    <div style={{ borderTop:"1px solid #1C1E2E", paddingTop:10, display:"flex", flexDirection:"column", gap:5 }}>
                      {col.hackathons.map(h => (
                        <div key={h.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:6, minWidth:0 }}>
                            <div style={{ width:6, height:6, borderRadius:"50%", background:GENRE_COLORS[h.genre] ?? "#00D4FF", flexShrink:0 }}/>
                            <span style={{ fontSize:12, color:"#6B7A99", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{h.title}</span>
                          </div>
                          <span style={{ fontSize:10, color:STATUS_C[h.status] ?? "#6B7A99", flexShrink:0, marginLeft:8, fontWeight:600 }}>
                            {h.status === "REGISTRATION_OPEN" ? "Open" : h.status === "REGISTRATION_CLOSING_SOON" ? "Closing" : "Soon"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
