import { NextResponse } from "next/server";
import type { Difficulty } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

const POOL = 150;
/** Interviews usually open gently and get harder. */
const SHAPES: Record<number, Difficulty[][]> = {
  1: [["MEDIUM"]],
  2: [["EASY", "MEDIUM"], ["MEDIUM", "HARD"]],
  3: [["EASY"], ["MEDIUM"], ["MEDIUM", "HARD"]],
};

/** Picks questions for a mock interview, favouring the ones asked most. */
export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`mock:${ip}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many tries. Wait a minute." }, { status: 429 });
  }
  const params = new URL(req.url).searchParams;
  const slug = params.get("company");
  const shape = SHAPES[Number(params.get("count"))] ?? SHAPES[2];

  const session = await auth();
  const userId = session?.user?.id;
  const company = slug ? await prisma.company.findUnique({ where: { slug }, select: { id: true } }) : null;
  if (slug && !company) return NextResponse.json({ error: "We don't have that company" }, { status: 404 });

  const select = {
    id: true,
    slug: true,
    title: true,
    difficulty: true,
    leetcodeUrl: true,
    topics: { select: { topic: { select: { name: true } } } },
  } as const;
  const load = async (skipSolved: boolean) => {
    const where = {
      isPremium: false,
      ...(skipSolved && userId
        ? { progress: { none: { userId, status: { in: ["SOLVED", "MASTERED"] as ("SOLVED" | "MASTERED")[] } } } }
        : {}),
    };
    if (company) {
      const rows = await prisma.companyQuestion.findMany({
        where: { companyId: company.id, question: where },
        orderBy: { frequency: "desc" },
        take: POOL,
        select: { frequency: true, question: { select } },
      });
      return rows.map((r) => ({ ...r.question, weight: r.frequency + 5 }));
    }
    const rows = await prisma.question.findMany({
      where,
      orderBy: { companies: { _count: "desc" } },
      take: POOL,
      select: { ...select, _count: { select: { companies: true } } },
    });
    return rows.map(({ _count, ...q }) => ({ ...q, weight: _count.companies }));
  };

  let pool = await load(true);
  // Solved nearly everything? Then old questions are fair game.
  if (pool.length < shape.length) pool = await load(false);

  const picked = shape.flatMap((levels) => {
    const fits = pool.filter((q) => levels.includes(q.difficulty));
    const from = fits.length > 0 ? fits : pool;
    if (from.length === 0) return [];
    let roll = Math.random() * from.reduce((sum, q) => sum + q.weight, 0);
    const choice = from.find((q) => (roll -= q.weight) <= 0) ?? from[from.length - 1];
    pool = pool.filter((q) => q.id !== choice.id);
    return [choice];
  });

  return NextResponse.json({
    questions: picked.map((q) => ({
      id: q.id,
      slug: q.slug,
      title: q.title,
      difficulty: q.difficulty,
      leetcodeUrl: q.leetcodeUrl,
      topics: q.topics.map((t) => t.topic.name),
    })),
  });
}
