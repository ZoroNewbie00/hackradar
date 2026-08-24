"use client";

import { useSearchParams }       from "next/navigation";
import { useSearchHackathons }   from "@/lib/hooks/use-hackathons";
import { HackathonCard }         from "@/components/hackathon/HackathonCard";
import { useRouter }             from "next/navigation";
import { Search }                from "lucide-react";

export function SearchPageClient() {
  const router = useRouter();
  const sp     = useSearchParams();
  const q      = sp.get("q") ?? "";

  const { data: results = [], isLoading } = useSearchHackathons(q);

  return (
    <div style={{ maxWidth:1200, margin:"0 auto", padding:"40px 24px 80px", position:"relative", zIndex:1 }}>
      <h1 style={{ fontFamily:"var(--font-display,'Space Grotesk',sans-serif)", fontSize:28, fontWeight:800, color:"#F0F4FF", margin:"0 0 8px" }}>
        Search Results
      </h1>
      <p style={{ fontSize:14, color:"#6B7A99", marginBottom:32 }}>
        {isLoading
          ? "Searching…"
          : q
          ? `${results.length} result${results.length !== 1 ? "s" : ""} for "${q}"`
          : "Enter a search term above"}
      </p>

      {results.length > 0 ? (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:20 }}>
          {results.map(h => (
            <HackathonCard key={h.id} hack={h as any} onClick={() => router.push(`/hackathons/${h.slug}`)}/>
          ))}
        </div>
      ) : !isLoading && q ? (
        <div style={{ textAlign:"center", padding:"60px 24px", color:"#6B7A99" }}>
          <Search size={36} style={{ marginBottom:12, opacity:0.4 }} aria-hidden="true"/>
          <p style={{ fontSize:16 }}>No results found for "{q}"</p>
          <p style={{ fontSize:13, color:"#3D4466", marginTop:8 }}>Try a different spelling, college name, or genre.</p>
        </div>
      ) : null}
    </div>
  );
}
