/**
 * The public address of the site. Fixed on purpose: search engines should only
 * ever be pointed here, even when a page is served from *.vercel.app.
 */
export const SITE_URL = "https://companyhub.fun";

/** "1 question", "2,274 questions". */
export function countLabel(n: number, noun: string, plural = `${noun}s`): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? noun : plural}`;
}

/** "596 easy, 1,191 medium and 487 hard", leaving out levels with none. */
export function levelsLabel(c: { easyCount: number; mediumCount: number; hardCount: number }): string {
  return listLabel(
    [
      { n: c.easyCount, label: "easy" },
      { n: c.mediumCount, label: "medium" },
      { n: c.hardCount, label: "hard" },
    ]
      .filter((l) => l.n > 0)
      .map((l) => `${l.n.toLocaleString("en-US")} ${l.label}`)
  );
}

/** "Array, String and Hash Table". */
export function listLabel(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
