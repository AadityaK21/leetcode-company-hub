import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";

// Built on request so a deploy never depends on the database.
export const dynamic = "force-dynamic";

/** Smaller pages stay reachable by link; the sitemap points at the useful ones. */
const MIN_COMPANY_QUESTIONS = 3;
const MIN_PROBLEM_COMPANIES = 3;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const companies = catalog.companies.filter((c) => c.totalQuestions >= MIN_COMPANY_QUESTIONS);
  const problems = catalog.questions.filter((q) => q.companiesCount >= MIN_PROBLEM_COMPANIES);
  return [
    ...["", "/companies", "/problems", "/sheets", "/plan", "/mock", "/compare"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...companies.map((c) => ({ url: `${SITE_URL}/companies/${c.slug}`, lastModified: c.lastSyncedAt?.toISOString() })),
    ...catalog.sheets.map((s) => ({ url: `${SITE_URL}/sheets/${s.slug}` })),
    ...problems.map((q) => ({ url: `${SITE_URL}/problems/${q.slug}` })),
  ];
}
