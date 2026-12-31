import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { solvedQuestionIds } from "@/lib/user-questions";

/**
 * "Pick for me": returns a random question the user hasn't solved yet,
 * optionally scoped to a company, sheet, or difficulty.
 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const company = params.get("company") ?? undefined;
  const sheet = params.get("sheet") ?? undefined;
  const difficulty = params.get("difficulty") ?? undefined;

  const session = await auth();
  const [catalog, solved] = await Promise.all([getCatalog(), solvedQuestionIds(session?.user?.id)]);
  let pool = catalog.questions;
  if (company) {
    const found = catalog.companyBySlug.get(company);
    pool = found ? catalog.asksByCompany.get(found.id)!.map((a) => a.question) : [];
  }
  if (sheet) {
    const inSheet = new Set(catalog.sheetBySlug.get(sheet)?.items.map((i) => i.question.id));
    pool = pool.filter((q) => inSheet.has(q.id));
  }
  if (difficulty && ["EASY", "MEDIUM", "HARD"].includes(difficulty)) {
    pool = pool.filter((q) => q.difficulty === difficulty);
  }
  pool = pool.filter((q) => !solved.has(q.id));
  if (pool.length === 0) {
    return NextResponse.json({ question: null, message: "Nothing unsolved in this scope" });
  }

  const { slug, title, difficulty: level } = pool[Math.floor(Math.random() * pool.length)];
  return NextResponse.json({ question: { slug, title, difficulty: level } });
}
