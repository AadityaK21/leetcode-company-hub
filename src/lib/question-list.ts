import type { z } from "zod";
import { getCatalog } from "@/lib/catalog";
import type { CatalogQuestion } from "@/lib/catalog-data";
import { prisma } from "@/lib/prisma";
import { DONE, questionIdsWithStatus } from "@/lib/user-questions";
import { questionQuerySchema } from "@/lib/validations";
import type { QuestionFilters, QuestionRow, QuestionsResponse } from "@/lib/question-filters";

type ListQuery = z.infer<typeof questionQuerySchema>;

interface Item {
  question: CatalogQuestion;
  /** Null when the list isn't one company's. */
  frequency: number | null;
}

const LEVEL = { EASY: 0, MEDIUM: 1, HARD: 2 };

/** Smallest first. Returns 0 for a tie. */
const COMPARE: Record<ListQuery["sort"], (a: Item, b: Item) => number> = {
  frequency: (a, b) => (a.frequency ?? a.question.companiesCount) - (b.frequency ?? b.question.companiesCount),
  acceptance: (a, b) => (a.question.acceptance ?? 0) - (b.question.acceptance ?? 0),
  difficulty: (a, b) => LEVEL[a.question.difficulty] - LEVEL[b.question.difficulty],
  title: (a, b) => (a.question.title < b.question.title ? -1 : a.question.title > b.question.title ? 1 : 0),
};

const RECENCY_FLAG = {
  "30d": "inLast30Days",
  "3m": "inLast3Months",
  "6m": "inLast6Months",
  "1y": "inLastYear",
} as const;

/** A test for the questions that match the signed-in user's status filter. */
async function statusFilter(userId: string, status: NonNullable<ListQuery["status"]>) {
  if (status === "TODO") {
    const touched = await questionIdsWithStatus(userId, ["ATTEMPTED", ...DONE]);
    return (id: string) => !touched.has(id);
  }
  if (status === "BOOKMARKED") {
    const rows = await prisma.bookmark.findMany({
      where: { userId, questionId: { not: null } },
      select: { questionId: true },
    });
    const saved = new Set(rows.map((r) => r.questionId));
    return (id: string) => saved.has(id);
  }
  const marked = await questionIdsWithStatus(userId, [status]);
  return (id: string) => marked.has(id);
}

/** One page of questions, with the signed-in user's own state when there is one. */
export async function listQuestions(f: ListQuery, userId: string | null): Promise<QuestionsResponse> {
  const [catalog, matchesStatus] = await Promise.all([
    getCatalog(),
    // Per-user status filters require sign-in; ignore them otherwise.
    userId && f.status ? statusFilter(userId, f.status) : null,
  ]);

  let items: Item[];
  if (f.company) {
    const company = catalog.companyBySlug.get(f.company);
    const asks = (company && catalog.asksByCompany.get(company.id)) ?? [];
    const recent = f.recency && f.recency !== "all" ? RECENCY_FLAG[f.recency] : null;
    items = recent ? asks.filter((a) => a[recent]) : asks;
  } else {
    items = catalog.questions.map((question) => ({ question, frequency: null }));
  }

  // `topic` may be a comma-separated list of slugs; match questions carrying
  // ANY of them (OR semantics) so users can combine tags.
  const topics = new Set((f.topic ?? "").split(",").map((s) => s.trim()).filter(Boolean));
  const words = f.q?.toLowerCase();
  const inSheet = f.sheet ? new Set(catalog.sheetBySlug.get(f.sheet)?.items.map((i) => i.question.id)) : null;
  items = items.filter(
    ({ question: q }) =>
      (!words || q.title.toLowerCase().includes(words)) &&
      (!f.difficulty || q.difficulty === f.difficulty) &&
      (topics.size === 0 || q.topics.some((t) => topics.has(t.slug))) &&
      (!inSheet || inSheet.has(q.id)) &&
      (!matchesStatus || matchesStatus(q.id))
  );

  const direction = f.order === "asc" ? 1 : -1;
  const compare = COMPARE[f.sort];
  // The tie-break keeps pages from repeating or skipping a row.
  items.sort((a, b) => direction * compare(a, b) || (a.question.id < b.question.id ? -1 : 1));

  const total = items.length;
  const skip = (f.page - 1) * f.pageSize;
  const rows = items.slice(skip, skip + f.pageSize).map(({ question: q, frequency }) => ({
    id: q.id,
    slug: q.slug,
    title: q.title,
    difficulty: q.difficulty,
    acceptance: q.acceptance,
    isPremium: q.isPremium,
    leetcodeUrl: q.leetcodeUrl,
    topics: q.topics.map((t) => t.name),
    frequency,
    companiesCount: q.companiesCount,
  }));

  // Attach the signed-in user's state for the visible page.
  let userState: Record<string, QuestionRow["user"]> = {};
  if (userId && rows.length > 0) {
    const ids = rows.map((r) => r.id);
    const [progress, bookmarks, notes, revisions] = await Promise.all([
      prisma.progress.findMany({ where: { userId, questionId: { in: ids } } }),
      prisma.bookmark.findMany({ where: { userId, questionId: { in: ids } } }),
      prisma.note.findMany({ where: { userId, questionId: { in: ids } }, select: { questionId: true } }),
      prisma.revision.findMany({ where: { userId, questionId: { in: ids } } }),
    ]);
    userState = Object.fromEntries(
      ids.map((id) => [
        id,
        {
          status: progress.find((p) => p.questionId === id)?.status ?? "TODO",
          verified: progress.find((p) => p.questionId === id)?.verified ?? false,
          bookmarked: bookmarks.some((b) => b.questionId === id),
          hasNote: notes.some((n) => n.questionId === id),
          revision: revisions.find((r) => r.questionId === id)?.status ?? null,
        },
      ])
    );
  }

  return {
    rows: rows.map((r) => ({ ...r, user: userState[r.id] ?? null })),
    total,
    page: f.page,
    pageSize: f.pageSize,
    pageCount: Math.max(1, Math.ceil(total / f.pageSize)),
  };
}

/**
 * First rows for a page that shows the question table, so the questions are in
 * the HTML itself. Returns undefined if they can't be loaded; the table then
 * fetches them in the browser.
 */
export async function getInitialQuestions(filters: QuestionFilters, userId: string | null, company?: string) {
  const parsed = questionQuerySchema.safeParse({
    company,
    topic: filters.topics.join(",") || undefined,
    q: filters.q || undefined,
    difficulty: filters.difficulty || undefined,
    status: filters.status || undefined,
    recency: filters.recency || undefined,
    sort: filters.sort,
    order: filters.order,
    page: filters.page,
  });
  if (!parsed.success) return undefined;
  try {
    return { data: await listQuestions(parsed.data, userId), loadedAt: Date.now() };
  } catch (e) {
    console.error("Could not preload questions", e);
    return undefined;
  }
}
