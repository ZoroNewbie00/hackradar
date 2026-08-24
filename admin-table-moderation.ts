// ════════════════════════════════════════════════════════════════
// FILE: components/admin/HackathonTable.tsx
// Full CRUD data table for /admin/hackathons
// ════════════════════════════════════════════════════════════════

"use client";

import { useState, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { Search, Star, Edit3, Trash2, CheckCircle, ExternalLink, Plus, X } from "lucide-react";
import { GENRE_COLORS, STATUS_COLORS, CITY_LABELS, GENRE_LABELS, STATUS_LABELS } from "@/lib/utils";

interface HackathonRow {
  id:              string;
  slug:            string;
  title:           string;
  genre:           string;
  city:            string;
  status:          string;
  registrationFee: number;
  prizePot:        string | null;
  isVerified:      boolean;
  isFeatured:      boolean;
  dataSource:      string;
  createdAt:       Date | string;
  lastSyncedAt:    Date | string | null;
}

const C = { void:"#050508", srf:"#0A0B12", srf2:"#0F1018", bdr:"#1C1E2E", laser:"#00D4FF", t1:"#F0F4FF", t2:"#6B7A99", t3:"#3D4466", ok:"#00E676", warn:"#FF6B35" };

function Pill({ text, color }: { text: string; color: string }) {
  return (
    <span style={{ display:"inline-flex", alignItems:"center", padding:"2px 8px", background:`${color}18`, border:`1px solid ${color}44`, borderRadius:4, fontSize:11, color, fontWeight:600, letterSpacing:"0.03em", whiteSpace:"nowrap" }}>
      {text}
    </span>
  );
}

export function HackathonTable({ initialData }: { initialData: HackathonRow[] }) {
  const [rows,       setRows]       = useState<HackathonRow[]>(initialData);
  const [search,     setSearch]     = useState("");
  const [genreFilter,setGenreFilter]= useState<string>("");
  const [busyId,     setBusyId]     = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => rows.filter(r => {
    if (genreFilter && r.genre !== genreFilter) return false;
    if (search && !r.title.toLowerCase().includes(search.toLowerCase()) && !r.genre.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [rows, search, genreFilter]);

  const toggleFeatured = useCallback(async (row: HackathonRow) => {
    setBusyId(row.id);
    const optimistic = !row.isFeatured;
    setRows(rs => rs.map(r => r.id === row.id ? { ...r, isFeatured: optimistic } : r));
    try {
      const res = await fetch(`/api/hackathons/${row.id}`, {
        method:  "PATCH",
        headers: { "Content-Type":"application/json" },
        body:    JSON.stringify({ isFeatured: optimistic }),
      });
      if (!res.ok) throw new Error();
      toast.success(optimistic ? "Marked as featured" : "Removed from featured");
    } catch {
      setRows(rs => rs.map(r => r.id === row.id ? { ...r, isFeatured: row.isFeatured } : r));
      toast.error("Failed to update — try again");
    } finally {
      setBusyId(null);
    }
  }, []);

  const toggleVerified = useCallback(async (row: HackathonRow) => {
    setBusyId(row.id);
    const optimistic = !row.isVerified;
    setRows(rs => rs.map(r => r.id === row.id ? { ...r, isVerified: optimistic } : r));
    try {
      const res = await fetch(`/api/hackathons/${row.id}`, {
        method:  "PATCH",
        headers: { "Content-Type":"application/json" },
        body:    JSON.stringify({ isVerified: optimistic }),
      });
      if (!res.ok) throw new Error();
      toast.success(optimistic ? "Verified" : "Marked unverified");
    } catch {
      setRows(rs => rs.map(r => r.id === row.id ? { ...r, isVerified: row.isVerified } : r));
      toast.error("Failed to update");
    } finally {
      setBusyId(null);
    }
  }, []);

  const deleteRow = useCallback(async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/hackathons/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setRows(rs => rs.filter(r => r.id !== id));
      toast.success("Hackathon deleted");
    } catch {
      toast.error("Failed to delete");
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  }, []);

  return (
    <div style={{ padding:"28px 32px", maxWidth:1200, margin:"0 auto" }}>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24 }}>
        <div>
          <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, color:C.t1, margin:0 }}>
            All Hackathons <span style={{ fontSize:14, color:C.t3, fontWeight:400 }}>({filtered.length})</span>
          </h1>
        </div>
        <a href="/submit" target="_blank" rel="noopener noreferrer"
          style={{ display:"flex", alignItems:"center", gap:6, padding:"9px 18px", background:"rgba(0,212,255,0.1)", border:"1px solid rgba(0,212,255,0.4)", borderRadius:6, color:C.laser, fontSize:13, fontWeight:700, textDecoration:"none" }}>
          <Plus size={14}/> Add Manually
        </a>
      </div>

      {/* Filters */}
      <div style={{ display:"flex", gap:10, marginBottom:16 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:6, padding:"8px 14px", flex:1 }}>
          <Search size={14} style={{ color:C.t3 }}/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title or genre…"
            style={{ flex:1, background:"transparent", border:"none", outline:"none", color:C.t1, fontSize:13, fontFamily:"inherit" }}/>
        </div>
        <select value={genreFilter} onChange={e => setGenreFilter(e.target.value)}
          style={{ padding:"8px 14px", background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:6, color:C.t2, fontSize:13, cursor:"pointer" }}>
          <option value="">All Genres</option>
          {Object.entries(GENRE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, overflow:"hidden" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 130px 120px 140px 80px 100px 140px", padding:"10px 18px", borderBottom:`1px solid ${C.bdr}`, background:C.srf2 }}>
          {["Title","Genre","City","Status","Fee","Prize","Actions"].map(h => (
            <span key={h} style={{ fontSize:11, color:C.t3, letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:600 }}>{h}</span>
          ))}
        </div>

        {filtered.length === 0 && (
          <div style={{ padding:"40px 20px", textAlign:"center", color:C.t3, fontSize:13 }}>No hackathons match your filters.</div>
        )}

        {filtered.map((row, i) => (
          <div key={row.id} style={{ display:"grid", gridTemplateColumns:"1fr 130px 120px 140px 80px 100px 140px", padding:"12px 18px", borderBottom: i < filtered.length - 1 ? "1px solid rgba(28,30,46,0.4)" : "none", alignItems:"center", opacity: busyId === row.id ? 0.5 : 1, transition:"opacity 0.15s" }}>
            <div style={{ minWidth:0 }}>
              <div style={{ fontSize:13, fontWeight:600, color:C.t1, display:"flex", alignItems:"center", gap:6, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                {row.title}
                {row.isVerified && <CheckCircle size={11} style={{ color:C.ok, flexShrink:0 }}/>}
              </div>
              <div style={{ fontSize:11, color:C.t3 }}>{row.dataSource}</div>
            </div>
            <Pill text={GENRE_LABELS[row.genre] ?? row.genre} color={GENRE_COLORS[row.genre] ?? C.t2}/>
            <span style={{ fontSize:12, color:C.t2 }}>{CITY_LABELS[row.city] ?? row.city}</span>
            <Pill text={STATUS_LABELS[row.status] ?? row.status} color={STATUS_COLORS[row.status] ?? C.t2}/>
            <span style={{ fontSize:12, color: row.registrationFee === 0 ? C.ok : C.t2 }}>{row.registrationFee === 0 ? "Free" : `₹${row.registrationFee}`}</span>
            <span style={{ fontSize:12, color:"#F59E0B", fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{row.prizePot ?? "—"}</span>

            <div style={{ display:"flex", gap:5 }}>
              <button onClick={() => toggleFeatured(row)} disabled={busyId === row.id} title={row.isFeatured ? "Unfeature" : "Feature"}
                style={{ padding:"5px 7px", background: row.isFeatured ? "rgba(245,158,11,0.1)" : "transparent", border:`1px solid ${row.isFeatured ? "#F59E0B44" : C.bdr}`, borderRadius:4, color: row.isFeatured ? "#F59E0B" : C.t3, cursor:"pointer" }}>
                <Star size={12} fill={row.isFeatured ? "#F59E0B" : "none"}/>
              </button>
              <button onClick={() => toggleVerified(row)} disabled={busyId === row.id} title={row.isVerified ? "Unverify" : "Verify"}
                style={{ padding:"5px 7px", background: row.isVerified ? "rgba(0,230,118,0.1)" : "transparent", border:`1px solid ${row.isVerified ? "#00E67644" : C.bdr}`, borderRadius:4, color: row.isVerified ? C.ok : C.t3, cursor:"pointer" }}>
                <CheckCircle size={12}/>
              </button>
              <a href={`/hackathons/${row.slug}`} target="_blank" rel="noopener noreferrer" title="View live"
                style={{ padding:"5px 7px", background:"transparent", border:`1px solid ${C.bdr}`, borderRadius:4, color:C.t3, display:"flex" }}>
                <ExternalLink size={12}/>
              </a>
              {confirmDeleteId === row.id ? (
                <>
                  <button onClick={() => deleteRow(row.id)} title="Confirm delete"
                    style={{ padding:"5px 7px", background:"rgba(255,68,68,0.15)", border:"1px solid rgba(255,68,68,0.5)", borderRadius:4, color:"#FF4444", cursor:"pointer" }}>
                    <CheckCircle size={12}/>
                  </button>
                  <button onClick={() => setConfirmDeleteId(null)} title="Cancel"
                    style={{ padding:"5px 7px", background:"transparent", border:`1px solid ${C.bdr}`, borderRadius:4, color:C.t3, cursor:"pointer" }}>
                    <X size={12}/>
                  </button>
                </>
              ) : (
                <button onClick={() => setConfirmDeleteId(row.id)} title="Delete"
                  style={{ padding:"5px 7px", background:"rgba(255,68,68,0.05)", border:"1px solid rgba(255,68,68,0.2)", borderRadius:4, color:"#FF4444", cursor:"pointer" }}>
                  <Trash2 size={12}/>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


// ════════════════════════════════════════════════════════════════
// FILE: components/admin/ModerationQueue.tsx
// Review queue for unverified Instagram/Google-sourced entries
// ════════════════════════════════════════════════════════════════

"use client";

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { CheckCircle, XCircle, ExternalLink, Clock } from "lucide-react";
import { CITY_LABELS, formatRelativeTime, formatFullDate } from "@/lib/utils";

interface PendingHackathon {
  id:                string;
  slug:              string;
  title:             string;
  organizer:         string;
  city:              string;
  genre:             string;
  status:            string;
  dataSource:        string;
  registrationUrl:   string;
  shortDescription:  string;
  registrationClose: Date | string;
  createdAt:         Date | string;
}

const C = { void:"#050508", srf:"#0A0B12", bdr:"#1C1E2E", laser:"#00D4FF", t1:"#F0F4FF", t2:"#6B7A99", t3:"#3D4466", ok:"#00E676", warn:"#FF6B35" };

const SOURCE_COLORS: Record<string,string> = {
  INSTAGRAM: "#FF6B9D", GOOGLE: "#4299E1", MLH: "#7B2FBE", MANUAL: "#6B7A99",
};

export function ModerationQueue({ initialPending }: { initialPending: PendingHackathon[] }) {
  const [queue, setQueue] = useState<PendingHackathon[]>(initialPending);
  const [busyId, setBusyId] = useState<string | null>(null);

  const verify = useCallback(async (item: PendingHackathon) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/hackathons/${item.id}`, {
        method:  "PATCH",
        headers: { "Content-Type":"application/json" },
        body:    JSON.stringify({ isVerified: true }),
      });
      if (!res.ok) throw new Error();
      setQueue(q => q.filter(x => x.id !== item.id));
      toast.success(`"${item.title}" verified and published`);
    } catch {
      toast.error("Failed to verify — try again");
    } finally {
      setBusyId(null);
    }
  }, []);

  const reject = useCallback(async (item: PendingHackathon) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/hackathons/${item.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setQueue(q => q.filter(x => x.id !== item.id));
      toast.success(`"${item.title}" rejected and removed`);
    } catch {
      toast.error("Failed to reject — try again");
    } finally {
      setBusyId(null);
    }
  }, []);

  return (
    <div style={{ padding:"28px 32px", maxWidth:900, margin:"0 auto" }}>
      <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:22, fontWeight:700, color:C.t1, margin:"0 0 8px" }}>
        Moderation Queue
      </h1>
      <p style={{ fontSize:13, color:C.t2, marginBottom:28 }}>
        {queue.length} entries pulled from Instagram and Google awaiting review.
      </p>

      {queue.length === 0 ? (
        <div style={{ textAlign:"center", padding:"70px 24px", color:C.t3 }}>
          <CheckCircle size={40} style={{ marginBottom:14, opacity:0.4 }}/>
          <p style={{ fontSize:16, color:C.t2 }}>Queue clear — all entries reviewed.</p>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {queue.map(item => {
            const sourceColor = SOURCE_COLORS[item.dataSource] ?? C.t2;
            const isBusy = busyId === item.id;

            return (
              <div key={item.id} style={{ background:C.srf, border:`1px solid ${C.bdr}`, borderRadius:8, padding:"18px 22px", opacity: isBusy ? 0.5 : 1, transition:"opacity 0.15s" }}>
                <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:16, marginBottom:14 }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8, flexWrap:"wrap" }}>
                      <span style={{ padding:"2px 8px", background:`${sourceColor}18`, border:`1px solid ${sourceColor}44`, borderRadius:4, fontSize:11, color:sourceColor, fontWeight:600 }}>
                        {item.dataSource}
                      </span>
                      <span style={{ padding:"2px 8px", background:"rgba(107,122,153,0.1)", border:"1px solid rgba(107,122,153,0.3)", borderRadius:4, fontSize:11, color:C.t2 }}>
                        {CITY_LABELS[item.city] ?? item.city}
                      </span>
                      <span style={{ display:"flex", alignItems:"center", gap:4, fontSize:11, color:C.t3 }}>
                        <Clock size={10}/> {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:16, fontWeight:700, color:C.t1, marginBottom:4 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize:12, color:C.t2, marginBottom:8 }}>by {item.organizer}</div>
                    <p style={{ fontSize:12, color:C.t3, lineHeight:1.6, margin:0, maxHeight:"3.2em", overflow:"hidden", textOverflow:"ellipsis" }}>
                      {item.shortDescription}
                    </p>
                  </div>
                </div>

                <div style={{ display:"flex", gap:8, paddingTop:12, borderTop:`1px solid ${C.bdr}`, alignItems:"center", flexWrap:"wrap" }}>
                  <button onClick={() => verify(item)} disabled={isBusy}
                    style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 16px", background:"rgba(0,230,118,0.12)", border:"1px solid rgba(0,230,118,0.4)", borderRadius:5, color:C.ok, fontSize:13, fontWeight:600, cursor: isBusy ? "not-allowed" : "pointer" }}>
                    <CheckCircle size={13}/> Verify &amp; Publish
                  </button>
                  <button onClick={() => reject(item)} disabled={isBusy}
                    style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 16px", background:"rgba(255,68,68,0.1)", border:"1px solid rgba(255,68,68,0.3)", borderRadius:5, color:"#FF4444", fontSize:13, fontWeight:600, cursor: isBusy ? "not-allowed" : "pointer" }}>
                    <XCircle size={13}/> Reject
                  </button>
                  <a href={item.registrationUrl} target="_blank" rel="noopener noreferrer"
                    style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"7px 14px", background:"transparent", border:`1px solid ${C.bdr}`, borderRadius:5, color:C.t2, fontSize:12, textDecoration:"none" }}>
                    <ExternalLink size={12}/> Source
                  </a>
                  <span style={{ marginLeft:"auto", fontSize:11, color:C.t3 }}>
                    Closes {formatFullDate(item.registrationClose)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
