// app/not-found.tsx
// App-wide 404 — shown for any unmatched route, including bad hackathon
// slugs that previously only got an inline "not found" message inside
// DetailPageClient (which only covers /hackathons/[slug], not the rest of
// the app — /colleges/bad-slug, typos, etc. had no styled 404 at all before).
// ═══════════════════════════════════════════════════════════════

import { LaserButton } from "@/components/ui/LaserButton";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "calc(100vh - 60px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "40px 24px",
        position: "relative",
        zIndex: 1,
      }}
    >
      {/* Radar rings, purely decorative */}
      <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true" style={{ marginBottom: 8, opacity: 0.7 }}>
        <circle cx="110" cy="110" r="100" stroke="#1C1E2E" strokeWidth="1" fill="none" />
        <circle cx="110" cy="110" r="72" stroke="#1C1E2E" strokeWidth="1" fill="none" />
        <circle cx="110" cy="110" r="44" stroke="#00D4FF" strokeWidth="1.5" strokeOpacity="0.5" fill="none" />
        <line x1="110" y1="110" x2="184" y2="60" stroke="#00D4FF" strokeWidth="2" strokeOpacity="0.8" />
        <circle cx="184" cy="60" r="4" fill="#00D4FF" />
      </svg>

      <div style={{ fontFamily: "var(--font-mono,'JetBrains Mono',monospace)", fontSize: 13, letterSpacing: "0.25em", color: "#00D4FF", textTransform: "uppercase", marginBottom: 12 }}>
        No signal
      </div>
      <h1 style={{ fontFamily: "var(--font-display,'Space Grotesk',sans-serif)", fontSize: "clamp(32px,5vw,52px)", fontWeight: 800, color: "#F0F4FF", margin: "0 0 16px" }}>
        Nothing on the radar here.
      </h1>
      <p style={{ fontSize: 15, color: "#6B7A99", maxWidth: 440, margin: "0 0 32px", lineHeight: 1.7 }}>
        This page doesn't exist, or the event may have been removed. Let's get you back to something real.
      </p>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
        <LaserButton href="/hackathons">Browse All Events</LaserButton>
        <LaserButton secondary href="/">
          Back to Home
        </LaserButton>
      </div>
    </div>
  );
}
