import { headers } from "next/headers";

/**
 * Turns a moment into the visitor's calendar day, like "2026-12-27". Vercel looks up
 * the time zone for every request. Without it (on your own computer) days are UTC.
 */
export async function visitorDay(): Promise<(moment: Date) => string> {
  const zone = (await headers()).get("x-vercel-ip-timezone") ?? "UTC";
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("sv-SE", { timeZone: zone });
  } catch {
    format = new Intl.DateTimeFormat("sv-SE", { timeZone: "UTC" });
  }
  return (moment) => format.format(moment);
}
