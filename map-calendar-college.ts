// ═══════════════════════════════════════════════════════════════
// app/(site)/map/page.tsx  ← RSC wrapper
// components/pages/MapPageClient.tsx ← actual implementation
// ═══════════════════════════════════════════════════════════════
// MapPageClient.tsx — Interactive Mapbox GL JS hackathon map
// ═══════════════════════════════════════════════════════════════

"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useHackathons } from "@/lib/hooks/use-hackathons";
import { MapPin, Filter, X, ChevronRight, ExternalLink, Users, Trophy } from "lucide-react";
import type { Hackathon } from "@/lib/hooks/use-hackathons";

// Design tokens
const C = {
  void: "#050508", srf: "#0A0B12", srf2: "#0F1018", bdr: "#1C1E2E",
  laser: "#00D4FF", t1: "#F0F4FF", t2: "#6B7A99", t3: "#3D4466",
  ok: "#00E676", warn: "#FF6B35",
};

const GENRE_COLORS: Record<string, string> = {
  HACKATHON:      "#00D4FF", IDEATHON:       "#7B2FBE",
  CASE_STUDY:     "#F59E0B", DATATHON:       "#00E676",
  DESIGN_SPRINT:  "#FF6B9D", BUILD_SPRINT:   "#FF6B35",
  CODING_CONTEST: "#4299E1", OPEN_INNOVATION:"#38B2AC",
};

const STATUS_COLORS: Record<string, string> = {
  REGISTRATION_OPEN:          "#00E676",
  REGISTRATION_CLOSING_SOON:  "#FF6B35",
  UPCOMING:                   "#6B7A99",
  ONGOING:                    "#00D4FF",
  CLOSED:                     "#3D4466",
};

// City centre coordinates for Mumbai/Pune/Delhi
const CITY_CENTERS = {
  MUMBAI:      { lat: 19.0760, lng: 72.8777 },
  NAVI_MUMBAI: { lat: 19.0330, lng: 73.0297 },
  PUNE:        { lat: 18.5204, lng: 73.8567 },
  DELHI:       { lat: 28.6139, lng: 77.2090 },
  NATIONAL:    { lat: 21.1458, lng: 79.0882 }, // Nagpur — geographic centre of India, neutral default pin
  OTHER:       { lat: 19.0760, lng: 72.8777 },
};

// Small jitter so pins don't stack at same coord
const jitter = () => (Math.random() - 0.5) * 0.015;

function createPinSVG(color: string, size = 32): string {
  return `
    <svg width="${size}" height="${size * 1.4}" viewBox="0 0 32 44" xmlns="http://www.w3.org/2000/svg">
      <filter id="shadow">
        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="${color}" flood-opacity="0.5"/>
      </filter>
      <circle cx="16" cy="16" r="14" fill="${C.srf}" stroke="${color}" stroke-width="2" filter="url(#shadow)"/>
      <circle cx="16" cy="16" r="7" fill="${color}" opacity="0.9"/>
      <path d="M 16 30 L 11 20 L 21 20 Z" fill="${color}"/>
    </svg>
  `;
}

