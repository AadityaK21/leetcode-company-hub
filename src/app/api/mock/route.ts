import { NextResponse } from "next/server";
import type { Difficulty } from "@prisma/client";
import { auth } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { rateLimit } from "@/lib/rate-limit";
import { solvedQuestionIds } from "@/lib/user-questions";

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
  const [catalog, solved] = await Promise.all([getCatalog(), solvedQuestionIds(session?.user?.id)]);
  const company = slug ? catalog.companyBySlug.get(slug) : null;
  if (slug && !company) return NextResponse.json({ error: "We don't have that company" }, { status: 404 });

  // Most asked first, for this company or for everyone.
  const all = (
    company
      ? catalog.asksByCompany.get(company.id)!.map((a) => ({ ...a.question, weight: a.frequency + 5 }))
      : catalog.questions.map((q) => ({ ...q, weight: q.companiesCount }))
  ).filter((q) => !q.isPremium);
  let pool = all.filter((q) => !solved.has(q.id)).slice(0, POOL);
  // Solved nearly everything? Then old questions are fair game.
  if (pool.length < shape.length) pool = all.slice(0, POOL);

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
      topics: q.topics.map((t) => t.name),
    })),
  });
}
