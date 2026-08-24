import { Suspense }        from "react";
import type { Metadata }   from "next";
import dynamic             from "next/dynamic";

export const metadata: Metadata = {
  title:       "Event Map · HackRadar",
  description: "Map view of all hackathons, ideathons, and case competitions across Mumbai & Pune.",
  alternates:  { canonical: "https://hackradar.in/map" },
};

// Map requires browser APIs — no SSR
const MapPageClient = dynamic(
  () => import("@/components/pages/MapPageClient"),
  { ssr: false, loading: () => <div style={{ height:"calc(100vh - 60px)", background:"#050508" }}/> }
);

export default function MapPage() {
  return (
    <Suspense fallback={<div style={{ height:"calc(100vh - 60px)", background:"#050508" }}/>}>
      <MapPageClient />
    </Suspense>
  );
}
