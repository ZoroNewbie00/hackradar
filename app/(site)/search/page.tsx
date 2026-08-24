import type { Metadata }  from "next";
import { SearchPageClient } from "@/components/pages/SearchPageClient";

export function generateMetadata(
  { searchParams }: { searchParams: { q?: string } }
): Metadata {
  const q = searchParams.q ?? "";
  return {
    title:       q ? `"${q}" · Search · HackRadar` : "Search · HackRadar",
    description: q ? `Search results for "${q}" — hackathons across Mumbai & Pune.` : "Search all hackathons, ideathons, and competitions on HackRadar.",
    robots:      { index: false },
  };
}

export default function SearchPage() {
  return <SearchPageClient />;
}