export default function MapPageClient() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<mapboxgl.Map | null>(null);
  const markersRef   = useRef<mapboxgl.Marker[]>([]);
  const popupRef     = useRef<mapboxgl.Popup | null>(null);

  const [selectedHack, setSelectedHack]   = useState<Hackathon | null>(null);
  const [visibleHacks, setVisibleHacks]   = useState<Hackathon[]>([]);
  const [genreFilter,  setGenreFilter]    = useState<string[]>([]);
  const [cityFilter,   setCityFilter]     = useState<string[]>([]);
  const [mapLoaded,    setMapLoaded]      = useState(false);
  const [sidebarWidth, setSidebarWidth]   = useState(320);

  // Fetch all non-closed hackathons with coordinates
  const { data, isLoading } = useHackathons(
    { status: undefined }, // all statuses
    1,
    { select: d => ({ ...d, data: d.data.filter(h => h.status !== "CLOSED" && h.status !== "CANCELLED") }) }
  );

  const hacks = useMemo(() => {
    if (!data?.data) return [];
    return data.data.map(h => ({
      ...h,
      // Assign coordinates: real coords if available, else city centre + jitter
      _lat: h.latitude  ?? (CITY_CENTERS[h.city]?.lat ?? 19.0760) + jitter(),
      _lng: h.longitude ?? (CITY_CENTERS[h.city]?.lng ?? 72.8777) + jitter(),
    }));
  }, [data]);

  // Apply filters
  const filtered = useMemo(() => hacks.filter(h => {
    if (genreFilter.length && !genreFilter.includes(h.genre)) return false;
    if (cityFilter.length  && !cityFilter.includes(h.city))   return false;
    return true;
  }), [hacks, genreFilter, cityFilter]);

  // Init Mapbox
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

    const map = new mapboxgl.Map({
      container:  mapContainer.current,
      style:      "mapbox://styles/mapbox/dark-v11",
      center:     [72.8777, 19.0760], // Mumbai default
      zoom:       10,
      minZoom:    8,
      maxZoom:    18,
      maxBounds:  [[72.0, 17.8], [74.5, 20.1]], // restrict to MH region
    });

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new mapboxgl.GeolocateControl({ trackUserLocation: false }), "top-right");

    map.on("load", () => {
      // Add custom map styling to match HackRadar aesthetic
      map.setPaintProperty("background", "background-color", "#050508");
      setMapLoaded(true);
    });

    // Update visible hacks list when map moves
    map.on("moveend", () => {
      const bounds = map.getBounds();
      if (!bounds) return;
      setVisibleHacks(
        filtered.filter(h =>
          bounds.contains([h._lng as number, h._lat as number])
        )
      );
    });

    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  // Place / update markers when filtered hacks change
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;
    const map = mapRef.current;

    // Remove old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    filtered.forEach(hack => {
      const color  = GENRE_COLORS[hack.genre] ?? C.laser;
      const svgStr = createPinSVG(color);
      const el     = document.createElement("div");
      el.innerHTML = svgStr;
      el.style.cursor = "pointer";
      el.style.width   = "32px";
      el.style.height  = "44px";

      const marker = new mapboxgl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([hack._lng as number, hack._lat as number])
        .addTo(map);

      el.addEventListener("click", (e) => {
        e.stopPropagation();
        setSelectedHack(hack);
        map.flyTo({ center: [hack._lng as number, hack._lat as number], zoom: 13, duration: 600 });
      });

      markersRef.current.push(marker);
    });

    // Update visible list for current viewport
    const bounds = map.getBounds();
    if (bounds) {
      setVisibleHacks(filtered.filter(h =>
        bounds.contains([h._lng as number, h._lat as number])
      ));
    }
  }, [filtered, mapLoaded]);

  // Toggle genre filter
  const toggleGenre = (g: string) =>
    setGenreFilter(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);

  const toggleCity = (c: string) =>
    setCityFilter(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]);

  const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day:"numeric", month:"short" });

  return (
    <div style={{ display:"flex", height:"calc(100vh - 60px)", position:"relative", overflow:"hidden" }}>

      {/* ── Left sidebar: filters + visible list ── */}
      <div style={{ width:sidebarWidth, flexShrink:0, background:C.srf, borderRight:`1px solid ${C.bdr}`, display:"flex", flexDirection:"column", zIndex:10 }}>

        {/* Filters */}
        <div style={{ padding:"16px 16px 12px", borderBottom:`1px solid ${C.bdr}` }}>
          <div style={{ fontSize:13, fontWeight:700, color:C.t1, fontFamily:"var(--font-display)", marginBottom:12 }}>
            Map Filters
          </div>

          {/* Genre chips */}
          <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:12 }}>
            {Object.entries(GENRE_COLORS).map(([g, col]) => {
              const active = genreFilter.includes(g);
              return (
                <button key={g} onClick={() => toggleGenre(g)}
                  style={{ padding:"3px 10px", borderRadius:4, border:`1px solid ${active ? col : C.bdr}`, background: active ? `${col}18` : "transparent", color: active ? col : C.t3, fontSize:11, fontWeight:600, cursor:"pointer", letterSpacing:"0.04em", transition:"all 0.15s" }}>
                  {g.replace("_"," ")}
                </button>
              );
            })}
          </div>

          {/* City chips */}
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {(["MUMBAI","NAVI_MUMBAI","PUNE","DELHI","NATIONAL"] as const).map(city => {
              const labels: Record<string, string> = { MUMBAI:"Mumbai", NAVI_MUMBAI:"Navi Mumbai", PUNE:"Pune", DELHI:"Delhi NCR", NATIONAL:"National" };
              const active = cityFilter.includes(city);
              return (
                <button key={city} onClick={() => toggleCity(city)}
                  style={{ padding:"3px 10px", borderRadius:4, border:`1px solid ${active ? C.laser : C.bdr}`, background: active ? `${C.laser}18` : "transparent", color: active ? C.laser : C.t3, fontSize:11, fontWeight:600, cursor:"pointer", transition:"all 0.15s" }}>
                  {labels[city]}
                </button>
              );
            })}
          </div>

          {(genreFilter.length || cityFilter.length) ? (
            <button onClick={() => { setGenreFilter([]); setCityFilter([]); }}
              style={{ marginTop:10, fontSize:11, color:C.t3, background:"transparent", border:"none", cursor:"pointer", display:"flex", alignItems:"center", gap:4 }}>
              <X size={11}/> Clear filters
            </button>
          ) : null}
        </div>

        {/* Visible hackathon list */}
        <div style={{ flex:1, overflowY:"auto", padding:8 }}>
          <div style={{ fontSize:11, color:C.t3, padding:"8px 8px 4px", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600 }}>
            {visibleHacks.length} visible
          </div>
          {visibleHacks.map(h => {
            const col = GENRE_COLORS[h.genre] ?? C.laser;
            const selected = selectedHack?.id === h.id;
            return (
              <button key={h.id}
                onClick={() => {
                  setSelectedHack(h);
                  mapRef.current?.flyTo({ center:[h._lng as number, h._lat as number], zoom:13, duration:400 });
                }}
                style={{ display:"flex", gap:10, width:"100%", padding:"10px 10px", background: selected ? `${col}12` : "transparent", border:`1px solid ${selected ? col+"44" : "transparent"}`, borderRadius:6, marginBottom:4, cursor:"pointer", textAlign:"left", transition:"all 0.15s" }}>
                <div style={{ width:10, height:10, borderRadius:"50%", background:col, flexShrink:0, marginTop:3 }}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:600, color:C.t1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{h.title}</div>
                  <div style={{ fontSize:11, color:C.t3 }}>{fmtDate(h.eventStartDate)} · {h.registrationFee === 0 ? "Free" : `₹${h.registrationFee}`}</div>
                </div>
                <ChevronRight size={12} style={{ color:C.t3, flexShrink:0, marginTop:3 }}/>
              </button>
            );
          })}
          {isLoading && (
            <div style={{ padding:20, textAlign:"center", color:C.t3, fontSize:13 }}>Loading events…</div>
          )}
        </div>
      </div>

      {/* ── Map ── */}
      <div ref={mapContainer} style={{ flex:1, position:"relative" }}>

        {/* Floating stats pill */}
        <div style={{ position:"absolute", top:16, left:16, zIndex:5, background:"rgba(10,11,18,0.9)", border:`1px solid ${C.bdr}`, borderRadius:20, padding:"6px 14px", backdropFilter:"blur(10px)", display:"flex", alignItems:"center", gap:10, fontSize:12, color:C.t2 }}>
          <span style={{ color:C.laser, fontWeight:700 }}>{filtered.length}</span> events on map
          {genreFilter.length + cityFilter.length > 0 && (
            <span style={{ color:C.warn }}>{genreFilter.length + cityFilter.length} filters active</span>
          )}
        </div>

        {/* Hack detail panel (slides in from right when pin clicked) */}
        {selectedHack && (
          <div style={{ position:"absolute", bottom:24, right:16, zIndex:5, width:300, background:"rgba(10,11,18,0.96)", border:`1px solid ${GENRE_COLORS[selectedHack.genre] ?? C.laser}55`, borderRadius:10, backdropFilter:"blur(16px)", boxShadow:`0 0 30px rgba(0,0,0,0.6)`, overflow:"hidden" }}>
            {/* Coloured top bar */}
            <div style={{ height:3, background:GENRE_COLORS[selectedHack.genre] ?? C.laser }}/>
            <div style={{ padding:16 }}>
              <button onClick={() => setSelectedHack(null)}
                style={{ position:"absolute", top:12, right:12, background:"transparent", border:"none", color:C.t3, cursor:"pointer" }}>
                <X size={14}/>
              </button>

              <div style={{ fontSize:11, color:GENRE_COLORS[selectedHack.genre], letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:700, marginBottom:6 }}>
                {selectedHack.genre.replace("_"," ")}
              </div>
              <div style={{ fontFamily:"var(--font-display)", fontSize:15, fontWeight:700, color:C.t1, marginBottom:3, paddingRight:20 }}>{selectedHack.title}</div>
              <div style={{ fontSize:12, color:C.t3, marginBottom:12 }}>by {selectedHack.organizer}</div>

              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
                {[
                  { icon:<MapPin size={11}/>,   val:selectedHack.venueName ?? "TBD" },
                  { icon:<Users size={11}/>,     val:`${selectedHack.minTeamSize}–${selectedHack.maxTeamSize} members` },
                  { icon:<Trophy size={11}/>,    val:selectedHack.prizePot ?? "—" },
                  { icon:<Filter size={11}/>,    val:selectedHack.registrationFee === 0 ? "Free" : `₹${selectedHack.registrationFee}` },
                ].map((row, i) => (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:5, fontSize:12, color:C.t2 }}>
                    <span style={{ color:C.t3 }}>{row.icon}</span>{row.val}
                  </div>
                ))}
              </div>

              <a href={selectedHack.registrationUrl} target="_blank" rel="noopener noreferrer"
                style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, width:"100%", padding:"9px", background:`rgba(0,212,255,0.1)`, border:`1px solid rgba(0,212,255,0.4)`, borderRadius:6, color:C.laser, textDecoration:"none", fontWeight:700, fontSize:13, fontFamily:"var(--font-display)" }}>
                Register Now <ExternalLink size={12}/>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// components/pages/CalendarPageClient.tsx
// Month / Week calendar view of all events
// ═══════════════════════════════════════════════════════════════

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


// ═══════════════════════════════════════════════════════════════
// components/pages/CollegeProfileClient.tsx
// Individual college profile + their event history
// ═══════════════════════════════════════════════════════════════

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
