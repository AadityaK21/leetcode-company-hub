import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  // One address can be a whole college, so leave room for many people typing.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`search:${ip}`, 300, 60_000)) {
    return NextResponse.json({ error: "Slow down" }, { status: 429 });
  }

  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (!q) return NextResponse.json({ questions: [], companies: [], topics: [] });
  const contains = { contains: q, mode: "insensitive" } as const;

  const [questions, companies, topics] = await Promise.all([
    prisma.question.findMany({
      where: { title: contains },
      select: { slug: true, title: true, difficulty: true },
      orderBy: { companies: { _count: "desc" } },
      take: 6,
    }),
    prisma.company.findMany({
      where: { name: contains },
      select: { slug: true, name: true, totalQuestions: true, easyCount: true, mediumCount: true, hardCount: true },
      orderBy: { totalQuestions: "desc" },
      take: 30,
    }),
    prisma.topic.findMany({
      where: { name: contains },
      select: { slug: true, name: true },
      orderBy: { questions: { _count: "desc" } },
      take: 4,
    }),
  ]);

  // "meta" should put Meta above Metacube: names that start with the words come
  // first, then the ones with the longest lists.
  const starts = (name: string) => name.toLowerCase().startsWith(q.toLowerCase());
  companies.sort((a, b) => Number(starts(b.name)) - Number(starts(a.name)));

  return NextResponse.json(
    { questions, companies: companies.slice(0, 5), topics },
    // The same for everyone, so the network edge can answer repeats.
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400" } }
  );
}
