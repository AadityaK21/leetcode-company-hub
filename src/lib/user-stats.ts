import { prisma } from "@/lib/prisma";

export interface UserStats {
  total: number;
  /** People who did something, or signed in, in the last 7 and 30 days. */
  active7: number;
  active30: number;
  new7: number;
  new30: number;
  /** People who have ever solved a question here. */
  solvers: number;
  solves7: number;
  weeks: { start: Date; signups: number; active: number }[];
  topCompanies: { slug: string; name: string; saves: number }[];
}

const WEEKS = 12;

/** Totals for the admin page. Only counts, never who. */
export async function getUserStats(): Promise<UserStats> {
  const ago = (days: number) => new Date(Date.now() - days * 86_400_000);
  const activeSince = async (since: Date) =>
    (await prisma.activity.findMany({ where: { createdAt: { gte: since } }, distinct: ["userId"], select: { userId: true } })).length;

  const [total, new7, new30, active7, active30, solvers, solves7, weeks, topCompanies] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: ago(7) } } }),
    prisma.user.count({ where: { createdAt: { gte: ago(30) } } }),
    activeSince(ago(7)),
    activeSince(ago(30)),
    prisma.user.count({ where: { progress: { some: { status: { in: ["SOLVED", "MASTERED"] } } } } }),
    prisma.activity.count({ where: { type: "solved", createdAt: { gte: ago(7) } } }),
    prisma.$queryRaw<{ start: Date; signups: number; active: number }[]>`
      SELECT w.start,
        (SELECT COUNT(*)::int FROM "User" u WHERE u."createdAt" >= w.start AND u."createdAt" < w.start + INTERVAL '7 days') AS signups,
        (SELECT COUNT(DISTINCT a."userId")::int FROM "Activity" a WHERE a."createdAt" >= w.start AND a."createdAt" < w.start + INTERVAL '7 days') AS active
      FROM generate_series(
        date_trunc('week', NOW()) - (${WEEKS - 1}::int * INTERVAL '7 days'), date_trunc('week', NOW()), INTERVAL '7 days'
      ) AS w(start)
      ORDER BY w.start DESC
    `,
    prisma.company.findMany({
      where: { bookmarks: { some: {} } },
      orderBy: { bookmarks: { _count: "desc" } },
      take: 8,
      select: { slug: true, name: true, _count: { select: { bookmarks: true } } },
    }),
  ]);
  return {
    total,
    new7,
    new30,
    active7,
    active30,
    solvers,
    solves7,
    weeks,
    topCompanies: topCompanies.map((c) => ({ slug: c.slug, name: c.name, saves: c._count.bookmarks })),
  };
}
