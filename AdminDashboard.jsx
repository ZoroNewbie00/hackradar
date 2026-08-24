/**
 * AdminDashboard.jsx
 * Full admin panel for HackRadar.
 * In production this lives at /admin/dashboard and is Clerk-gated (admin role).
 * Here it's a self-contained React artifact for review.
 *
 * Panels:
 *   1. Stats KPIs (live from /api/admin/stats)
 *   2. Scraper Control (last run, source health, trigger button, live log)
 *   3. Moderation Queue (unverified entries — verify / edit / reject)
 *   4. Hackathon Table (all events, inline edit/delete/feature toggle)
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Activity, RefreshCw, CheckCircle, XCircle, AlertTriangle,
  Clock, Database, Search, Zap, Globe, Instagram, Code2,
  ChevronDown, ChevronUp, ExternalLink, Trash2, Star, Edit3,
  Shield, BarChart2, Users, Calendar, ArrowUpRight, Filter,
  Terminal, Wifi, WifiOff, Play,
} from "lucide-react";

// ─── Colour tokens (reusing HackRadar system) ────────────────────────────────
const C = {
  void:  "#050508", srf: "#0A0B12", srf2: "#0F1018", bdr: "#1C1E2E",
  laser: "#00D4FF", pulse: "#7B2FBE", warn: "#FF6B35", ok: "#00E676",
  t1: "#F0F4FF", t2: "#6B7A99", t3: "#3D4466",
};

// ─── Mock data (replaces real API calls in this standalone demo) ──────────────
const MOCK_STATS = {
  total:          247,
  registrationOpen:34,
  pendingVerification: 12,
  thisWeek:        8,
  totalColleges:  38,
  avgPrize:       58000,
  topCity:        "Mumbai Suburban",
};

const MOCK_SCRAPER_RUNS = [
  { id:"r1", startedAt:"2026-06-23T04:00:00Z", status:"success", fetched:312, normalized:89, created:4, updated:85, errors:0, durationMs:124300 },
  { id:"r2", startedAt:"2026-06-22T22:00:00Z", status:"success", fetched:298, normalized:92, created:2, updated:90, errors:2, durationMs:119800 },
  { id:"r3", startedAt:"2026-06-22T16:00:00Z", status:"partial", fetched:251, normalized:71, created:1, updated:70, errors:8, durationMs:98400 },
];

const MOCK_SOURCES = [
  { name:"Unstop",      status:"ok",   lastRun:"4h ago", count:64 },
  { name:"Devfolio",    status:"ok",   lastRun:"4h ago", count:89 },
  { name:"HackerEarth", status:"ok",   lastRun:"4h ago", count:31 },
  { name:"Instagram",   status:"warn", lastRun:"4h ago", count:48, note:"GPT quota 82% used" },
  { name:"Google",      status:"ok",   lastRun:"4h ago", count:15 },
  { name:"MLH",         status:"ok",   lastRun:"4h ago", count:9  },
];

const MOCK_QUEUE = [
  { id:"q1", title:"NIT Hackathon Nashik 2026", source:"INSTAGRAM", org:"NIT Nashik", city:"OTHER", status:"UPCOMING", extractedAt:"2h ago", confidence:72, url:"https://instagram.com/p/abc" },
  { id:"q2", title:"Bhavan's E-Cell IdeaFest",  source:"INSTAGRAM", org:"Bhavans College Mumbai", city:"MUMBAI", status:"REGISTRATION_OPEN", extractedAt:"4h ago", confidence:88, url:"https://instagram.com/p/def" },
  { id:"q3", title:"TSEC DataQuest 2026",        source:"GOOGLE",    org:"TSEC Mumbai", city:"MUMBAI", status:"UPCOMING", extractedAt:"6h ago", confidence:91, url:"https://tsec.edu/events" },
  { id:"q4", title:"Pune Design Week 2026",       source:"GOOGLE",    org:"Symbiosis Design School", city:"PUNE", status:"REGISTRATION_OPEN", extractedAt:"8h ago", confidence:65, url:"https://designweek.in" },
  { id:"q5", title:"IIT Bombay Mood Indigo Hackathon", source:"INSTAGRAM", org:"IIT Bombay", city:"MUMBAI", status:"UPCOMING", extractedAt:"10h ago", confidence:94, url:"https://instagram.com/p/ghi" },
];

const MOCK_HACKATHONS = [
  { id:"h1", title:"HackSPIT 2026",         genre:"HACKATHON",  city:"MUMBAI", status:"REGISTRATION_OPEN",  fee:0,    prize:"₹1,00,000", verified:true,  featured:true,  source:"UNSTOP"    },
  { id:"h2", title:"VJTI HackFest 2026",    genre:"HACKATHON",  city:"MUMBAI",    status:"REGISTRATION_OPEN",  fee:0,    prize:"₹75,000",   verified:true,  featured:true,  source:"DEVFOLIO"  },
  { id:"h3", title:"DJ IdeaThon 2026",      genre:"IDEATHON",   city:"MUMBAI", status:"REGISTRATION_CLOSING_SOON", fee:0, prize:"₹50,000", verified:true, featured:false, source:"UNSTOP"   },
  { id:"h4", title:"COEP TechTatva 2026",   genre:"HACKATHON",  city:"PUNE",            status:"REGISTRATION_OPEN",  fee:0,    prize:"₹2,00,000", verified:true,  featured:true,  source:"DEVFOLIO"  },
  { id:"h5", title:"Symbiosis BizCase 2026",genre:"CASE_STUDY", city:"PUNE",            status:"UPCOMING",           fee:500,  prize:"₹40,000",   verified:true,  featured:false, source:"UNSTOP"    },
  { id:"h6", title:"KJ DataDriven 2026",    genre:"DATATHON",   city:"MUMBAI", status:"REGISTRATION_OPEN",  fee:200,  prize:"₹60,000",   verified:true,  featured:false, source:"HACKEREARTH"},
  { id:"h7", title:"NMIMS DesignX 2026",    genre:"DESIGN_SPRINT",city:"MUMBAI",  status:"REGISTRATION_OPEN",  fee:0,    prize:"₹25,000",   verified:true,  featured:false, source:"UNSTOP"    },
  { id:"h8", title:"SIES BuildBlitz 2026",  genre:"BUILD_SPRINT",city:"NAVI_MUMBAI",    status:"REGISTRATION_OPEN",  fee:0,    prize:"₹15,000",   verified:true,  featured:false, source:"DEVFOLIO"  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt  = (n) => n.toLocaleString("en-IN");
const dur  = (ms) => ms > 60000 ? `${Math.round(ms/60000)}m ${Math.round((ms%60000)/1000)}s` : `${Math.round(ms/1000)}s`;

const STATUS_C = {
  REGISTRATION_OPEN:         "#00E676",
  REGISTRATION_CLOSING_SOON: "#FF6B35",
  UPCOMING:                  "#6B7A99",
  ONGOING:                   "#00D4FF",
  CLOSED:                    "#3D4466",
  CANCELLED:                 "#FF4444",
};

const GENRE_C = {
  HACKATHON:"#00D4FF", IDEATHON:"#7B2FBE", CASE_STUDY:"#F59E0B",
  DATATHON:"#00E676",  DESIGN_SPRINT:"#FF6B9D", BUILD_SPRINT:"#FF6B35",
  CODING_CONTEST:"#4299E1", OPEN_INNOVATION:"#38B2AC",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function KPICard({ icon, label, value, sub, accent = C.laser }) {
  return (
    <div style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, padding:"20px 24px", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:0, left:0, right:0, height:2, background:`linear-gradient(90deg, ${accent}, transparent)` }}/>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
        <span style={{ color:accent }}>{icon}</span>
        <span style={{ fontSize:12, color:C.t3, letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600 }}>{label}</span>
      </div>
      <div style={{ fontSize:32, fontWeight:800, color:C.t1, fontFamily:"'Space Grotesk',sans-serif", lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:12, color:C.t3, marginTop:6 }}>{sub}</div>}
    </div>
  );
}

function Pill({ text, color }) {
  return (
    <span style={{ display:"inline-flex", alignItems:"center", padding:"2px 8px", background:`${color}18`, border:`1px solid ${color}44`, borderRadius:4, fontSize:11, color, fontWeight:600, letterSpacing:"0.05em" }}>
      {text}
    </span>
  );
}

function SourceCard({ src }) {
  const statusColor = src.status === "ok" ? C.ok : src.status === "warn" ? C.warn : "#FF4444";
  const StatusIcon  = src.status === "ok" ? Wifi : src.status === "warn" ? AlertTriangle : WifiOff;

  return (
    <div style={{ background:C.srf2, border:`1px solid ${C.bdr}`, borderRadius:6, padding:"14px 16px" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
        <span style={{ fontSize:14, fontWeight:600, color:C.t1, fontFamily:"'Space Grotesk',sans-serif" }}>{src.name}</span>
        <StatusIcon size={14} style={{ color:statusColor }}/>
      </div>
      <div style={{ fontSize:12, color:C.t3, marginBottom:4 }}>Last: {src.lastRun}</div>
      <div style={{ fontSize:13, color:C.t2 }}>{fmt(src.count)} records</div>
      {src.note && <div style={{ fontSize:11, color:C.warn, marginTop:6 }}>⚠ {src.note}</div>}
    </div>
  );
}

// ─── Live log simulation ──────────────────────────────────────────────────────

const LOG_LINES = [
  "[04:00:01] Scraper started (cron trigger)",
  "[04:00:02] [unstop] Starting fetch...",
  "[04:00:04] [unstop] Page 1: 25 items, 9 relevant",
  "[04:00:06] [unstop] Page 2: 25 items, 7 relevant",
  "[04:00:08] [unstop] Page 3: 25 items, 11 relevant",
  "[04:00:09] [unstop] Done. 64 Mumbai/Pune hackathons.",
  "[04:00:09] [devfolio] Starting fetch...",
  "[04:00:11] [devfolio] Page 0: 30 hits, 18 relevant",
  "[04:00:13] [devfolio] Page 1: 30 hits, 22 relevant",
  "[04:00:15] [devfolio] Done. 89 results.",
  "[04:00:15] [pipeline] Fetched 312 raw items",
  "[04:00:15] [normalizer] Processing HackSPIT 2026...",
  "[04:00:16] [normalizer] Processing VJTI HackFest 2026...",
  "[04:00:17] [deduplicator] 312 → 247 after dedup",
  "[04:00:17] [db] Upserting 247 records...",
  "[04:00:28] [db] Created: 4, Updated: 85",
  "[04:00:28] [meili] Syncing 89 changed IDs...",
  "[04:00:29] [redis] Flushed 34 cache keys",
  "[04:00:29] Pipeline complete: { fetched: 312, created: 4, updated: 85, errors: 0, durationMs: 124300 }",
];

function LiveLog({ active }) {
  const [lines, setLines]   = useState([]);
  const [cursor, setCursor] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    if (!active) { setLines([]); setCursor(0); return; }
    const iv = setInterval(() => {
      setCursor(c => {
        if (c >= LOG_LINES.length) { clearInterval(iv); return c; }
        setLines(l => [...l, LOG_LINES[c]]);
        return c + 1;
      });
    }, 280);
    return () => clearInterval(iv);
  }, [active]);

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [lines]);

  return (
    <div ref={ref} style={{ background:"#020305", border:`1px solid ${C.bdr}`, borderRadius:6, padding:"14px 16px", height:220, overflowY:"auto", fontFamily:"'JetBrains Mono',monospace", fontSize:12 }}>
      {lines.length === 0 && !active && (
        <div style={{ color:C.t3, textAlign:"center", marginTop:80 }}>No active run. Press Trigger to start.</div>
      )}
      {lines.map((l, i) => {
        const isErr  = l.includes("error") || l.includes("Error");
        const isOk   = l.includes("complete") || l.includes("Done");
        const isWarn = l.includes("⚠") || l.includes("warn");
        const col    = isErr ? "#FF4444" : isOk ? C.ok : isWarn ? C.warn : C.t2;
        return <div key={i} style={{ color:col, lineHeight:1.7, whiteSpace:"pre-wrap" }}>{l}</div>;
      })}
      {active && cursor < LOG_LINES.length && (
        <span style={{ color:C.laser, animation:"none" }}>▋</span>
      )}
    </div>
  );
}

// ─── Main dashboard ───────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [activeTab,  setActiveTab]  = useState("overview");
  const [runActive,  setRunActive]  = useState(false);
  const [queueItems, setQueueItems] = useState(MOCK_QUEUE);
  const [hacks,      setHacks]      = useState(MOCK_HACKATHONS);
  const [hackSearch, setHackSearch] = useState("");
  const [toast,      setToast]      = useState(null);

  const showToast = useCallback((msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const triggerScraper = () => {
    setRunActive(true);
    setTimeout(() => {
      setRunActive(false);
      showToast("Pipeline complete — 4 new, 85 updated", "ok");
    }, LOG_LINES.length * 280 + 500);
  };

  const verifyItem = (id) => {
    setQueueItems(q => q.filter(x => x.id !== id));
    showToast("Hackathon verified and published ✓", "ok");
  };
  const rejectItem = (id) => {
    setQueueItems(q => q.filter(x => x.id !== id));
    showToast("Entry rejected and removed", "warn");
  };

  const toggleFeatured = (id) => {
    setHacks(h => h.map(x => x.id === id ? { ...x, featured: !x.featured } : x));
  };
  const deleteHack = (id) => {
    setHacks(h => h.filter(x => x.id !== id));
    showToast("Hackathon deleted", "warn");
  };

  const filtered = hacks.filter(h =>
    h.title.toLowerCase().includes(hackSearch.toLowerCase()) ||
    h.genre.toLowerCase().includes(hackSearch.toLowerCase())
  );

  const tabs = [
    { id:"overview",    label:"Overview",    icon:<BarChart2 size={14}/> },
    { id:"scraper",     label:"Scraper",     icon:<Activity  size={14}/> },
    { id:"moderation",  label:"Moderation",  icon:<Shield    size={14}/>, badge: queueItems.length },
    { id:"hackathons",  label:"Hackathons",  icon:<Database  size={14}/> },
  ];

  return (
    <div style={{ minHeight:"100vh", background:C.void, color:C.t1, fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" }}>
      {/* CSS */}
      <style>{`
        *{box-sizing:border-box}
        ::-webkit-scrollbar{width:3px;height:3px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#1C1E2E;border-radius:2px}
        input{outline:none}
        button{cursor:pointer}
        @keyframes fup{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
      `}</style>

      {/* Toast */}
      {toast && (
        <div style={{ position:"fixed", bottom:24, right:24, zIndex:999, background:C.srf, border:`1px solid ${toast.type === "ok" ? C.ok : C.warn}55`, borderRadius:8, padding:"12px 20px", fontSize:13, color:C.t1, animation:"fup 0.3s ease", boxShadow:"0 8px 32px rgba(0,0,0,0.5)" }}>
          {toast.type === "ok" ? "✓" : "⚠"} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ background:C.srf, borderBottom:`1px solid ${C.bdr}`, padding:"0 32px", height:56, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:18, fontWeight:800 }}>
            Hack<span style={{ color:C.laser }}>Radar</span>
          </span>
          <span style={{ color:C.t3, fontSize:12 }}>/</span>
          <span style={{ fontSize:13, color:C.t2, fontWeight:500 }}>Admin</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:8, height:8, borderRadius:"50%", background:C.ok, boxShadow:`0 0 6px ${C.ok}` }}/>
          <span style={{ fontSize:12, color:C.t2 }}>admin@hackradar.in</span>
        </div>
      </div>

      <div style={{ display:"flex", minHeight:"calc(100vh - 56px)" }}>
        {/* Sidebar */}
        <div style={{ width:220, background:C.srf, borderRight:`1px solid ${C.bdr}`, padding:"16px 0", flexShrink:0 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{ display:"flex", alignItems:"center", gap:10, width:"100%", padding:"10px 20px", background: activeTab === t.id ? "rgba(0,212,255,0.08)" : "transparent", border:"none", color: activeTab === t.id ? C.laser : C.t2, fontSize:13, fontWeight: activeTab === t.id ? 600 : 400, borderLeft: activeTab === t.id ? `2px solid ${C.laser}` : "2px solid transparent", transition:"all 0.15s" }}>
              {t.icon}
              {t.label}
              {t.badge ? (
                <span style={{ marginLeft:"auto", background:`${C.warn}22`, border:`1px solid ${C.warn}44`, color:C.warn, borderRadius:10, padding:"1px 7px", fontSize:11, fontWeight:700 }}>
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}

          <div style={{ margin:"16px 20px 8px", borderTop:`1px solid ${C.bdr}`, paddingTop:16 }}>
            <div style={{ fontSize:11, color:C.t3, letterSpacing:"0.08em", textTransform:"uppercase", marginBottom:10 }}>Quick Stats</div>
            {[["Total Events", "247"], ["Open Reg.", "34"], ["This Week", "8"]].map(([k,v]) => (
              <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"5px 0" }}>
                <span style={{ fontSize:12, color:C.t3 }}>{k}</span>
                <span style={{ fontSize:12, color:C.t1, fontWeight:600 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Main */}
        <main style={{ flex:1, overflowY:"auto", padding:"28px 32px" }}>

          {/* ── Overview ── */}
          {activeTab === "overview" && (
            <div style={{ animation:"fup 0.3s ease" }}>
              <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, margin:"0 0 24px" }}>Dashboard Overview</h1>

              {/* KPIs */}
              <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:28 }}>
                <KPICard icon={<Database size={16}/>} label="Total Events"        value={fmt(MOCK_STATS.total)}            sub="20 from manual entry"         accent={C.laser}/>
                <KPICard icon={<CheckCircle size={16}/>} label="Open Registration" value={fmt(MOCK_STATS.registrationOpen)} sub="34 accepting teams now"      accent={C.ok}/>
                <KPICard icon={<AlertTriangle size={16}/>} label="Needs Review"     value={fmt(MOCK_STATS.pendingVerification)} sub="From Instagram + Google" accent={C.warn}/>
                <KPICard icon={<Calendar size={16}/>} label="This Week"            value={fmt(MOCK_STATS.thisWeek)}         sub="Events starting in 7 days"    accent={C.pulse}/>
              </div>

              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:28 }}>
                <KPICard icon={<Users size={16}/>}      label="Colleges Tracked" value={fmt(MOCK_STATS.totalColleges)} sub="38 Mumbai/Pune campuses" accent={C.laser}/>
                <KPICard icon={<BarChart2 size={16}/>}  label="Avg Prize Pool"   value={`₹${fmt(MOCK_STATS.avgPrize)}`} sub="Across all verified events" accent="#F59E0B"/>
                <KPICard icon={<ArrowUpRight size={16}/>} label="Top City"        value={MOCK_STATS.topCity}           sub="Most events this month" accent={C.ok}/>
              </div>

              {/* Recent runs */}
              <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:16, fontWeight:700, margin:"0 0 14px" }}>Recent Scraper Runs</h2>
              <div style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, overflow:"hidden" }}>
                {MOCK_SCRAPER_RUNS.map((r, i) => (
                  <div key={r.id} style={{ display:"grid", gridTemplateColumns:"180px 80px 80px 80px 80px 80px 100px", gap:0, padding:"13px 20px", borderBottom: i < MOCK_SCRAPER_RUNS.length - 1 ? `1px solid ${C.bdr}` : "none", alignItems:"center" }}>
                    <span style={{ fontSize:12, fontFamily:"'JetBrains Mono',monospace", color:C.t2 }}>{new Date(r.startedAt).toLocaleString("en-IN", { month:"short", day:"numeric", hour:"2-digit", minute:"2-digit" })}</span>
                    <Pill text={r.status.toUpperCase()} color={r.status === "success" ? C.ok : r.status === "partial" ? C.warn : "#FF4444"}/>
                    <span style={{ fontSize:12, color:C.t2 }}>{fmt(r.fetched)} fetched</span>
                    <span style={{ fontSize:12, color:C.ok }}>+{r.created} new</span>
                    <span style={{ fontSize:12, color:C.laser }}>↑{r.updated} upd</span>
                    <span style={{ fontSize:12, color: r.errors ? C.warn : C.t3 }}>{r.errors} err</span>
                    <span style={{ fontSize:12, fontFamily:"'JetBrains Mono',monospace", color:C.t3 }}>{dur(r.durationMs)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Scraper ── */}
          {activeTab === "scraper" && (
            <div style={{ animation:"fup 0.3s ease" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24 }}>
                <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, margin:0 }}>Scraper Control</h1>
                <button onClick={triggerScraper} disabled={runActive}
                  style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 20px", background: runActive ? "rgba(0,212,255,0.06)" : "rgba(0,212,255,0.12)", border:`1px solid ${runActive ? "rgba(0,212,255,0.2)" : "rgba(0,212,255,0.5)"}`, borderRadius:6, color: runActive ? C.t3 : C.laser, fontSize:14, fontWeight:700, fontFamily:"'Space Grotesk',sans-serif", transition:"all 0.2s" }}>
                  {runActive
                    ? <><RefreshCw size={14} style={{ animation:"spin 1s linear infinite" }}/> Running...</>
                    : <><Play size={14}/> Trigger Full Sync</>
                  }
                </button>
              </div>

              {/* Source health */}
              <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:15, fontWeight:700, margin:"0 0 14px" }}>Source Health</h2>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:28 }}>
                {MOCK_SOURCES.map(s => <SourceCard key={s.name} src={s}/>)}
              </div>

              {/* Live log */}
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
                <Terminal size={14} style={{ color:C.laser }}/>
                <h2 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:15, fontWeight:700, margin:0 }}>Pipeline Log</h2>
                {runActive && <span style={{ fontSize:11, color:C.ok, animation:"none" }}>● LIVE</span>}
              </div>
              <LiveLog active={runActive}/>
            </div>
          )}

          {/* ── Moderation ── */}
          {activeTab === "moderation" && (
            <div style={{ animation:"fup 0.3s ease" }}>
              <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, margin:"0 0 8px" }}>Moderation Queue</h1>
              <p style={{ fontSize:13, color:C.t2, marginBottom:24 }}>Unverified entries extracted from Instagram and Google. Review before publishing.</p>

              {queueItems.length === 0 ? (
                <div style={{ textAlign:"center", padding:"60px 24px", color:C.t3 }}>
                  <CheckCircle size={36} style={{ marginBottom:12, opacity:0.4 }}/>
                  <p style={{ fontSize:16, color:C.t2 }}>Queue clear — all entries reviewed.</p>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  {queueItems.map(item => {
                    const confColor = item.confidence >= 85 ? C.ok : item.confidence >= 70 ? C.warn : "#FF4444";
                    return (
                      <div key={item.id} style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, padding:"18px 22px" }}>
                        <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:16 }}>
                          <div style={{ flex:1 }}>
                            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8, flexWrap:"wrap" }}>
                              <Pill text={item.source} color={item.source === "INSTAGRAM" ? "#FF6B9D" : C.t2}/>
                              <Pill text={item.city.replace("_"," ")} color={C.t2}/>
                              <Pill text={item.status.replace(/_/g," ")} color={STATUS_C[item.status] ?? C.t2}/>
                              <span style={{ fontSize:11, color:C.t3 }}>Extracted {item.extractedAt}</span>
                            </div>
                            <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:16, fontWeight:700, color:C.t1, marginBottom:3 }}>{item.title}</div>
                            <div style={{ fontSize:12, color:C.t2 }}>by {item.org}</div>
                          </div>
                          <div style={{ textAlign:"right", flexShrink:0 }}>
                            <div style={{ fontSize:11, color:C.t3, marginBottom:4 }}>Confidence</div>
                            <div style={{ fontSize:20, fontWeight:800, color:confColor, fontFamily:"'Space Grotesk',sans-serif" }}>{item.confidence}%</div>
                          </div>
                        </div>
                        <div style={{ display:"flex", gap:8, marginTop:16, paddingTop:14, borderTop:`1px solid ${C.bdr}` }}>
                          <button onClick={() => verifyItem(item.id)}
                            style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 16px", background:`${C.ok}18`, border:`1px solid ${C.ok}44`, borderRadius:5, color:C.ok, fontSize:13, fontWeight:600 }}>
                            <CheckCircle size={13}/> Verify & Publish
                          </button>
                          <button onClick={() => rejectItem(item.id)}
                            style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 16px", background:"rgba(255,68,68,0.1)", border:"1px solid rgba(255,68,68,0.3)", borderRadius:5, color:"#FF4444", fontSize:13, fontWeight:600 }}>
                            <XCircle size={13}/> Reject
                          </button>
                          <a href={item.url} target="_blank" rel="noopener noreferrer"
                            style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"7px 14px", background:"transparent", border:`1px solid ${C.bdr}`, borderRadius:5, color:C.t2, fontSize:12, textDecoration:"none" }}>
                            <ExternalLink size={12}/> Source
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Hackathons table ── */}
          {activeTab === "hackathons" && (
            <div style={{ animation:"fup 0.3s ease" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
                <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, margin:0 }}>
                  All Hackathons <span style={{ fontSize:14, color:C.t3, fontWeight:400 }}>({filtered.length})</span>
                </h1>
                <button style={{ display:"flex", alignItems:"center", gap:6, padding:"8px 16px", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.4)", borderRadius:6, color:C.laser, fontSize:13, fontWeight:600 }}>
                  + Add Manually
                </button>
              </div>

              {/* Search */}
              <div style={{ display:"flex", alignItems:"center", gap:8, background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:6, padding:"8px 14px", marginBottom:16 }}>
                <Search size={14} style={{ color:C.t3 }}/>
                <input value={hackSearch} onChange={e => setHackSearch(e.target.value)}
                  placeholder="Search by title or genre..."
                  style={{ flex:1, background:"transparent", border:"none", color:C.t1, fontSize:13, fontFamily:"inherit" }}/>
              </div>

              {/* Table */}
              <div style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, overflow:"hidden" }}>
                {/* Header */}
                <div style={{ display:"grid", gridTemplateColumns:"1fr 110px 140px 120px 90px 80px 110px", gap:0, padding:"10px 20px", borderBottom:`1px solid ${C.bdr}`, background:C.srf2 }}>
                  {["Title","Genre","City","Status","Fee","Prize","Actions"].map(h => (
                    <span key={h} style={{ fontSize:11, color:C.t3, letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600 }}>{h}</span>
                  ))}
                </div>

                {filtered.map((h, i) => (
                  <div key={h.id} style={{ display:"grid", gridTemplateColumns:"1fr 110px 140px 120px 90px 80px 110px", gap:0, padding:"13px 20px", borderBottom: i < filtered.length - 1 ? `1px solid ${C.bdr}11` : "none", alignItems:"center" }}
                    onMouseEnter={e => e.currentTarget.style.background = C.srf2}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                    <div>
                      <div style={{ fontSize:13, fontWeight:600, color:C.t1, display:"flex", alignItems:"center", gap:6 }}>
                        {h.title}
                        {h.verified && <CheckCircle size={11} style={{ color:C.ok }}/>}
                      </div>
                      <div style={{ fontSize:11, color:C.t3 }}>{h.source}</div>
                    </div>
                    <Pill text={h.genre.replace("_"," ")} color={GENRE_C[h.genre] ?? C.t2}/>
                    <span style={{ fontSize:12, color:C.t2 }}>{h.city.replace("_"," ")}</span>
                    <Pill text={h.status.replace(/_/g," ").slice(0,14)} color={STATUS_C[h.status] ?? C.t2}/>
                    <span style={{ fontSize:12, color: h.fee === 0 ? C.ok : C.t2 }}>{h.fee === 0 ? "Free" : `₹${h.fee}`}</span>
                    <span style={{ fontSize:12, color:"#F59E0B", fontWeight:600 }}>{h.prize}</span>
                    <div style={{ display:"flex", gap:6 }}>
                      <button onClick={() => toggleFeatured(h.id)} title={h.featured ? "Unfeature" : "Feature"}
                        style={{ padding:"4px 6px", background: h.featured ? "rgba(245,158,11,0.1)" : "transparent", border:`1px solid ${h.featured ? "#F59E0B44" : C.bdr}`, borderRadius:4, color: h.featured ? "#F59E0B" : C.t3 }}>
                        <Star size={12} style={{ fill: h.featured ? "#F59E0B" : "none" }}/>
                      </button>
                      <button title="Edit"
                        style={{ padding:"4px 6px", background:"transparent", border:`1px solid ${C.bdr}`, borderRadius:4, color:C.t3 }}>
                        <Edit3 size={12}/>
                      </button>
                      <button onClick={() => deleteHack(h.id)} title="Delete"
                        style={{ padding:"4px 6px", background:"rgba(255,68,68,0.05)", border:"1px solid rgba(255,68,68,0.2)", borderRadius:4, color:"#FF4444" }}>
                        <Trash2 size={12}/>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </main>
      </div>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
