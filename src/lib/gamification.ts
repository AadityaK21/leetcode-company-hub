import { prisma } from "@/lib/prisma";
import { addDays } from "@/lib/plan";
import { xpForDifficulty } from "@/lib/utils";
import { visitorDay } from "@/lib/visitor-day";
import type { Difficulty } from "@prisma/client";

/** Awards XP + activity + achievement checks after a solve. Fire-and-forget safe. */
export async function recordSolve(userId: string, questionId: string, difficulty: Difficulty) {
  const xp = xpForDifficulty(difficulty);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { xp: { increment: xp } } }),
    prisma.activity.create({
      data: { userId, type: "solved", xp, meta: { questionId, difficulty } },
    }),
  ]);
  await checkAchievements(userId, difficulty);
}

async function grant(userId: string, slug: string) {
  const achievement = await prisma.achievement.findUnique({ where: { slug } });
  if (!achievement) return;
  const created = await prisma.userAchievement
    .create({ data: { userId, achievementId: achievement.id } })
    .catch(() => null); // already earned
  if (created && achievement.xpReward > 0) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { xp: { increment: achievement.xpReward } },
      }),
      prisma.activity.create({
        data: {
          userId,
          type: "achievement",
          xp: achievement.xpReward,
          meta: { slug, title: achievement.title },
        },
      }),
    ]);
  }
}

async function checkAchievements(userId: string, difficulty: Difficulty) {
  const solved = await prisma.progress.count({
    where: { userId, status: { in: ["SOLVED", "MASTERED"] } },
  });
  if (solved >= 1) await grant(userId, "first-solve");
  if (solved >= 10) await grant(userId, "ten-solved");
  if (solved >= 50) await grant(userId, "fifty-solved");
  if (solved >= 100) await grant(userId, "hundred-solved");
  if (difficulty === "HARD") await grant(userId, "first-hard");

  const noteCount = await prisma.note.count({ where: { userId } });
  if (noteCount >= 10) await grant(userId, "note-taker");

  if ((await currentStreak(userId)) >= 7) await grant(userId, "week-streak");
}

/** What counts as practising. Signing in or bookmarking doesn't keep a streak. */
export const PRACTICE = ["solved", "attempted", "revision"];

/** Consecutive days with some practice, ending today or yesterday. */
export async function currentStreak(userId: string): Promise<number> {
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 366);
  const rows = await prisma.activity.findMany({
    where: { userId, type: { in: PRACTICE }, createdAt: { gte: since } },
    select: { createdAt: true },
  });
  const dayOf = await visitorDay();
  const days = new Set(rows.map((r) => dayOf(r.createdAt)));
  let streak = 0;
  let day = dayOf(new Date());
  if (!days.has(day)) day = addDays(day, -1);
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}
