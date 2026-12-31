import { getCatalog } from "@/lib/catalog";

const POOL_SIZE = 300;

/**
 * Deterministic "daily challenge": same question for everyone on a given UTC
 * day, drawn from the most-asked pool. No cron needed — pure date math.
 */
export async function getDailyChallenge() {
  const { questions } = await getCatalog();
  const total = Math.min(POOL_SIZE, questions.length);
  if (total === 0) return null;

  const dayNumber = Math.floor(Date.now() / 86_400_000);
  // LCG-style scramble so consecutive days don't walk the list in order.
  return questions[(dayNumber * 2_654_435_761) % total];
}
