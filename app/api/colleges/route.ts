import { NextRequest, NextResponse as NRE } from "next/server";
import { Ratelimit }  from "@upstash/ratelimit";
import { Redis }      from "@upstash/redis";
import { prisma }     from "@/lib/prisma";
import { z }          from "zod";

const redis   = Redis.fromEnv();
const limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(60,"1 m") });
const CACHE_KEY = "colleges:list";
const CACHE_TTL  = 3600; // 1 hour — colleges don't change often

const QuerySchema = z.object({
  city:   z.enum(["MUMBAI","MUMBAI","NAVI_MUMBAI","PUNE","OTHER"]).optional(),
  search: z.string().max(80).trim().optional(),
  withUpcoming: z.coerce.boolean().default(false),
});

export async function GET(req: NextRequest): Promise<NRE> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "anon";
  const { success } = await limiter.limit(ip);
  if (!success) return NRE.json({ error:"Rate limit exceeded" }, { status:429 });

  const params = req.nextUrl.searchParams;
  const parsed  = QuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return NRE.json({ error:"Invalid params" }, { status:400 });

  const { city, search, withUpcoming } = parsed.data;
  const cacheKey = `${CACHE_KEY}:${city ?? "all"}:${search ?? ""}:${withUpcoming}`;

  const cached = await redis.get<string>(cacheKey);
  if (cached) return NRE.json(JSON.parse(cached), { headers:{ "X-Cache":"HIT" } });

  const colleges = await prisma.college.findMany({
    where: {
      ...(city   ? { city }                                       : {}),
      ...(search ? { OR: [
        { name:      { contains: search, mode:"insensitive" } },
        { shortName: { contains: search, mode:"insensitive" } },
      ]} : {}),
    },
    include: {
      _count: { select:{ hackathons:true } },
      ...(withUpcoming ? {
        hackathons: {
          where:   { status: { notIn:["CLOSED","CANCELLED"] } },
          select:  { id:true, slug:true, title:true, genre:true, status:true, eventStartDate:true },
          orderBy: { registrationClose:"asc" },
          take:    3,
        },
      } : {}),
    },
    orderBy: [{ city:"asc" }, { name:"asc" }],
  });

  const response = { data: colleges };
  await redis.set(cacheKey, JSON.stringify(response), { ex: CACHE_TTL });

  return NRE.json(response, {
    headers: { "X-Cache":"MISS", "Cache-Control":`public, s-maxage=${CACHE_TTL}` },
  });
}
