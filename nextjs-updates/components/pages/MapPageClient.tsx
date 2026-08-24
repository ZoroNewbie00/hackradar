// MapPageClient.tsx — Interactive Mapbox GL JS hackathon map
// ═══════════════════════════════════════════════════════════════

"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useHackathons } from "@/lib/hooks/use-hackathons";
import { MapPin, Filter, X, ChevronRight, ExternalLink, Users, Trophy } from "lucide-react";
import type { Hackathon } from "@/lib/hooks/use-hackathons";

// hacks/filtered/visibleHacks below all carry these two extra fields, added by
// the useMemo a bit further down (real coords if available, else a city-centre
// fallback + jitter so markers don't all stack on one point). selectedHack and
// visibleHacks were previously typed as plain Hackathon[], which is what made
// `h._lng`/`h._lat` a real type error at the one call site that surfaced it —
// the underlying data was always there, the type just didn't say so.
interface HackathonWithCoords extends Hackathon {
  _lat: number;
  _lng: number;
}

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

  const [selectedHack, setSelectedHack]   = useState<HackathonWithCoords | null>(null);
  const [visibleHacks, setVisibleHacks]   = useState<HackathonWithCoords[]>([]);
  const [genreFilter,  setGenreFilter]    = useState<string[]>([]);
  const [cityFilter,   setCityFilter]     = useState<string[]>([]);
  const [mapLoaded,    setMapLoaded]      = useState(false);
  const [sidebarWidth, setSidebarWidth]   = useState(320);

  // Fetch all non-closed hackathons with coordinates
  const { data, isLoading } = useHackathons(
    {}, // no filters — "all statuses" is handled by the select() filter below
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


