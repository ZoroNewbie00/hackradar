"use client";

import { ExternalLink, Instagram, Globe, MapPin, Calendar, Trophy } from "lucide-react";
import { useHackathons } from "@/lib/hooks/use-hackathons";
import type { Hackathon } from "@/lib/hooks/use-hackathons";

const C = {
  void:"#050508", srf:"#0A0B12", srf2:"#0F1018", bdr:"#1C1E2E",
  laser:"#00D4FF", t1:"#F0F4FF", t2:"#6B7A99", t3:"#3D4466",
  ok:"#00E676", warn:"#FF6B35",
};

const GENRE_C: Record<string, string> = {
  HACKATHON:"#00D4FF", IDEATHON:"#7B2FBE", CASE_STUDY:"#F59E0B",
  DATATHON:"#00E676",  DESIGN_SPRINT:"#FF6B9D", BUILD_SPRINT:"#FF6B35",
  CODING_CONTEST:"#4299E1", OPEN_INNOVATION:"#38B2AC",
};

interface CollegeData {
  id:              string;
  name:            string;
  shortName:       string;
  city:            string;
  instagramHandle?: string | null;
  website?:        string | null;
  logoUrl?:        string | null;
  coverColor?:     string | null;
  latitude?:       number | null;
  longitude?:      number | null;
  hackathons: Array<{
    id:               string;
    slug:             string;
    title:            string;
    genre:            string;
    status:           string;
    eventStartDate:   string;
    registrationClose:string;
    registrationFee:  number;
    prizePot?:        string | null;
    registrationUrl:  string;
    isVerified:       boolean;
  }>;
  _count: { hackathons: number };
}

const CITY_LABELS: Record<string, string> = {
  MUMBAI:"Mumbai", NAVI_MUMBAI:"Navi Mumbai", PUNE:"Pune",
  DELHI:"Delhi NCR", NATIONAL:"National", OTHER:"Other",
};

export default function CollegeProfileClient({ college }: { college: CollegeData }) {
  const accentColor = college.coverColor ?? C.laser;
  const upcoming    = college.hackathons.filter(h => !["CLOSED","CANCELLED"].includes(h.status));
  const past        = college.hackathons.filter(h => h.status === "CLOSED");

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });

  const EventRow = ({ h }: { h: CollegeData["hackathons"][number] }) => (
    <a href={`/hackathons/${h.slug}`}
      style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 20px", background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, textDecoration:"none", marginBottom:10, transition:"border-color 0.2s" }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor=`${GENRE_C[h.genre] ?? C.laser}55`}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor=C.bdr}>
      <div style={{ width:10, height:10, borderRadius:"50%", background:GENRE_C[h.genre] ?? C.laser, flexShrink:0 }}/>
      <div style={{ flex:1 }}>
        <div style={{ fontSize:15, fontWeight:600, color:C.t1, fontFamily:"var(--font-display)" }}>{h.title}</div>
        <div style={{ fontSize:12, color:C.t3 }}>
          {fmtDate(h.eventStartDate)} · {h.registrationFee === 0 ? "Free" : `₹${h.registrationFee}`}
          {h.prizePot && ` · ${h.prizePot}`}
        </div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:4 }}>
        <span style={{ fontSize:11, color: h.status === "REGISTRATION_OPEN" ? C.ok : h.status === "REGISTRATION_CLOSING_SOON" ? C.warn : C.t3, fontWeight:600 }}>
          {h.status.replace(/_/g," ")}
        </span>
      </div>
    </a>
  );

  return (
    <div style={{ position:"relative", zIndex:1, maxWidth:960, margin:"0 auto", padding:"32px 24px 80px" }}>
      {/* Header card */}
      <div style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:10, overflow:"hidden", marginBottom:32 }}>
        {/* Cover strip */}
        <div style={{ height:6, background:`linear-gradient(90deg, ${accentColor}, ${accentColor}44)` }}/>

        <div style={{ padding:"28px 32px", display:"flex", alignItems:"center", gap:24 }}>
          {/* Logo / initials */}
          <div style={{ width:72, height:72, borderRadius:10, background:`${accentColor}18`, border:`2px solid ${accentColor}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, fontWeight:800, color:accentColor, fontFamily:"var(--font-display)", flexShrink:0 }}>
            {college.shortName.slice(0,3)}
          </div>

          <div style={{ flex:1 }}>
            <h1 style={{ fontFamily:"var(--font-display)", fontSize:26, fontWeight:800, color:C.t1, margin:"0 0 4px" }}>
              {college.name}
            </h1>
            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
              <span style={{ display:"flex", alignItems:"center", gap:4, fontSize:13, color:C.t2 }}>
                <MapPin size={13}/> {CITY_LABELS[college.city] ?? college.city}
              </span>
              {college.instagramHandle && (
                <a href={`https://instagram.com/${college.instagramHandle.replace("@","")}`}
                  target="_blank" rel="noopener noreferrer"
                  style={{ display:"flex", alignItems:"center", gap:4, fontSize:13, color:"#FF6B9D", textDecoration:"none" }}>
                  <Instagram size={13}/> {college.instagramHandle}
                </a>
              )}
              {college.website && (
                <a href={college.website} target="_blank" rel="noopener noreferrer"
                  style={{ display:"flex", alignItems:"center", gap:4, fontSize:13, color:C.laser, textDecoration:"none" }}>
                  <Globe size={13}/> Website <ExternalLink size={10}/>
                </a>
              )}
            </div>
          </div>

          {/* Stats */}
          <div style={{ display:"flex", gap:24, flexShrink:0 }}>
            {[
              { val:college._count.hackathons, label:"Total Events" },
              { val:upcoming.length,           label:"Upcoming"     },
            ].map(({ val, label }) => (
              <div key={label} style={{ textAlign:"center" }}>
                <div style={{ fontSize:28, fontWeight:800, color:accentColor, fontFamily:"var(--font-display)" }}>{val}</div>
                <div style={{ fontSize:11, color:C.t3, letterSpacing:"0.06em", textTransform:"uppercase" }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming events */}
      {upcoming.length > 0 && (
        <section style={{ marginBottom:40 }}>
          <h2 style={{ fontFamily:"var(--font-display)", fontSize:18, fontWeight:700, color:C.t1, margin:"0 0 16px", display:"flex", alignItems:"center", gap:10 }}>
            <Calendar size={18} style={{ color:C.ok }}/> Upcoming Events
          </h2>
          {upcoming.map(h => <EventRow key={h.id} h={h}/>)}
        </section>
      )}

      {/* Past events */}
      {past.length > 0 && (
        <section>
          <h2 style={{ fontFamily:"var(--font-display)", fontSize:18, fontWeight:700, color:C.t3, margin:"0 0 16px", display:"flex", alignItems:"center", gap:10 }}>
            <Trophy size={18}/> Past Events
          </h2>
          {past.slice(0,8).map(h => <EventRow key={h.id} h={h}/>)}
        </section>
      )}

      {college.hackathons.length === 0 && (
        <div style={{ textAlign:"center", padding:"60px 24px", color:C.t3 }}>
          <div style={{ fontSize:16, color:C.t2, marginBottom:8 }}>No events from {college.shortName} yet</div>
          <div style={{ fontSize:13 }}>Events will appear here when scraped or added manually.</div>
        </div>
      )}
    </div>
  );
}
