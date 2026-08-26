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
          {field("Organiser / College *",   "organizer",       "text", "Sardar Patel Institute of Technology")}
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
