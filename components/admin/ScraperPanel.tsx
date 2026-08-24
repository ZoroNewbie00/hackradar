// Live scraper control panel — last runs, source health, trigger.
// Used inside /admin/scraper page.

"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Play, RefreshCw, Wifi, WifiOff, AlertTriangle, CheckCircle, Terminal, Clock } from "lucide-react";

interface ScraperRun {
  id:          string;
  startedAt:   Date | string;
  completedAt: Date | string | null;
  status:      string;
  fetched:     number;
  normalized:  number;
  created:     number;
  updated:     number;
  errors:      number;
  durationMs:  number | null;
}

interface SourceCount {
  dataSource: string;
  _count:     { _all: number };
}

interface ScraperPanelProps {
  initialRuns:          ScraperRun[];
  sourceCounts:         SourceCount[];
  meilisearchHealthy:   boolean;
}

const fmtTs = (d: Date | string) =>
  new Date(d).toLocaleString("en-IN", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" });

const fmtDur = (ms: number | null) => {
  if (!ms) return "—";
  return ms > 60000 ? `${Math.round(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s` : `${Math.round(ms / 1000)}s`;
};

const SOURCE_ICONS: Record<string, string> = {
  UNSTOP:"U", DEVFOLIO:"D", HACKEREARTH:"H", INSTAGRAM:"I", GOOGLE:"G", MLH:"M", MANUAL:"✎", CTFTIME:"⚑"
};

export function ScraperPanel({ initialRuns, sourceCounts, meilisearchHealthy }: ScraperPanelProps) {
  const [runs,     setRuns]     = useState<ScraperRun[]>(initialRuns);
  const [running,  setRunning]  = useState(false);
  const [logLines, setLogLines] = useState<string[]>([]);
  const logRef = useRef<HTMLDivElement>(null);

  // Auto-scroll log
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logLines]);

  const triggerPipeline = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setLogLines(["[system] Triggering full pipeline run…"]);

    try {
      const res = await fetch("/api/scraper/trigger", {
        method:  "POST",
        headers: { "Content-Type":"application/json" },
        body:    JSON.stringify({ action:"full-scrape" }),
      });
      const data = await res.json();

      if (!res.ok) {
        setLogLines(l => [...l, `[error] ${data.error ?? "Request failed"}`]);
      } else {
        setLogLines(l => [...l, "[system] Pipeline triggered — polling for status…"]);

        // Poll /api/admin/stats every 5s for 3 minutes
        let polls = 0;
        const iv = setInterval(async () => {
          polls++;
          const r = await fetch("/api/admin/stats").then(r => r.json());
          if (r?.scraper?.[0]) {
            const run = r.scraper[0];
            setLogLines(l => [
              ...l,
              `[poll ${polls}] Status: ${run.status} | Created: ${run.created} | Updated: ${run.updated} | Errors: ${run.errors}`,
            ]);
            if (run.status === "success" || run.status === "failed") {
              clearInterval(iv);
              setRunning(false);
              setRuns(prev => [run, ...prev.slice(0, 9)]);
              setLogLines(l => [...l, `[system] Run complete in ${fmtDur(run.durationMs)}`]);
            }
          }
          if (polls >= 36) { // 3 minutes max
            clearInterval(iv);
            setRunning(false);
          }
        }, 5000);
      }
    } catch (err) {
      setLogLines(l => [...l, `[error] ${err}`]);
      setRunning(false);
    }
  }, [running]);

  const triggerStatusRecompute = useCallback(async () => {
    setLogLines(["[system] Recomputing hackathon statuses…"]);
    try {
      const res  = await fetch("/api/scraper/trigger", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ action:"recompute-statuses" }),
      });
      const data = await res.json();
      setLogLines(l => [...l, `[system] Done — ${data.updated ?? 0} statuses updated`]);
    } catch (err) {
      setLogLines(l => [...l, `[error] ${err}`]);
    }
  }, []);

  const C = { void:"#050508", srf:"#0A0B12", srf2:"#0F1018", bdr:"#1C1E2E", laser:"#00D4FF", t1:"#F0F4FF", t2:"#6B7A99", t3:"#3D4466", ok:"#00E676", warn:"#FF6B35" };

  return (
    <div style={{ padding:"28px 32px", maxWidth:1100, margin:"0 auto" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:28 }}>
        <div>
          <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, color:C.t1, margin:0 }}>Scraper Control</h1>
          <p style={{ fontSize:13, color:C.t2, marginTop:4 }}>Manage the data pipeline. Last run: {runs[0] ? fmtTs(runs[0].startedAt) : "Never"}</p>
        </div>
        <div style={{ display:"flex", gap:10 }}>
          <button onClick={triggerStatusRecompute} disabled={running}
            style={{ display:"flex", alignItems:"center", gap:6, padding:"9px 18px", background:"transparent", border:`1px solid ${C.bdr}`, borderRadius:6, color:C.t2, fontSize:13, fontWeight:600, cursor:"pointer" }}>
            <RefreshCw size={13}/> Recompute Statuses
          </button>
          <button onClick={triggerPipeline} disabled={running}
            style={{ display:"flex", alignItems:"center", gap:7, padding:"9px 20px", background: running ? "rgba(0,212,255,0.06)" : "rgba(0,212,255,0.12)", border:`1px solid ${running ? "rgba(0,212,255,0.2)" : "rgba(0,212,255,0.5)"}`, borderRadius:6, color: running ? C.t3 : C.laser, fontSize:14, fontWeight:700, cursor: running ? "not-allowed" : "pointer", fontFamily:"'Space Grotesk',sans-serif" }}>
            {running
              ? <><RefreshCw size={14} style={{ animation:"spin 1s linear infinite" }}/> Running…</>
              : <><Play size={14}/> Trigger Full Sync</>
            }
          </button>
        </div>
      </div>

      {/* Service health */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 }}>
        {[
          { label:"Meilisearch", ok:meilisearchHealthy },
          { label:"Scraper Service", ok:true },
          { label:"Redis Cache", ok:true },
          { label:"Database", ok:true },
        ].map(({ label, ok }) => (
          <div key={label} style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, padding:"14px 16px", display:"flex", alignItems:"center", gap:10 }}>
            {ok ? <Wifi size={16} style={{ color:C.ok }}/> : <WifiOff size={16} style={{ color:C.warn }}/>}
            <div>
              <div style={{ fontSize:13, fontWeight:600, color:C.t1 }}>{label}</div>
              <div style={{ fontSize:11, color: ok ? C.ok : C.warn }}>{ok ? "Healthy" : "Degraded"}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:20 }}>
        {/* Source breakdown */}
        <div style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, padding:"20px" }}>
          <div style={{ fontSize:13, fontWeight:700, color:C.t1, marginBottom:16, fontFamily:"'Space Grotesk',sans-serif" }}>Records by Source</div>
          {sourceCounts.map(({ dataSource, _count }) => (
            <div key={dataSource} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
              <div style={{ width:28, height:28, background:"#0F1018", border:`1px solid ${C.bdr}`, borderRadius:5, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:800, color:C.laser, flexShrink:0 }}>
                {SOURCE_ICONS[dataSource] ?? "?"}
              </div>
              <span style={{ fontSize:13, color:C.t1, flex:1 }}>{dataSource}</span>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <div style={{ width:Math.round((_count._all / Math.max(...sourceCounts.map(s => s._count._all))) * 80), height:4, background:C.laser, borderRadius:2, opacity:0.5 }}/>
                <span style={{ fontSize:12, color:C.t2, fontFamily:"'JetBrains Mono',monospace", minWidth:30, textAlign:"right" }}>{_count._all}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Recent runs */}
        <div style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, padding:"20px" }}>
          <div style={{ fontSize:13, fontWeight:700, color:C.t1, marginBottom:16, fontFamily:"'Space Grotesk',sans-serif" }}>Recent Pipeline Runs</div>
          {runs.slice(0, 5).map(run => {
            const sc = run.status === "success" ? C.ok : run.status === "partial" ? C.warn : "#FF4444";
            return (
              <div key={run.id} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
                {run.status === "success" ? <CheckCircle size={13} style={{ color:sc }}/> : <AlertTriangle size={13} style={{ color:sc }}/>}
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:12, color:C.t1, fontFamily:"'JetBrains Mono',monospace" }}>{fmtTs(run.startedAt)}</div>
                  <div style={{ fontSize:11, color:C.t3 }}>+{run.created} new · ↑{run.updated} upd · {run.errors} err · {fmtDur(run.durationMs)}</div>
                </div>
                <span style={{ fontSize:10, fontWeight:600, color:sc, letterSpacing:"0.06em" }}>{run.status.toUpperCase()}</span>
              </div>
            );
          })}
          {runs.length === 0 && <div style={{ fontSize:13, color:C.t3, textAlign:"center", padding:"16px 0" }}>No runs recorded yet</div>}
        </div>
      </div>

      {/* Live log */}
      <div>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
          <Terminal size={14} style={{ color:C.laser }}/>
          <span style={{ fontSize:13, fontWeight:700, color:C.t1, fontFamily:"'Space Grotesk',sans-serif" }}>Pipeline Log</span>
          {running && <span style={{ fontSize:11, color:C.ok, display:"flex", alignItems:"center", gap:4 }}>
            <span style={{ width:6, height:6, borderRadius:"50%", background:C.ok, display:"inline-block" }}/> LIVE
          </span>}
        </div>
        <div ref={logRef} style={{ background:"#020305", border:`1px solid ${C.bdr}`, borderRadius:6, padding:"14px 16px", height:220, overflowY:"auto", fontFamily:"'JetBrains Mono',monospace", fontSize:12 }}>
          {logLines.length === 0
            ? <span style={{ color:C.t3 }}>No log output yet. Trigger a run to see live output.</span>
            : logLines.map((line, i) => {
                const col = line.includes("[error]") ? "#FF4444" : line.includes("complete") || line.includes("Done") ? C.ok : line.includes("warn") ? C.warn : C.t2;
                return <div key={i} style={{ color:col, lineHeight:1.7 }}>{line}</div>;
              })
          }
          {running && <span style={{ color:C.laser }}>▋</span>}
        </div>
      </div>

      <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
    </div>
  );
}
