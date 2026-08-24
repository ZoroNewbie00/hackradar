import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const BASE = "https://hackradar.in";

  // Static pages
  const statics: MetadataRoute.Sitemap = [
    { url: BASE,                   lastModified: new Date(), changeFrequency: "daily",   priority: 1.0 },
    { url: `${BASE}/hackathons`,   lastModified: new Date(), changeFrequency: "hourly",  priority: 0.9 },
    { url: `${BASE}/ideathons`,    lastModified: new Date(), changeFrequency: "daily",   priority: 0.8 },
    { url: `${BASE}/case-studies`, lastModified: new Date(), changeFrequency: "daily",   priority: 0.8 },
    { url: `${BASE}/datathons`,    lastModified: new Date(), changeFrequency: "daily",   priority: 0.7 },
    { url: `${BASE}/map`,          lastModified: new Date(), changeFrequency: "daily",   priority: 0.7 },
    { url: `${BASE}/calendar`,     lastModified: new Date(), changeFrequency: "daily",   priority: 0.6 },
    { url: `${BASE}/colleges`,     lastModified: new Date(), changeFrequency: "weekly",  priority: 0.6 },
  ];

  // Dynamic hackathon pages
  const hackathons = await prisma.hackathon.findMany({
    where:   { status: { notIn: ["CANCELLED"] } },
    select:  { slug: true, updatedAt: true, status: true },
    orderBy: { updatedAt: "desc" },
  });

  const hackPages: MetadataRoute.Sitemap = hackathons.map(h => ({
    url:            `${BASE}/hackathons/${h.slug}`,
    lastModified:   h.updatedAt,
    changeFrequency:["UPCOMING","REGISTRATION_OPEN","REGISTRATION_CLOSING_SOON"].includes(h.status)
      ? "hourly"
      : "weekly",
    priority: h.status === "REGISTRATION_OPEN" ? 0.9 : 0.6,
  }));

  // College pages
  const colleges = await prisma.college.findMany({ select: { shortName: true, updatedAt: true } });
  const collegePages: MetadataRoute.Sitemap = colleges.map(c => ({
    url:            `${BASE}/colleges/${c.shortName.toLowerCase().replace(/\s+/g, "-")}`,
    lastModified:   c.updatedAt,
    changeFrequency:"weekly" as const,
    priority:       0.5,
  }));

  return [...statics, ...hackPages, ...collegePages];
}
