import { notFound }          from "next/navigation";
import type { Metadata }     from "next";
import { prisma }            from "@/lib/prisma";
import { CollegeProfileClient } from "@/components/pages/CollegeProfileClient";
import { collegeSlug }       from "@/lib/utils";

export const revalidate = 3600;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const colleges = await prisma.college.findMany({ select: { shortName: true } });
  return colleges.map(c => ({ slug: collegeSlug(c.shortName) }));
}

export async function generateMetadata(
  { params }: { params: { slug: string } }
): Promise<Metadata> {
  const college = await prisma.college.findFirst({
    where: { shortName: { equals: params.slug.replace(/-/g, " "), mode: "insensitive" } },
    select: { name: true, city: true },
  });
  if (!college) return { title: "College Not Found · HackRadar" };

  return {
    title:       `${college.name} Hackathons · HackRadar`,
    description: `All hackathons, ideathons, and case competitions organised by ${college.name}.`,
  };
}

export default async function CollegeProfilePage(
  { params }: { params: { slug: string } }
) {
  // Match slug back to shortName
  const slugDecoded = params.slug.replace(/-/g, " ");
  const college = await prisma.college.findFirst({
    where: { shortName: { equals: slugDecoded, mode: "insensitive" } },
    include: {
      _count: { select: { hackathons: true } },
      hackathons: {
        select: {
          id:true, slug:true, title:true, genre:true, status:true,
          eventStartDate:true, registrationClose:true, registrationFee:true,
          prizePot:true, registrationUrl:true, isVerified:true,
        },
        orderBy: [{ status:"asc" }, { eventStartDate:"asc" }],
      },
    },
  });

  if (!college) notFound();

  return <CollegeProfileClient college={college as any} />;
}
