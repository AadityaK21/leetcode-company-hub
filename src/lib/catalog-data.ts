import { gunzipSync, gzipSync } from "node:zlib";
import type { Difficulty, PrismaClient } from "@prisma/client";

/**
 * Everything on the site that is the same for every visitor (companies,
 * questions, topics, sheets), read from the database in one go and packed small
 * enough to keep as a single cache entry. See catalog.ts for how it is used.
 */

export interface CatalogCompany {
  id: string;
  slug: string;
  name: string;
  totalQuestions: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
  topFrequency: number;
  lastSyncedAt: Date | null;
}

export interface CatalogTopic {
  id: string;
  slug: string;
  name: string;
}

export interface CatalogQuestion {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  /** Percentage, 0 to 100. */
  acceptance: number | null;
  isPremium: boolean;
  leetcodeUrl: string;
  topics: CatalogTopic[];
  /** How many companies ask it. */
  companiesCount: number;
}

/** One question on one company's list. */
export interface Ask {
  company: CatalogCompany;
  question: CatalogQuestion;
  /** 0 to 100. */
  frequency: number;
  inLast30Days: boolean;
  inLast3Months: boolean;
  inLast6Months: boolean;
  inLastYear: boolean;
}

export interface CatalogSheet {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  items: { question: CatalogQuestion; section: string | null }[];
}

export interface Catalog {
  /** Longest list first. */
  companies: CatalogCompany[];
  /** Asked by the most companies first. */
  questions: CatalogQuestion[];
  /** On the most questions first. */
  topics: CatalogTopic[];
  /** Official sheets, oldest first. */
  sheets: CatalogSheet[];
  companyBySlug: Map<string, CatalogCompany>;
  questionBySlug: Map<string, CatalogQuestion>;
  sheetBySlug: Map<string, CatalogSheet>;
  /** By company id, highest frequency first. */
  asksByCompany: Map<string, Ask[]>;
  /** By question id, highest frequency first. */
  asksByQuestion: Map<string, Ask[]>;
}

const LEVELS: Difficulty[] = ["EASY", "MEDIUM", "HARD"];
const LEETCODE = "https://leetcode.com/problems/";

/** Rows as plain lists. Links between them are positions in the other list. */
interface Packed {
  companies: [id: string, slug: string, name: string, total: number, easy: number, medium: number, hard: number, top: number, synced: number | null][];
  topics: [id: string, slug: string, name: string][];
  /** The address is left out when it is the usual one for the slug. */
  questions: [id: string, slug: string, title: string, level: number, acceptance: number | null, premium: 0 | 1, topics: number[], url?: string][];
  /** For each company, in order: question, frequency, windows, question, frequency, windows… */
  asks: number[][];
  sheets: [id: string, slug: string, title: string, description: string | null, items: [question: number, section: string | null][]][];
}

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const byName = (a: { name: string }, b: { name: string }) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

export async function readCatalog(prisma: PrismaClient): Promise<string> {
  const [companies, topics, questions, asks, sheets] = await Promise.all([
    prisma.company.findMany(),
    prisma.topic.findMany(),
    prisma.question.findMany({ include: { topics: { select: { topicId: true } } } }),
    prisma.companyQuestion.findMany(),
    prisma.studySheet.findMany({
      where: { isOfficial: true },
      orderBy: { createdAt: "asc" },
      include: { questions: { orderBy: { order: "asc" }, select: { questionId: true, section: true } } },
    }),
  ]);
  // An empty answer means something is wrong, and it would be kept for a day.
  if (companies.length === 0 || questions.length === 0) throw new Error("The question data is empty");

  const position = (rows: { id: string }[]) => new Map(rows.map((r, i) => [r.id, i]));
  const companyAt = position(companies);
  const topicAt = position(topics);
  const questionAt = position(questions);

  const packedAsks: number[][] = companies.map(() => []);
  for (const a of asks) {
    const company = companyAt.get(a.companyId);
    const question = questionAt.get(a.questionId);
    // Added between two of the reads above; the next refresh picks it up.
    if (company === undefined || question === undefined) continue;
    const windows =
      (a.inLast30Days ? 1 : 0) | (a.inLast3Months ? 2 : 0) | (a.inLast6Months ? 4 : 0) | (a.inLastYear ? 8 : 0);
    packedAsks[company].push(question, a.frequency, windows);
  }

  const packed: Packed = {
    companies: companies.map((c) => [
      c.id, c.slug, c.name, c.totalQuestions, c.easyCount, c.mediumCount, c.hardCount, c.topFrequency,
      c.lastSyncedAt?.getTime() ?? null,
    ]),
    topics: topics.map((t) => [t.id, t.slug, t.name]),
    questions: questions.map((q) => {
      const row: Packed["questions"][number] = [
        q.id, q.slug, q.title, LEVELS.indexOf(q.difficulty), q.acceptance, q.isPremium ? 1 : 0,
        q.topics.flatMap((t) => topicAt.get(t.topicId) ?? []),
      ];
      if (q.leetcodeUrl !== LEETCODE + q.slug) row.push(q.leetcodeUrl);
      return row;
    }),
    asks: packedAsks,
    sheets: sheets.map((s) => [
      s.id, s.slug, s.title, s.description,
      s.questions.flatMap((item) => {
        const at = questionAt.get(item.questionId);
        return at === undefined ? [] : [[at, item.section] as [number, string | null]];
      }),
    ]),
  };
  return gzipSync(JSON.stringify(packed), { level: 9 }).toString("base64");
}

