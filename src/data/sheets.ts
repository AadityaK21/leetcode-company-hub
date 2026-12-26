/**
 * Study sheets we build from our own question data. `scripts/lib/sheets.ts`
 * fills them in, and /sheets uses the groups to lay them out.
 */
export const COMPANY_SHEET_SIZE = 50;

/** Companies with a sheet of their own, by slug. */
export const COMPANY_SHEETS = [
  "google",
  "amazon",
  "microsoft",
  "meta",
  "uber",
  "goldman-sachs",
  "tcs",
  "infosys",
];
export const companySheetSlug = (company: string) => `${company}-top-${COMPANY_SHEET_SIZE}`;

export const TOPIC_SHEETS = [
  { topicSlug: "dynamic-programming", slug: "dynamic-programming", title: "Dynamic Programming Sheet" },
  { topicSlug: "graph", slug: "graphs", title: "Graphs Sheet" },
  { topicSlug: "tree", slug: "trees", title: "Trees Sheet" },
  { topicSlug: "binary-search", slug: "binary-search", title: "Binary Search Sheet" },
  { topicSlug: "greedy", slug: "greedy", title: "Greedy Sheet" },
  { topicSlug: "sliding-window", slug: "sliding-window", title: "Sliding Window Sheet" },
];

/** The company a sheet belongs to, or null for the general ones. */
export function sheetCompany(slug: string): string | null {
  return COMPANY_SHEETS.find((c) => companySheetSlug(c) === slug) ?? null;
}
