// app/(site)/hackathons/[slug]/opengraph-image.tsx
// Dynamically-generated, on-brand share card for every hackathon that doesn't
// have a good scraped cover image (most of them — scraped cover quality
// varies a lot). Falls back automatically: page.tsx's generateMetadata only
// sets openGraph.images explicitly when hack.coverImage exists, so Next.js
// uses this file for everything else. See the note in page.tsx.patch.md.
// ═══════════════════════════════════════════════════════════════

import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs"; // needs Prisma, so not edge
export const alt = "HackRadar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GENRE_COLORS: Record<string, string> = {
  HACKATHON: "#00D4FF",
  IDEATHON: "#7B2FBE",
  CASE_STUDY: "#F59E0B",
  DATATHON: "#00E676",
  DESIGN_SPRINT: "#FF6B9D",
  BUILD_SPRINT: "#FF6B35",
  CODING_CONTEST: "#4299E1",
  OPEN_INNOVATION: "#38B2AC",
};

const GENRE_LABELS: Record<string, string> = {
  HACKATHON: "Hackathon",
  IDEATHON: "Ideathon",
  CASE_STUDY: "Case Study",
  DATATHON: "Datathon",
  DESIGN_SPRINT: "Design Sprint",
  BUILD_SPRINT: "Build Sprint",
  CODING_CONTEST: "Coding Contest",
  OPEN_INNOVATION: "Open Innovation",
};

const CITY_LABELS: Record<string, string> = {
  MUMBAI: "Mumbai",
  NAVI_MUMBAI: "Navi Mumbai",
  PUNE: "Pune",
  DELHI: "Delhi",
  NATIONAL: "Pan-India",
  OTHER: "",
};

export default async function Image({ params }: { params: { slug: string } }) {
  const hack = await prisma.hackathon.findUnique({
    where: { slug: params.slug },
    select: { title: true, organizer: true, genre: true, city: true, prizePot: true, registrationClose: true },
  });

  const color = hack ? GENRE_COLORS[hack.genre] ?? "#00D4FF" : "#00D4FF";
  const closing = hack
    ? new Date(hack.registrationClose).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#050508",
          padding: 64,
          position: "relative",
        }}
      >
        {/* Corner glow accents */}
        <div style={{ position: "absolute", top: -120, right: -120, width: 400, height: 400, borderRadius: 400, background: `${color}22`, display: "flex" }} />
        <div style={{ position: "absolute", bottom: -160, left: -100, width: 360, height: 360, borderRadius: 360, background: "#7B2FBE18", display: "flex" }} />

        {/* Brand mark */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", width: 44, height: 44, borderRadius: 10, border: `2px solid ${color}`, alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", width: 14, height: 14, borderRadius: 14, background: color }} />
          </div>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: "#F0F4FF", letterSpacing: -1 }}>
            Hack<span style={{ color }}>Radar</span>
          </div>
        </div>

        {/* Main content */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 1000 }}>
          {hack && (
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                padding: "8px 20px",
                borderRadius: 30,
                background: `${color}20`,
                border: `2px solid ${color}66`,
                color,
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              {GENRE_LABELS[hack.genre] ?? hack.genre}
            </div>
          )}
          <div style={{ display: "flex", fontSize: 58, fontWeight: 800, color: "#F0F4FF", lineHeight: 1.1, letterSpacing: -1.5 }}>
            {hack ? hack.title : "HackRadar"}
          </div>
          {hack && (
            <div style={{ display: "flex", fontSize: 26, color: "#6B7A99" }}>
              by {hack.organizer} · {CITY_LABELS[hack.city] ?? hack.city}
            </div>
          )}
        </div>

        {/* Footer stats row */}
        <div style={{ display: "flex", gap: 48, borderTop: "2px solid #1C1E2E", paddingTop: 32 }}>
          {hack?.prizePot && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", fontSize: 16, color: "#3D4466", textTransform: "uppercase", letterSpacing: 2 }}>Prize Pool</div>
              <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: "#00D4FF" }}>{hack.prizePot}</div>
            </div>
          )}
          {closing && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", fontSize: 16, color: "#3D4466", textTransform: "uppercase", letterSpacing: 2 }}>Registration Closes</div>
              <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: "#F0F4FF" }}>{closing}</div>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginLeft: "auto" }}>
            <div style={{ display: "flex", fontSize: 16, color: "#3D4466", textTransform: "uppercase", letterSpacing: 2 }}>hackradar.in</div>
            <div style={{ display: "flex", fontSize: 20, color: "#6B7A99" }}>Mumbai &amp; Pune's hackathon feed</div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
