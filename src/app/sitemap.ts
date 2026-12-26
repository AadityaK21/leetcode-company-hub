import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/site";

// Built on request (then cached for a day) so a deploy never depends on the database.
export const dynamic = "force-dynamic";

/** Smaller pages stay reachable by link; the sitemap points at the useful ones. */
const MIN_COMPANY_QUESTIONS = 3;
const MIN_PROBLEM_COMPANIES = 3;

const getSitemapPages = unstable_cache(
  async () => {
    const [companies, problems, sheets] = await Promise.all([
      prisma.company.findMany({
        where: { totalQuestions: { gte: MIN_COMPANY_QUESTIONS } },
        orderBy: { totalQuestions: "desc" },
        select: { slug: true, lastSyncedAt: true },
      }),
      prisma.$queryRaw<{ slug: string }[]>`
        SELECT q."slug" FROM "Question" q
        JOIN "CompanyQuestion" cq ON cq."questionId" = q."id"
        GROUP BY q."id"
        HAVING COUNT(*) >= ${MIN_PROBLEM_COMPANIES}
        ORDER BY COUNT(*) DESC
      `,
      prisma.studySheet.findMany({ where: { isOfficial: true }, select: { slug: true } }),
    ]);
    return {
      companies: companies.map((c) => ({ slug: c.slug, updated: c.lastSyncedAt?.toISOString() })),
      problems: problems.map((p) => p.slug),
      sheets: sheets.map((s) => s.slug),
    };
  },
  ["sitemap-pages"],
  { revalidate: 86_400 }
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { companies, problems, sheets } = await getSitemapPages();
  return [
    ...["", "/companies", "/problems", "/sheets", "/plan", "/mock", "/compare"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...companies.map((c) => ({ url: `${SITE_URL}/companies/${c.slug}`, lastModified: c.updated })),
    ...sheets.map((slug) => ({ url: `${SITE_URL}/sheets/${slug}` })),
    ...problems.map((slug) => ({ url: `${SITE_URL}/problems/${slug}` })),
  ];
}
