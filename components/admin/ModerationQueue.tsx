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
