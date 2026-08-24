"use client";

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useHackathons } from "@/lib/hooks/use-hackathons";
import type { Hackathon } from "@/lib/hooks/use-hackathons";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameDay, isSameMonth, format,
  addMonths, subMonths, addWeeks, subWeeks, isToday,
  parseISO,
} from "date-fns";

const GENRE_COLORS: Record<string, string> = {
  HACKATHON:"#00D4FF", IDEATHON:"#7B2FBE", CASE_STUDY:"#F59E0B",
  DATATHON:"#00E676",  DESIGN_SPRINT:"#FF6B9D", BUILD_SPRINT:"#FF6B35",
  CODING_CONTEST:"#4299E1", OPEN_INNOVATION:"#38B2AC",
};

type ViewMode = "month" | "week";

export default function CalendarPageClient() {
  const [current,  setCurrent]  = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [selected, setSelected] = useState<Date | null>(null);
  const [hover,    setHover]    = useState<Hackathon | null>(null);

  const { data, isLoading } = useHackathons({ sort:"date" }, 1, {
    select: d => d,
  });

  const hacks = data?.data ?? [];

  // Build a map of date → hackathons happening that day
  const hacksByDate = useMemo(() => {
    const map = new Map<string, Hackathon[]>();
    hacks.forEach(h => {
      const start = parseISO(h.eventStartDate);
      const end   = parseISO(h.eventEndDate);
      // Mark every day of the event
      let cur = new Date(start);
      while (cur <= end) {
        const key = format(cur, "yyyy-MM-dd");
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(h);
        cur = new Date(cur.getTime() + 86_400_000);
      }
      // Also mark registration close date
      const rcKey = format(parseISO(h.registrationClose), "yyyy-MM-dd");
      if (!map.has(rcKey)) map.set(rcKey, []);
      // Don't duplicate if same day
    });
    return map;
  }, [hacks]);

  // Registration closing markers (separate from event days)
  const closingByDate = useMemo(() => {
    const map = new Map<string, Hackathon[]>();
    hacks.forEach(h => {
      if (["REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON"].includes(h.status)) {
        const key = format(parseISO(h.registrationClose), "yyyy-MM-dd");
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(h);
      }
    });
    return map;
  }, [hacks]);

  // Get calendar days
  const days = useMemo(() => {
    if (viewMode === "month") {
      const mStart = startOfWeek(startOfMonth(current), { weekStartsOn: 1 });
      const mEnd   = endOfWeek(endOfMonth(current),   { weekStartsOn: 1 });
      return eachDayOfInterval({ start: mStart, end: mEnd });
    } else {
      const wStart = startOfWeek(current, { weekStartsOn: 1 });
      const wEnd   = endOfWeek(current,   { weekStartsOn: 1 });
      return eachDayOfInterval({ start: wStart, end: wEnd });
    }
  }, [current, viewMode]);

  const selectedHacks = useMemo(() =>
    selected ? (hacksByDate.get(format(selected, "yyyy-MM-dd")) ?? []) : [],
  [selected, hacksByDate]);

  const selectedClosing = useMemo(() =>
    selected ? (closingByDate.get(format(selected, "yyyy-MM-dd")) ?? []) : [],
  [selected, closingByDate]);

  const navigate = (dir: 1 | -1) => {
    if (viewMode === "month") setCurrent(dir === 1 ? addMonths(current, 1) : subMonths(current, 1));
    else setCurrent(dir === 1 ? addWeeks(current, 1) : subWeeks(current, 1));
  };

  const WEEKDAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const C = {
    void:"#050508", srf:"#0A0B12", srf2:"#0F1018", bdr:"#1C1E2E",
    laser:"#00D4FF", t1:"#F0F4FF", t2:"#6B7A99", t3:"#3D4466",
    ok:"#00E676", warn:"#FF6B35",
  };

  return (
    <div style={{ maxWidth:1200, margin:"0 auto", padding:"32px 24px 80px", position:"relative", zIndex:1 }}>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:28 }}>
        <div>
          <h1 style={{ fontFamily:"var(--font-display)", fontSize:28, fontWeight:800, margin:0 }}>
            Event Calendar
          </h1>
          <p style={{ fontSize:13, color:C.t2, marginTop:4 }}>
            {isLoading ? "Loading…" : `${hacks.length} events across Mumbai & Pune`}
          </p>
        </div>

        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          {/* View toggle */}
          <div style={{ display:"flex", background:C.srf2, border:`1px solid ${C.bdr}`, borderRadius:6, overflow:"hidden" }}>
            {(["month","week"] as ViewMode[]).map(v => (
              <button key={v} onClick={() => setViewMode(v)}
                style={{ padding:"7px 16px", background: viewMode === v ? "rgba(0,212,255,0.12)" : "transparent", border:"none", color: viewMode === v ? C.laser : C.t3, fontSize:13, fontWeight:600, cursor:"pointer", letterSpacing:"0.02em" }}>
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>

          {/* Navigation */}
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <button onClick={() => navigate(-1)} style={{ padding:8, background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:6, color:C.t2, cursor:"pointer" }}>
              <ChevronLeft size={16}/>
            </button>
            <span style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, color:C.t1, minWidth:140, textAlign:"center" }}>
              {viewMode === "month"
                ? format(current, "MMMM yyyy")
                : `${format(startOfWeek(current,{weekStartsOn:1}),"d MMM")} – ${format(endOfWeek(current,{weekStartsOn:1}),"d MMM yyyy")}`}
            </span>
            <button onClick={() => navigate(1)} style={{ padding:8, background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:6, color:C.t2, cursor:"pointer" }}>
              <ChevronRight size={16}/>
            </button>
            <button onClick={() => setCurrent(new Date())}
              style={{ padding:"7px 14px", background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:6, color:C.t2, fontSize:12, cursor:"pointer" }}>
              Today
            </button>
          </div>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 300px", gap:24 }}>
        {/* Calendar grid */}
        <div>
          {/* Day headers */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2, marginBottom:4 }}>
            {WEEKDAYS.map(d => (
              <div key={d} style={{ textAlign:"center", fontSize:11, color:C.t3, padding:"6px 0", fontWeight:600, letterSpacing:"0.08em" }}>{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2 }}>
            {days.map(day => {
              const key          = format(day, "yyyy-MM-dd");
              const dayHacks     = hacksByDate.get(key) ?? [];
              const dayClosing   = closingByDate.get(key) ?? [];
              const isCurrentMonth = isSameMonth(day, current);
              const isSel        = selected ? isSameDay(day, selected) : false;
              const isTod        = isToday(day);

              return (
                <div key={key}
                  onClick={() => setSelected(isSel ? null : day)}
                  style={{
                    minHeight:    viewMode === "month" ? 90 : 160,
                    padding:      "6px 8px",
                    background:   isSel ? "rgba(0,212,255,0.08)" : C.srf,
                    border:       `1px solid ${isSel ? "rgba(0,212,255,0.4)" : C.bdr}`,
                    borderRadius: 6,
                    opacity:      isCurrentMonth ? 1 : 0.35,
                    cursor:       "pointer",
                    transition:   "all 0.15s",
                    position:     "relative",
                    overflow:     "hidden",
                  }}
                  onMouseEnter={e => { if (!isSel) (e.currentTarget as HTMLElement).style.borderColor="rgba(0,212,255,0.2)"; }}
                  onMouseLeave={e => { if (!isSel) (e.currentTarget as HTMLElement).style.borderColor=C.bdr; }}>

                  {/* Date number */}
                  <div style={{ fontSize:13, fontWeight:isTod ? 800 : 500, color: isTod ? C.laser : isSel ? C.t1 : C.t2, display:"flex", alignItems:"center", gap:4 }}>
                    {isTod && <span style={{ width:6, height:6, borderRadius:"50%", background:C.laser, display:"inline-block" }}/>}
                    {format(day, "d")}
                  </div>

                  {/* Event dots */}
                  {dayHacks.slice(0,3).map((h, i) => (
                    <div key={h.id} style={{ fontSize:10, color:GENRE_COLORS[h.genre] ?? C.laser, marginTop:3, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", background:`${GENRE_COLORS[h.genre] ?? C.laser}14`, borderRadius:2, padding:"1px 4px" }}>
                      {h.title}
                    </div>
                  ))}
                  {dayHacks.length > 3 && (
                    <div style={{ fontSize:10, color:C.t3, marginTop:2 }}>+{dayHacks.length - 3} more</div>
                  )}

                  {/* Registration closing indicator */}
                  {dayClosing.length > 0 && (
                    <div style={{ position:"absolute", top:4, right:4, width:6, height:6, borderRadius:"50%", background:"#FF6B35", boxShadow:"0 0 4px #FF6B3588" }}/>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div style={{ display:"flex", gap:16, marginTop:16, flexWrap:"wrap" }}>
            {[
              { c:C.laser,   label:"Event date" },
              { c:"#FF6B35", label:"Reg. closing" },
            ].map(({ c, label }) => (
              <div key={label} style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, color:C.t3 }}>
                <div style={{ width:8, height:8, borderRadius:"50%", background:c }}/>
                {label}
              </div>
            ))}
            {Object.entries(GENRE_COLORS).map(([g, col]) => (
              <div key={g} style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:C.t3 }}>
                <div style={{ width:8, height:3, borderRadius:2, background:col }}/>
                {g.replace("_"," ")}
              </div>
            ))}
          </div>
        </div>

        {/* Selected day detail panel */}
        <div>
          <div style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, padding:20, position:"sticky", top:80 }}>
            {selected ? (
              <>
                <div style={{ fontFamily:"var(--font-display)", fontSize:16, fontWeight:700, color:C.t1, marginBottom:4 }}>
                  {format(selected, "EEEE, d MMMM")}
                </div>
                <div style={{ fontSize:12, color:C.t3, marginBottom:16 }}>
                  {selectedHacks.length + selectedClosing.length} items
                </div>

                {selectedHacks.length > 0 && (
                  <>
                    <div style={{ fontSize:11, color:C.t3, letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Events</div>
                    {selectedHacks.map(h => (
                      <a key={h.id} href={`/hackathons/${h.slug}`}
                        style={{ display:"block", marginBottom:10, padding:"10px 12px", background:C.srf2, border:`1px solid ${GENRE_COLORS[h.genre] ?? C.laser}33`, borderRadius:6, textDecoration:"none" }}>
                        <div style={{ fontSize:13, fontWeight:600, color:C.t1 }}>{h.title}</div>
                        <div style={{ fontSize:11, color:C.t3, marginTop:3 }}>{h.organizer}</div>
                        <div style={{ display:"flex", gap:6, marginTop:6 }}>
                          <span style={{ fontSize:10, color:GENRE_COLORS[h.genre], background:`${GENRE_COLORS[h.genre]}18`, padding:"2px 6px", borderRadius:3 }}>{h.genre.replace("_"," ")}</span>
                          <span style={{ fontSize:10, color: h.registrationFee === 0 ? C.ok : C.t3 }}>{h.registrationFee === 0 ? "Free" : `₹${h.registrationFee}`}</span>
                        </div>
                      </a>
                    ))}
                  </>
                )}

                {selectedClosing.length > 0 && (
                  <>
                    <div style={{ fontSize:11, color:"#FF6B35", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600, marginBottom:10, marginTop:16 }}>
                      ⚠ Registrations Closing
                    </div>
                    {selectedClosing.map(h => (
                      <a key={h.id} href={`/hackathons/${h.slug}`}
                        style={{ display:"block", marginBottom:8, padding:"10px 12px", background:"rgba(255,107,53,0.06)", border:"1px solid rgba(255,107,53,0.25)", borderRadius:6, textDecoration:"none" }}>
                        <div style={{ fontSize:13, fontWeight:600, color:C.t1 }}>{h.title}</div>
                        <div style={{ fontSize:11, color:"#FF6B35", marginTop:3 }}>Closes today</div>
                      </a>
                    ))}
                  </>
                )}

                {selectedHacks.length === 0 && selectedClosing.length === 0 && (
                  <div style={{ fontSize:13, color:C.t3, textAlign:"center", padding:"20px 0" }}>No events on this day</div>
                )}
              </>
            ) : (
              <div style={{ textAlign:"center", padding:"20px 0" }}>
                <div style={{ fontSize:13, color:C.t3, marginBottom:8 }}>Select a day to see events</div>
                <div style={{ fontSize:11, color:C.t3 }}>Orange dot = registration closing</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
