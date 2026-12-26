/**
 * Builds the study sheets that come from our own data: one per big company, one
 * per topic, recent questions, easy starters and SQL. Run after every import so
 * they follow the lists. Blind 75 is fixed and lives in prisma/seed.ts.
 */
import type { Difficulty, PrismaClient } from "@prisma/client";
import {
  COMPANY_SHEETS,
  COMPANY_SHEET_SIZE,
  TOPIC_SHEETS,
  companySheetSlug,
} from "../../src/data/sheets";

interface Item {
  id: string;
  section?: string;
}

interface Sheet {
  slug: string;
  title: string;
  description: string;
  items: Item[];
}

const LEVELS: { difficulty: Difficulty; section: string }[] = [
  { difficulty: "EASY", section: "Warm up" },
  { difficulty: "MEDIUM", section: "The core" },
  { difficulty: "HARD", section: "Stretch" },
];

/** Easy first, keeping the most-asked order inside each level. */
function byLevel(questions: { id: string; difficulty: Difficulty }[]): Item[] {
  return LEVELS.flatMap(({ difficulty, section }) =>
    questions.filter((q) => q.difficulty === difficulty).map((q) => ({ id: q.id, section }))
  );
}

const mostAsked = [{ companies: { _count: "desc" as const } }, { slug: "asc" as const }];

async function companySheet(prisma: PrismaClient, slug: string): Promise<Sheet | null> {
  const company = await prisma.company.findUnique({ where: { slug } });
  if (!company) return null;
  const rows = await prisma.companyQuestion.findMany({
    where: { companyId: company.id },
    orderBy: [{ frequency: "desc" }, { question: { companies: { _count: "desc" } } }, { questionId: "asc" }],
    take: COMPANY_SHEET_SIZE,
    select: { question: { select: { id: true, difficulty: true } } },
  });
  return {
    slug: companySheetSlug(slug),
    title: `${company.name} Top ${COMPANY_SHEET_SIZE}`,
    description: `The ${rows.length} questions ${company.name} asks most, easiest first.`,
    items: byLevel(rows.map((r) => r.question)),
  };
}

async function topicSheet(prisma: PrismaClient, sheet: (typeof TOPIC_SHEETS)[number]): Promise<Sheet> {
  const questions = await prisma.question.findMany({
    where: { topics: { some: { topic: { slug: sheet.topicSlug } } } },
    orderBy: mostAsked,
    take: 30,
    select: { id: true },
  });
  return {
    slug: sheet.slug,
    title: sheet.title,
    description: `The 30 most frequently asked ${sheet.title.replace(" Sheet", "")} problems across all companies.`,
    items: questions,
  };
}

/** What several companies asked in the month before the newest lists were taken. */
async function recentSheet(prisma: PrismaClient): Promise<Sheet | null> {
  const newest = await prisma.company.findFirst({
    where: { lastSyncedAt: { not: null } },
    orderBy: { lastSyncedAt: "desc" },
    select: { lastSyncedAt: true },
  });
  if (!newest?.lastSyncedAt) return null;
  // A company whose list is months old says nothing about the last 30 days.
  const cutoff = new Date(newest.lastSyncedAt.getTime() - 14 * 86_400_000);
  const rows = await prisma.$queryRaw<{ id: string; difficulty: Difficulty }[]>`
    SELECT q."id", q."difficulty"
    FROM "CompanyQuestion" cq
    JOIN "Company" c ON c."id" = cq."companyId" AND c."lastSyncedAt" >= ${cutoff}
    JOIN "Question" q ON q."id" = cq."questionId"
    WHERE cq."inLast30Days"
    GROUP BY q."id"
    ORDER BY COUNT(*) DESC, SUM(cq."frequency") DESC, q."slug"
    LIMIT 50
  `;
  const date = newest.lastSyncedAt.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return {
    slug: "asked-recently",
    title: "Asked in the Last 30 Days",
    description: `The ${rows.length} questions reported by the most companies in the 30 days before ${date}.`,
    items: byLevel(rows),
  };
}

const STARTER_TOPICS = [
  "array",
  "string",
  "hash-table",
  "two-pointers",
  "linked-list",
  "stack",
  "binary-search",
  "tree",
];

/** Five of the most-asked easy questions from each basic topic. */
async function starterSheet(prisma: PrismaClient): Promise<Sheet> {
  const used = new Set<string>();
  const items: Item[] = [];
  for (const slug of STARTER_TOPICS) {
    const topic = await prisma.topic.findUnique({ where: { slug } });
    if (!topic) continue;
    const questions = await prisma.question.findMany({
      where: { difficulty: "EASY", isPremium: false, topics: { some: { topicId: topic.id } } },
      orderBy: mostAsked,
      take: 40,
      select: { id: true },
    });
    for (const q of questions.filter((q) => !used.has(q.id)).slice(0, 5)) {
      used.add(q.id);
      items.push({ id: q.id, section: topic.name });
    }
  }
  return {
    slug: "start-here",
    title: "Start Here",
    description: `New to LeetCode? ${items.length} easy questions that companies really ask, a few from each basic topic.`,
    items,
  };
}

async function sqlSheet(prisma: PrismaClient): Promise<Sheet> {
  const questions = await prisma.question.findMany({
    where: { topics: { some: { topic: { slug: "database" } } } },
    orderBy: mostAsked,
    take: 40,
    select: { id: true, difficulty: true },
  });
  return {
    slug: "sql",
    title: "SQL for Interviews",
    description: `The ${questions.length} database questions companies ask most, easiest first.`,
    items: byLevel(questions),
  };
}

export async function buildSheets(prisma: PrismaClient): Promise<{ total: number; changed: number }> {
  const sheets = [
    await starterSheet(prisma),
    await recentSheet(prisma),
    ...(await Promise.all(COMPANY_SHEETS.map((slug) => companySheet(prisma, slug)))),
    ...(await Promise.all(TOPIC_SHEETS.map((sheet) => topicSheet(prisma, sheet)))),
    await sqlSheet(prisma),
  ].filter((s): s is Sheet => !!s && s.items.length > 0);

  let changed = 0;
  for (const { slug, title, description, items } of sheets) {
    const current = await prisma.studySheet.findUnique({
      where: { slug },
      include: { questions: { orderBy: { order: "asc" }, select: { questionId: true, section: true } } },
    });
    const same =
      current?.title === title &&
      current.description === description &&
      current.questions.length === items.length &&
      current.questions.every((q, i) => q.questionId === items[i].id && q.section === (items[i].section ?? null));
    if (same) continue;

    const { id } = await prisma.studySheet.upsert({
      where: { slug },
      create: { slug, title, description },
      update: { title, description },
      select: { id: true },
    });
    // Together, so nobody opens a sheet while it is empty.
    await prisma.$transaction([
      prisma.studySheetQuestion.deleteMany({ where: { sheetId: id } }),
      prisma.studySheetQuestion.createMany({
        data: items.map((item, order) => ({ sheetId: id, questionId: item.id, section: item.section, order })),
      }),
    ]);
    changed++;
  }
  return { total: sheets.length, changed };
}
