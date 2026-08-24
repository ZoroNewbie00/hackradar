// ═══════════════════════════════════════════════════════════════
// tsconfig.json  — Main Next.js app
// ═══════════════════════════════════════════════════════════════

{
  "compilerOptions": {
    "target":                    "ES2022",
    "lib":                       ["dom", "dom.iterable", "ES2022"],
    "allowJs":                   false,
    "skipLibCheck":              true,
    "strict":                    true,
    "noEmit":                    true,
    "esModuleInterop":           true,
    "module":                    "ESNext",
    "moduleResolution":          "bundler",
    "resolveJsonModule":         true,
    "isolatedModules":           true,
    "jsx":                       "preserve",
    "incremental":               true,
    "noUncheckedIndexedAccess":  true,
    "noImplicitOverride":        true,
    "exactOptionalPropertyTypes":true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts"
  ],
  "exclude": [
    "node_modules",
    "scraper-service",
    "scripts"
  ]
}


// ═══════════════════════════════════════════════════════════════
// .gitignore
// ═══════════════════════════════════════════════════════════════

# Dependencies
node_modules/
.pnp
.pnp.js

# Build output
.next/
out/
dist/
build/

# Environment files — NEVER commit these
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
.env.production

# Keep .env.example in version control
!.env.example

# Prisma
prisma/migrations/*.sql
# Keep migrations in VCS for collaboration:
# !prisma/migrations/

# Test output
coverage/
playwright-report/
test-results/
.playwright/

# OS files
.DS_Store
Thumbs.db
*.swp
*.swo

# Editor
.vscode/
.idea/
*.code-workspace

# Logs
*.log
logs/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Vercel
.vercel

# Turbo
.turbo

# Docker volumes (local only)
postgres_data/
redis_data/
meilisearch_data/

# TypeScript build info
*.tsbuildinfo
next-env.d.ts

# Misc
*.pem
.cache/


// ═══════════════════════════════════════════════════════════════
// scripts/reindex-meilisearch.ts
// Rebuilds the Meilisearch index from scratch using current DB data.
// Use when: switching Meilisearch instances, index corruption,
// or after bulk data changes that bypassed the normal pipeline.
//
// Usage:
//   npx ts-node scripts/reindex-meilisearch.ts
//   npx ts-node scripts/reindex-meilisearch.ts --dry-run
// ═══════════════════════════════════════════════════════════════

import { PrismaClient } from "@prisma/client";
import { MeiliSearch  } from "meilisearch";

const prisma = new PrismaClient();
const meili  = new MeiliSearch({
  host:   process.env.MEILISEARCH_HOST   ?? "http://localhost:7700",
  apiKey: process.env.MEILISEARCH_API_KEY ?? "masterKey",
});

const DRY_RUN  = process.argv.includes("--dry-run");
const BATCH    = 100; // records per Meilisearch batch

async function reindex() {
  console.log(`🔄 HackRadar Meilisearch Re-index${DRY_RUN ? " (DRY RUN)" : ""}`);
  console.log(`   Host: ${process.env.MEILISEARCH_HOST ?? "http://localhost:7700"}`);

  const index = meili.index("hackathons");

  // 1. Delete all existing documents
  if (!DRY_RUN) {
    console.log("\n🗑  Clearing existing index…");
    await index.deleteAllDocuments();
    // Wait for deletion to complete
    await new Promise(r => setTimeout(r, 2000));
  }

  // 2. Count total records
  const total = await prisma.hackathon.count({
    where: { status: { notIn: ["CANCELLED"] } },
  });
  console.log(`\n📊 ${total} hackathons to index`);

  // 3. Fetch and index in batches
  let indexed = 0;
  let cursor:  string | undefined;

  while (true) {
    const batch = await prisma.hackathon.findMany({
      where:   { status: { notIn: ["CANCELLED"] } },
      select: {
        id:true, slug:true, title:true, shortDescription:true,
        organizer:true, genre:true, subGenre:true, city:true,
        locationType:true, status:true, tags:true,
        registrationFee:true, prizeAmount:true, prizePot:true,
        registrationClose:true, eventStartDate:true,
        isFeatured:true, isVerified:true,
        latitude:true, longitude:true,
        createdAt:true,
      },
      orderBy: { createdAt: "asc" },
      take:    BATCH,
      ...(cursor ? { skip:1, cursor:{ id:cursor } } : {}),
    });

    if (batch.length === 0) break;

    const docs = batch.map(h => ({
      id:               h.id,
      slug:             h.slug,
      title:            h.title,
      shortDescription: h.shortDescription,
      organizer:        h.organizer,
      genre:            h.genre,
      subGenre:         h.subGenre ?? "",
      city:             h.city,
      locationType:     h.locationType,
      status:           h.status,
      tags:             h.tags,
      registrationFee:  h.registrationFee,
      prizeAmount:      h.prizeAmount ?? 0,
      prizePot:         h.prizePot ?? "",
      registrationClose:h.registrationClose.getTime(),
      eventStartDate:   h.eventStartDate.getTime(),
      isFeatured:       h.isFeatured,
      isVerified:       h.isVerified,
      createdAt:        h.createdAt.getTime(),
      ...(h.latitude && h.longitude
        ? { _geo: { lat: h.latitude, lng: h.longitude } }
        : {}),
    }));

    if (!DRY_RUN) {
      const task = await index.addDocuments(docs, { primaryKey: "id" });
      // Don't wait for indexing — fire and move on (Meili processes async)
      console.log(`  ✓ Batch ${Math.ceil(indexed / BATCH) + 1}: queued ${docs.length} docs (task ${task.taskUid})`);
    } else {
      console.log(`  [dry] Would index ${docs.length} docs (${batch[0].title} … ${batch[batch.length-1].title})`);
    }

    indexed += batch.length;
    cursor   = batch[batch.length - 1].id;

    if (batch.length < BATCH) break;
  }

  // 4. Wait for all indexing tasks to complete
  if (!DRY_RUN) {
    console.log(`\n⏳ Waiting for Meilisearch to finish indexing ${indexed} documents…`);
    await index.waitForTasks(
      Array.from({ length: Math.ceil(indexed / BATCH) }, (_, i) => i + 1)
    );
  }

  // 5. Verify
  const stats = await index.getStats();
  console.log(`\n✅ Re-index complete!`);
  console.log(`   Documents indexed: ${DRY_RUN ? "(dry run)" : stats.numberOfDocuments}`);
  console.log(`   Records processed: ${indexed}`);
}

reindex()
  .catch(err => { console.error("❌ Re-index failed:", err); process.exit(1); })
  .finally(() => prisma.$disconnect());


// ═══════════════════════════════════════════════════════════════
// components/admin/ScraperPanel.tsx
// Live scraper control panel — last runs, source health, trigger.
// Used inside /admin/scraper page.
// ═══════════════════════════════════════════════════════════════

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
  UNSTOP:"U", DEVFOLIO:"D", HACKEREARTH:"H", INSTAGRAM:"I", GOOGLE:"G", MLH:"M", MANUAL:"✎"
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


// ═══════════════════════════════════════════════════════════════
// app/(site)/submit/page.tsx
// Community event submission — sends to moderation queue.
// ═══════════════════════════════════════════════════════════════

"use client";

import { useState }     from "react";
import { toast }        from "sonner";
import { Send, Info }   from "lucide-react";
import { LaserButton }  from "@/components/ui/LaserButton";
import { GlowCard }     from "@/components/ui/GlowCard";

const GENRES = [
  "HACKATHON","IDEATHON","CASE_STUDY","DATATHON",
  "DESIGN_SPRINT","BUILD_SPRINT","CODING_CONTEST","OPEN_INNOVATION",
] as const;

const CITIES = [
  { val:"MUMBAI",    label:"South Mumbai"    },
  { val:"MUMBAI", label:"Mumbai Suburban"  },
  { val:"NAVI_MUMBAI",     label:"Navi Mumbai"      },
  { val:"PUNE",            label:"Pune"             },
  { val:"OTHER",           label:"Other"            },
] as const;

const inp: React.CSSProperties = {
  width:"100%", padding:"10px 14px",
  background:"#050508", border:"1px solid #1C1E2E", borderRadius:6,
  color:"#F0F4FF", fontSize:14, outline:"none", fontFamily:"inherit",
  transition:"border-color 0.15s",
};

export default function SubmitPage() {
  const [form,      setForm]      = useState({ title:"", organizer:"", genre:"HACKATHON", city:"MUMBAI", registrationUrl:"", eventDate:"", instagramUrl:"", notes:"" });
  const [submitting,setSubmitting] = useState(false);
  const [done,      setDone]      = useState(false);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]:v }));

  const handleSubmit = async () => {
    if (!form.title || !form.organizer || !form.registrationUrl) {
      toast.error("Title, organiser, and registration URL are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/hackathons", {
        method:  "POST",
        headers: { "Content-Type":"application/json" },
        body:    JSON.stringify({
          ...form,
          dataSource:  "MANUAL",
          isVerified:  false,
          status:      "UPCOMING",
          tags:        [],
          minTeamSize: 1,
          maxTeamSize: 4,
          soloAllowed: true,
          registrationFee: 0,
        }),
      });
      if (!res.ok) throw new Error("Submission failed");
      setDone(true);
      toast.success("Event submitted! It'll appear after review.");
    } catch (err) {
      toast.error("Submission failed. Try again or email us.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div style={{ maxWidth:560, margin:"80px auto", padding:"0 24px", textAlign:"center", position:"relative", zIndex:1 }}>
        <div style={{ fontSize:48, marginBottom:16 }}>🎯</div>
        <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:28, fontWeight:800, color:"#F0F4FF", marginBottom:12 }}>
          Submitted!
        </h1>
        <p style={{ fontSize:15, color:"#6B7A99", lineHeight:1.7, marginBottom:28 }}>
          Your event has been added to the moderation queue. Our team will review and publish it within 24 hours.
        </p>
        <LaserButton href="/hackathons">Browse All Events →</LaserButton>
      </div>
    );
  }

  const field = (label: string, key: string, type = "text", placeholder = "") => (
    <div style={{ marginBottom:18 }}>
      <label style={{ display:"block", fontSize:12, color:"#6B7A99", marginBottom:6, letterSpacing:"0.06em", textTransform:"uppercase", fontWeight:600 }}>{label}</label>
      <input type={type} value={(form as any)[key]} placeholder={placeholder} required={["title","organizer","registrationUrl"].includes(key)}
        onChange={e => set(key, e.target.value)}
        onFocus={e  => (e.target.style.borderColor = "rgba(0,212,255,0.5)")}
        onBlur={e   => (e.target.style.borderColor = "#1C1E2E")}
        style={inp}
      />
    </div>
  );

  return (
    <div style={{ maxWidth:640, margin:"0 auto", padding:"40px 24px 80px", position:"relative", zIndex:1 }}>
      <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:28, fontWeight:800, color:"#F0F4FF", margin:"0 0 8px" }}>Submit an Event</h1>
      <p style={{ fontSize:14, color:"#6B7A99", marginBottom:32 }}>Know a hackathon we're missing? Add it here — it'll go through a quick review before going live.</p>

      <div style={{ display:"flex", gap:8, padding:"12px 16px", background:"rgba(0,212,255,0.06)", border:"1px solid rgba(0,212,255,0.2)", borderRadius:8, marginBottom:28, color:"#6B7A99", fontSize:13 }}>
        <Info size={16} style={{ color:"#00D4FF", flexShrink:0, marginTop:1 }}/>
        <span>We already auto-scrape Unstop, Devfolio, and HackerEarth every 6 hours. Only submit if the event isn't listed there yet.</span>
      </div>

      <GlowCard>
        <div style={{ padding:"24px 28px" }}>
          {field("Event Title *",           "title",           "text", "HackSPIT 2026")}
          {field("Organiser / College *",   "organizer",       "text", "SP Jain Institute of Technology")}
          {field("Registration URL *",      "registrationUrl", "url",  "https://unstop.com/hackathons/...")}
          {field("Event Date",              "eventDate",       "date")}
          {field("Instagram Post URL",      "instagramUrl",    "url",  "https://instagram.com/p/...")}

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            <div style={{ marginBottom:18 }}>
              <label style={{ display:"block", fontSize:12, color:"#6B7A99", marginBottom:6, letterSpacing:"0.06em", textTransform:"uppercase", fontWeight:600 }}>Genre *</label>
              <select value={form.genre} onChange={e => set("genre", e.target.value)}
                style={{ ...inp, cursor:"pointer" }}>
                {GENRES.map(g => <option key={g} value={g}>{g.replace("_"," ")}</option>)}
              </select>
            </div>
            <div style={{ marginBottom:18 }}>
              <label style={{ display:"block", fontSize:12, color:"#6B7A99", marginBottom:6, letterSpacing:"0.06em", textTransform:"uppercase", fontWeight:600 }}>City *</label>
              <select value={form.city} onChange={e => set("city", e.target.value)}
                style={{ ...inp, cursor:"pointer" }}>
                {CITIES.map(c => <option key={c.val} value={c.val}>{c.label}</option>)}
              </select>
            </div>
          </div>

          <div style={{ marginBottom:24 }}>
            <label style={{ display:"block", fontSize:12, color:"#6B7A99", marginBottom:6, letterSpacing:"0.06em", textTransform:"uppercase", fontWeight:600 }}>Additional Notes</label>
            <textarea value={form.notes} onChange={e => set("notes", e.target.value)}
              placeholder="Prize pool, team size, registration fee, or anything else we should know…"
              rows={4}
              style={{ ...inp, resize:"vertical", lineHeight:1.6 }}
              onFocus={e  => (e.currentTarget.style.borderColor = "rgba(0,212,255,0.5)")}
              onBlur={e   => (e.currentTarget.style.borderColor = "#1C1E2E")}
            />
          </div>

          <LaserButton full onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting…" : <><Send size={14}/> Submit for Review</>}
          </LaserButton>
        </div>
      </GlowCard>
    </div>
  );
}
