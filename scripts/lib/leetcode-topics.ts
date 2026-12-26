/**
 * Shared helper: read LeetCode's public problem list and bring topic tags,
 * acceptance rates and Premium marks in the database up to date.
 *
 * Used by both `scripts/enrich-topics.ts` (standalone) and the tail end of
 * `scripts/import-data.ts` (so every sync stays tagged).
 */
import { Prisma, type PrismaClient } from "@prisma/client";

const GRAPHQL = process.env.LEETCODE_GRAPHQL ?? "https://leetcode.com/graphql";
const PAGE_SIZE = 100;
const PAGE_DELAY_MS = 350;
const FALLBACK_DELAY_MS = 250;
const MAX_FALLBACKS = 400;

export interface Tag {
  name: string;
  slug: string;
}

/** LeetCode has 100+ very narrow topics; only ones this common become filters. */
const MIN_QUESTIONS_FOR_NEW_TOPIC = 15;

const topicKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "");

/**
 * Link questions to topics. Topics are matched by name, because the sources
 * disagree on slugs ("graph" and "graph-theory" are both "Graph Theory").
 */
export async function linkTopics(
  prisma: PrismaClient,
  questions: { id: string; tags: Tag[] }[]
): Promise<{ topics: number; links: number }> {
  const usage = new Map<string, { tag: Tag; count: number }>();
  for (const q of questions) {
    for (const tag of new Map(q.tags.map((t) => [topicKey(t.name), t])).values()) {
      const seen = usage.get(topicKey(tag.name));
      if (seen) seen.count++;
      else usage.set(topicKey(tag.name), { tag, count: 1 });
    }
  }

  const known = new Set((await prisma.topic.findMany()).map((t) => topicKey(t.name)));
  await prisma.topic.createMany({
    data: [...usage]
      .filter(([key, { count }]) => !known.has(key) && count >= MIN_QUESTIONS_FOR_NEW_TOPIC)
      .map(([, { tag }]) => ({ name: tag.name, slug: tag.slug })),
    skipDuplicates: true,
  });
  const idByKey = new Map((await prisma.topic.findMany()).map((t) => [topicKey(t.name), t.id] as const));

  const links = questions.flatMap((q) =>
    q.tags.flatMap((tag) => {
      const topicId = idByKey.get(topicKey(tag.name));
      return topicId ? [{ questionId: q.id, topicId }] : [];
    })
  );
  for (const batch of chunk(links, 1000)) {
    await prisma.questionTopic.createMany({ data: batch, skipDuplicates: true });
  }
  return { topics: idByKey.size, links: links.length };
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** POST a GraphQL query with light retry/backoff on transient failures. */
async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(GRAPHQL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com/problemset/all/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36",
        },
        body: JSON.stringify({ query, variables }),
      });
      if (res.status === 429) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      const json = (await res.json()) as { data?: T; errors?: unknown };
      if (json.errors) throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
      if (!json.data) throw new Error("GraphQL response had no data");
      return json.data;
    } catch (err) {
      lastErr = err;
      await sleep(1000 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

const LIST_QUERY = `
  query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
    problemsetQuestionList: questionList(
      categorySlug: $categorySlug
      limit: $limit
      skip: $skip
      filters: $filters
    ) {
      total: totalNum
      questions: data {
        titleSlug
        acRate
        isPaidOnly
        topicTags { name slug }
      }
    }
  }`;

const SINGLE_QUERY = `
  query questionData($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      titleSlug
      acRate
      isPaidOnly
      topicTags { name slug }
    }
  }`;

interface Problem {
  titleSlug: string;
  acRate: number | null;
  isPaidOnly: boolean;
  topicTags: Tag[] | null;
}

type ListResponse = {
  problemsetQuestionList: {
    total: number;
    questions: Problem[];
  };
};

type SingleResponse = { question: Problem | null };

type Logger = (msg: string) => void;

/** Page through the whole problem set, returning slug -> problem. */
async function fetchProblems(log: Logger): Promise<Map<string, Problem>> {
  const map = new Map<string, Problem>();
  let skip = 0;
  let total = Infinity;

  while (skip < total) {
    const data = await gql<ListResponse>(LIST_QUERY, {
      categorySlug: "",
      skip,
      limit: PAGE_SIZE,
      filters: {},
    });
    const page = data.problemsetQuestionList;
    total = page.total ?? 0;
    for (const q of page.questions) {
      map.set(q.titleSlug.toLowerCase(), q);
    }
    skip += PAGE_SIZE;
    log(`  bulk: ${Math.min(skip, total)}/${total} problems`);
    if (page.questions.length === 0) break;
    await sleep(PAGE_DELAY_MS);
  }
  return map;
}

/** Save acceptance rates and Premium marks that differ from what we have. */
async function saveFacts(prisma: PrismaClient, problems: Map<string, Problem>): Promise<number> {
  const questions = await prisma.question.findMany({
    select: { id: true, slug: true, acceptance: true, isPremium: true },
  });
  const changes = questions.flatMap((q) => {
    const p = problems.get(q.slug.toLowerCase());
    if (!p || typeof p.acRate !== "number") return [];
    const acceptance = Math.round(p.acRate * 10) / 10;
    // Rates drift by a hair every day; that isn't worth a write.
    const moved = q.acceptance === null || Math.abs(q.acceptance - acceptance) >= 0.5;
    return moved || q.isPremium !== p.isPaidOnly ? [{ id: q.id, acceptance, isPremium: p.isPaidOnly }] : [];
  });
  for (const batch of chunk(changes, 500)) {
    const values = batch.map((c) => Prisma.sql`(${c.id}, ${c.acceptance}::float8, ${c.isPremium}::boolean)`);
    await prisma.$executeRaw`
      UPDATE "Question" q
      SET "acceptance" = v.acceptance, "isPremium" = v.premium, "updatedAt" = NOW()
      FROM (VALUES ${Prisma.join(values)}) AS v(id, acceptance, premium)
      WHERE q."id" = v.id
    `;
  }
  return changes.length;
}

/** Bring every question already in the DB up to date with LeetCode's own list. */
export async function enrichTopics(
  prisma: PrismaClient,
  log: Logger = () => {}
): Promise<{ topics: number; matched: number; links: number; facts: number }> {
  log(`Reading the problem list from ${GRAPHQL} …`);
  const problems = await fetchProblems(log);
  log(`The list covers ${problems.size} problems.`);

  const dbQuestions = await prisma.question.findMany({
    select: { id: true, slug: true, _count: { select: { topics: true } } },
  });

  // Look up what the list missed, but only questions we know nothing about.
  const missing = dbQuestions
    .filter((q) => !problems.has(q.slug.toLowerCase()) && q._count.topics === 0)
    .slice(0, MAX_FALLBACKS);
  if (missing.length > 0) log(`Looking up ${missing.length} questions the list missed…`);
  for (const q of missing) {
    try {
      const { question } = await gql<SingleResponse>(SINGLE_QUERY, { titleSlug: q.slug });
      if (question) problems.set(q.slug.toLowerCase(), question);
    } catch {
      /* skip individual failures */
    }
    await sleep(FALLBACK_DELAY_MS);
  }

  const tagged = dbQuestions
    .map((q) => ({ id: q.id, tags: problems.get(q.slug.toLowerCase())?.topicTags ?? [] }))
    .filter((q) => q.tags.length > 0);
  const { topics, links } = await linkTopics(prisma, tagged);
  const facts = await saveFacts(prisma, problems);

  return { topics, matched: tagged.length, links, facts };
}
