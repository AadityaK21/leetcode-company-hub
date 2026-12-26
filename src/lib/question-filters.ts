import type { Difficulty } from "@prisma/client";

/**
 * Filter values and shapes shared by the question table (browser) and the pages
 * that render its first rows on the server, so both read a URL the same way.
 */

export interface QuestionRow {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  acceptance: number | null;
  isPremium: boolean;
  leetcodeUrl: string;
  topics: string[];
  frequency: number | null;
  companiesCount: number;
  user: { status: string; verified: boolean; bookmarked: boolean; hasNote: boolean; revision: string | null } | null;
}

export interface QuestionsResponse {
  rows: QuestionRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export const DIFFICULTIES = ["", "EASY", "MEDIUM", "HARD"] as const;
export const STATUSES = [
  { value: "", label: "Any status" },
  { value: "TODO", label: "To do" },
  { value: "ATTEMPTED", label: "Attempted" },
  { value: "SOLVED", label: "Solved" },
  { value: "MASTERED", label: "Mastered" },
  { value: "BOOKMARKED", label: "Bookmarked" },
] as const;
export const RECENCY = [
  { value: "", label: "All time" },
  { value: "30d", label: "30 days" },
  { value: "3m", label: "3 months" },
  { value: "6m", label: "6 months" },
  { value: "1y", label: "1 year" },
] as const;
const SORTS = ["frequency", "acceptance", "difficulty", "title"] as const;
export type SortKey = (typeof SORTS)[number];

/** Raw query-string values; Next gives an array when a key is repeated. */
export type QuestionSearchParams = Partial<
  Record<"topic" | "q" | "difficulty" | "status" | "recency" | "sort" | "order" | "page", string | string[]>
>;

export interface QuestionFilters {
  q: string;
  difficulty: string;
  status: string;
  recency: string;
  topics: string[];
  sort: SortKey;
  order: "asc" | "desc";
  page: number;
}

/** Read filters from a URL, replacing anything unknown with its default. */
export function parseQuestionFilters(sp: QuestionSearchParams): QuestionFilters {
  const get = (key: keyof QuestionSearchParams) => {
    const v = sp[key];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };
  const pick = (allowed: readonly string[], value: string) => (allowed.includes(value) ? value : "");
  const page = Math.floor(Number(get("page")));
  return {
    q: get("q"),
    difficulty: pick(DIFFICULTIES, get("difficulty")),
    status: pick(STATUSES.map((s) => s.value), get("status")),
    recency: pick(RECENCY.map((r) => r.value), get("recency")),
    topics: get("topic").split(",").filter(Boolean),
    sort: (pick(SORTS, get("sort")) || "frequency") as SortKey,
    order: get("order") === "asc" ? "asc" : "desc",
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  };
}

/** The query string for a set of filters, leaving defaults out. */
export function questionFiltersToQuery(f: QuestionFilters): string {
  const sp = new URLSearchParams();
  if (f.topics.length) sp.set("topic", f.topics.join(","));
  if (f.q) sp.set("q", f.q);
  if (f.difficulty) sp.set("difficulty", f.difficulty);
  if (f.status) sp.set("status", f.status);
  if (f.recency) sp.set("recency", f.recency);
  if (f.sort !== "frequency") sp.set("sort", f.sort);
  if (f.order !== "desc") sp.set("order", f.order);
  if (f.page > 1) sp.set("page", String(f.page));
  return sp.toString();
}

/**
 * Address search engines should use for a list page. Later pages hold different
 * questions, so they stand alone; filtered views are variations of the full list.
 */
export function questionListCanonical(path: string, f: QuestionFilters): string {
  return questionFiltersToQuery(f) === `page=${f.page}` ? `${path}?page=${f.page}` : path;
}

/** ", Page 2" for titles, only when that page has an address of its own. */
export function pageLabel(canonical: string, f: QuestionFilters): string {
  return canonical.includes("?") ? `, Page ${f.page}` : "";
}