export function unpackCatalog(text: string): Catalog {
  const packed: Packed = JSON.parse(gunzipSync(Buffer.from(text, "base64")).toString("utf8"));

  const companies: CatalogCompany[] = packed.companies.map(([id, slug, name, total, easy, medium, hard, top, synced]) => ({
    id, slug, name,
    totalQuestions: total, easyCount: easy, mediumCount: medium, hardCount: hard, topFrequency: top,
    lastSyncedAt: synced === null ? null : new Date(synced),
  }));
  const topics: CatalogTopic[] = packed.topics.map(([id, slug, name]) => ({ id, slug, name }));
  const questions: CatalogQuestion[] = packed.questions.map(([id, slug, title, level, acceptance, premium, on, url]) => ({
    id, slug, title, acceptance,
    difficulty: LEVELS[level],
    isPremium: premium === 1,
    leetcodeUrl: url ?? LEETCODE + slug,
    topics: on.map((i) => topics[i]),
    companiesCount: 0,
  }));

  const asksByCompany = new Map<string, Ask[]>();
  const asksByQuestion = new Map<string, Ask[]>(questions.map((q) => [q.id, []]));
  packed.asks.forEach((row, i) => {
    const list: Ask[] = [];
    for (let at = 0; at < row.length; at += 3) {
      const windows = row[at + 2];
      const ask: Ask = {
        company: companies[i],
        question: questions[row[at]],
        frequency: row[at + 1],
        inLast30Days: (windows & 1) > 0,
        inLast3Months: (windows & 2) > 0,
        inLast6Months: (windows & 4) > 0,
        inLastYear: (windows & 8) > 0,
      };
      ask.question.companiesCount++;
      list.push(ask);
      asksByQuestion.get(ask.question.id)!.push(ask);
    }
    asksByCompany.set(companies[i].id, list);
  });

  const sheets: CatalogSheet[] = packed.sheets.map(([id, slug, title, description, items]) => ({
    id, slug, title, description,
    items: items.map(([at, section]) => ({ question: questions[at], section })),
  }));

  // Ties always break the same way, so pages of a list never repeat or skip a row.
  for (const list of asksByCompany.values()) {
    list.sort((a, b) => b.frequency - a.frequency || byId(a.question, b.question));
  }
  for (const list of asksByQuestion.values()) {
    list.sort(
      (a, b) =>
        b.frequency - a.frequency ||
        b.company.totalQuestions - a.company.totalQuestions ||
        byName(a.company, b.company)
    );
  }
  const topicCount = new Map<string, number>();
  for (const q of questions) for (const t of q.topics) topicCount.set(t.id, (topicCount.get(t.id) ?? 0) + 1);
  companies.sort((a, b) => b.totalQuestions - a.totalQuestions || byName(a, b));
  questions.sort((a, b) => b.companiesCount - a.companiesCount || byId(a, b));
  topics.sort((a, b) => (topicCount.get(b.id) ?? 0) - (topicCount.get(a.id) ?? 0) || byName(a, b));

  return {
    companies, questions, topics, sheets, asksByCompany, asksByQuestion,
    companyBySlug: new Map(companies.map((c) => [c.slug, c])),
    questionBySlug: new Map(questions.map((q) => [q.slug, q])),
    sheetBySlug: new Map(sheets.map((s) => [s.slug, s])),
  };
}
