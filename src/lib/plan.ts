/** Interview plan arithmetic, shared by the server page and the browser. Dates are "YYYY-MM-DD". */
export const PLAN_LIMITS = { days: { min: 1, max: 120, start: 21 }, perDay: { min: 1, max: 10, start: 3 } };

const DAY = 86_400_000;
const parse = (date: string) => Date.parse(`${date}T00:00:00Z`);

export const isDate = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s));

export const addDays = (date: string, n: number) => new Date(parse(date) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((parse(to) - parse(from)) / DAY);

/** Today where the browser is. */
export function localToday(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(parse(date)).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

/** The last tenth of a plan is for going over what you've done. Too short a plan has none. */
export const revisionDays = (days: number) => (days >= 7 ? Math.max(1, Math.round(days / 10)) : 0);
export const planSize = (days: number, perDay: number) => (days - revisionDays(days)) * perDay;

export interface PlanSettings {
  company: string;
  start: string;
  /** The interview day. The plan ends the day before. */
  date: string;
  perDay: number;
  /** Leave out questions that need LeetCode Premium. */
  free: boolean;
}

export function planUrl(p: PlanSettings): string {
  const sp = new URLSearchParams({ company: p.company, start: p.start, date: p.date, perDay: String(p.perDay) });
  if (p.free) sp.set("free", "1");
  return `/plan?${sp}`;
}

const clamp = (n: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, n));
const whole = (s: string | undefined, fallback: number) => {
  const n = Math.floor(Number(s));
  return s && Number.isFinite(n) ? n : fallback;
};

/** Read a plan from an address, fixing anything missing or out of range. */
export function readPlan(sp: Record<string, string | undefined>, today: string): Omit<PlanSettings, "company"> & { days: number } {
  const { days: d, perDay: q } = PLAN_LIMITS;
  const start = isDate(sp.start) ? sp.start : today;
  const days = clamp(isDate(sp.date) ? daysBetween(start, sp.date) : whole(sp.days, d.start), d);
  return {
    start,
    days,
    date: addDays(start, days),
    perDay: clamp(whole(sp.perDay, q.start), q),
    free: sp.free === "1",
  };
}
