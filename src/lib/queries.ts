import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { unstable_cache } from "next/cache";

export async function getSessionUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** Cached headline numbers for the landing page. */
export const getPlatformStats = unstable_cache(
  async () => {
    const [companies, questions, users, solves, topics] = await Promise.all([
      prisma.company.count(),
      prisma.question.count(),
      prisma.user.count(),
      prisma.progress.count({ where: { status: { in: ["SOLVED", "MASTERED"] } } }),
      prisma.topic.count(),
    ]);
    return { companies, questions, users, solves, topics };
  },
  ["platform-stats"],
  { revalidate: 300 }
);

export const getPopularCompanies = unstable_cache(
  async (take = 8) =>
    prisma.company.findMany({
      orderBy: { totalQuestions: "desc" },
      take,
    }),
  ["popular-companies"],
  { revalidate: 300 }
);

export const getTrendingQuestions = unstable_cache(
  async (take = 6) =>
    prisma.question.findMany({
      orderBy: { companies: { _count: "desc" } },
      take,
      include: { _count: { select: { companies: true } } },
    }),
  ["trending-questions"],
  { revalidate: 300 }
);

export async function getCompanyTopicDistribution(companyId: string) {
  // Return every topic this company asks (ordered by frequency) so the chip
  // filter can offer all of them; the "most asked" display just slices the top.
  const rows = await prisma.$queryRaw<{ name: string; slug: string; count: bigint }[]>`
    SELECT t."name", t."slug", COUNT(*)::bigint AS count
    FROM "CompanyQuestion" cq
    JOIN "QuestionTopic" qt ON qt."questionId" = cq."questionId"
    JOIN "Topic" t ON t."id" = qt."topicId"
    WHERE cq."companyId" = ${companyId}
    GROUP BY t."name", t."slug"
    ORDER BY count DESC
    LIMIT 50
  `;
  return rows.map((r) => ({ name: r.name, slug: r.slug, count: Number(r.count) }));
}

/** How many of a company's questions came up shortly before its last sync. */
export async function getCompanyRecency(companyId: string) {
  const [last30Days, last6Months] = await Promise.all([
    prisma.companyQuestion.count({ where: { companyId, inLast30Days: true } }),
    prisma.companyQuestion.count({ where: { companyId, inLast6Months: true } }),
  ]);
  return { last30Days, last6Months };
}

/** Companies whose question lists overlap most, relative to their size. */
export const getSimilarCompanies = unstable_cache(
  async (companyId: string) =>
    prisma.$queryRaw<{ slug: string; name: string }[]>`
      SELECT c."slug", c."name"
      FROM "CompanyQuestion" mine
      JOIN "CompanyQuestion" theirs
        ON theirs."questionId" = mine."questionId" AND theirs."companyId" <> mine."companyId"
      JOIN "Company" c ON c."id" = theirs."companyId"
      JOIN "Company" me ON me."id" = mine."companyId"
      WHERE mine."companyId" = ${companyId}
      GROUP BY c."id", me."id"
      ORDER BY COUNT(*)::float / (me."totalQuestions" + c."totalQuestions" - COUNT(*)) DESC, c."totalQuestions" DESC
      LIMIT 10
    `,
  ["similar-companies"],
  { revalidate: 86_400 }
);

/**
 * Frequencies of a company's most-asked questions, highest first. Used to show
 * how much a study plan gets through.
 */
export const getFrequencyCurves = unstable_cache(
  async (slugs: string[], take: number) => {
    const companies = await prisma.company.findMany({
      where: { slug: { in: slugs } },
      select: {
        slug: true,
        name: true,
        totalQuestions: true,
        questions: { orderBy: { frequency: "desc" }, take, select: { frequency: true } },
      },
    });
    return slugs.flatMap((slug) => {
      const c = companies.find((x) => x.slug === slug);
      return c
        ? [{ slug, name: c.name, total: c.totalQuestions, curve: c.questions.map((q) => Math.round(q.frequency)) }]
        : [];
    });
  },
  ["frequency-curves"],
  { revalidate: 3600 }
);
