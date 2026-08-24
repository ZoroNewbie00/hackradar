// app/icon.tsx
// Generates the browser-tab favicon on the fly from the same radar mark used
// in the navbar logo, so there's no static asset to keep in sync. Covers the
// favicon; the PWA manifest's home-screen icons still need real PNGs (see the
// note in app/manifest.ts) since that spec requires static files.
// ═══════════════════════════════════════════════════════════════

import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

// Edge runtime, not Node: next/og's Node build resolves a font path through
// fileURLToPath, which throws "Invalid URL" on Windows and fails the build at
// import time. The edge build has no such path resolution.
export const runtime = "edge";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#050508",
          borderRadius: 6,
        }}
      >
        <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="12" stroke="#00D4FF" strokeWidth="1.5" strokeOpacity="0.5" />
          <circle cx="14" cy="14" r="7" stroke="#00D4FF" strokeWidth="1.5" strokeOpacity="0.75" />
          <circle cx="14" cy="14" r="2.5" fill="#00D4FF" />
          <line x1="14" y1="14" x2="22" y2="6" stroke="#00D4FF" strokeWidth="1.5" />
          <circle cx="22" cy="6" r="1.75" fill="#00D4FF" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
