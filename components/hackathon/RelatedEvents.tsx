"use client";

import Link                   from "next/link";
import { ChevronRight }       from "lucide-react";
import { useHackathons }      from "@/lib/hooks/use-hackathons";
import { StatusBadge }        from "@/components/ui/Badges";
import { PrizeBadge }         from "@/components/ui/Badges";
import { CountdownTimer }     from "@/components/ui/CountdownTimer";
import { GENRE_COLORS, formatShortDate, isRegistrationOpen } from "@/lib/utils";
import type { HackathonGenre } from "@/lib/hooks/use-hackathons";

interface RelatedEventsProps {
  currentSlug:  string;
  genre:        HackathonGenre;
  city?:        string;
  maxItems?:    number;
}

export function RelatedEvents({
  currentSlug,
  genre,
  city,
  maxItems = 4,
}: RelatedEventsProps) {
  const { data, isLoading } = useHackathons(
    {
      genres: [genre],
      ...(city ? { cities: [city as any] } : {}),
      sort:   "closing",
    },
    1,
    {
      select: d => ({
        ...d,
        data: d.data
          .filter(h => h.slug !== currentSlug && h.status !== "CLOSED" && h.status !== "CANCELLED")
          .slice(0, maxItems),
      }),
    }
  );

  const hacks = data?.data ?? [];

  if (isLoading) {
    return (
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ height:68, background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:8, opacity: 1 - i * 0.2 }}/>
        ))}
      </div>
    );
  }

  if (!hacks.length) return null;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {hacks.map(h => {
        const color = GENRE_COLORS[h.genre] ?? "#00D4FF";
        const open  = isRegistrationOpen(h.status as any);

        return (
          <Link
            key={h.id}
            href={`/hackathons/${h.slug}`}
            style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:"#0A0B12", border:"1px solid #1C1E2E", borderRadius:8, textDecoration:"none", transition:"border-color 0.2s" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = `${color}44`}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "#1C1E2E"}
          >
            {/* Genre dot */}
            <div style={{ width:8, height:8, borderRadius:"50%", background:color, flexShrink:0 }}/>

            {/* Info */}
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:13, fontWeight:600, color:"#F0F4FF", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", fontFamily:"var(--font-display,'Space Grotesk',sans-serif)" }}>
                {h.title}
              </div>
              <div style={{ fontSize:11, color:"#6B7A99", marginTop:2 }}>
                {formatShortDate(h.eventStartDate)}
                {h.prizePot && <span> · <span style={{ color:"#F59E0B" }}>{h.prizePot}</span></span>}
              </div>
              {open && (
                <div style={{ marginTop:3 }}>
                  <CountdownTimer target={h.registrationClose} compact showIcon={false}/>
                </div>
              )}
            </div>

            {/* Status + arrow */}
            <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:4, flexShrink:0 }}>
              <StatusBadge status={h.status}/>
              <ChevronRight size={12} style={{ color:"#3D4466" }} aria-hidden="true"/>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
