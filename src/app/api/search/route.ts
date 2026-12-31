import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  // One address can be a whole college, so leave room for many people typing.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`search:${ip}`, 300, 60_000)) {
    return NextResponse.json({ error: "Slow down" }, { status: 429 });
  }

  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (!q) return NextResponse.json({ questions: [], companies: [], topics: [] });
  const words = q.toLowerCase();
  const catalog = await getCatalog();
  // These lists start with the most asked, so the first matches are the best ones.
  const questions = catalog.questions
    .filter((x) => x.title.toLowerCase().includes(words))
    .slice(0, 6)
    .map(({ slug, title, difficulty }) => ({ slug, title, difficulty }));
  const topics = catalog.topics
    .filter((t) => t.name.toLowerCase().includes(words))
    .slice(0, 4)
    .map(({ slug, name }) => ({ slug, name }));

  // "meta" should put Meta above Metacube: names that start with the words come
  // first, then the ones with the longest lists.
  const starts = (name: string) => name.toLowerCase().startsWith(words);
  const companies = catalog.companies
    .filter((c) => c.name.toLowerCase().includes(words))
    .sort((a, b) => Number(starts(b.name)) - Number(starts(a.name)))
    .slice(0, 5)
    .map(({ slug, name, totalQuestions, easyCount, mediumCount, hardCount }) => ({
      slug, name, totalQuestions, easyCount, mediumCount, hardCount,
    }));

  return NextResponse.json(
    { questions, companies, topics },
    // The same for everyone, so the network edge can answer repeats.
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400" } }
  );
}
