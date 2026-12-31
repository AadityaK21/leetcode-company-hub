import type { QuestionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const DONE: QuestionStatus[] = ["SOLVED", "MASTERED"];

/** Ids of the questions someone has given one of these statuses. */
export async function questionIdsWithStatus(
  userId: string,
  statuses: QuestionStatus[],
  solvedBefore?: Date
): Promise<Set<string>> {
  const rows = await prisma.progress.findMany({
    where: { userId, status: { in: statuses }, ...(solvedBefore ? { solvedAt: { lt: solvedBefore } } : {}) },
    select: { questionId: true },
  });
  return new Set(rows.map((r) => r.questionId));
}

/** Ids of the questions someone has finished. Nobody signed in means none. */
export async function solvedQuestionIds(userId: string | null | undefined): Promise<Set<string>> {
  return userId ? questionIdsWithStatus(userId, DONE) : new Set();
}
