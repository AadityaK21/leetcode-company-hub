import { readFile } from "node:fs/promises";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { readCatalog, unpackCatalog, type Catalog } from "@/lib/catalog-data";

/**
 * The question data, without asking the database on every visit.
 *
 * The database is billed for the time it is awake, and it only falls asleep
 * after five quiet minutes. One query per page view is enough to keep it up all
 * day, so anything that is the same for every visitor must come from here.
 */

/** The import runs once a day, so there is nothing newer to find before that. */
const REFRESH_SECONDS = 86_400;
/** How long one server keeps its copy before looking at the shared one again. */
const RECHECK_MS = 10 * 60_000;

const readShared = unstable_cache(() => readCatalog(prisma), ["catalog"], { revalidate: REFRESH_SECONDS });

/** Saved with `npm run catalog:save`. Only read when there is nothing else. */
const readSpare = () => readFile(path.join(process.cwd(), "src", "data", "catalog.txt"), "utf8");

let held: { text: string; catalog: Catalog; recheckAt: number } | null = null;
let loading: Promise<Catalog> | null = null;

async function load(): Promise<Catalog> {
  let text: string;
  try {
    text = await readShared();
  } catch (e) {
    console.error("The database didn't answer, so visitors get the last copy of the question data.", e);
    text = held?.text ?? (await readSpare());
  }
  if (held?.text !== text) held = { text, catalog: unpackCatalog(text), recheckAt: 0 };
  held.recheckAt = Date.now() + RECHECK_MS;
  return held.catalog;
}

/** Shared by every request, so never change what it returns: copy a list before sorting it. */
export async function getCatalog(): Promise<Catalog> {
  if (held && Date.now() < held.recheckAt) return held.catalog;
  loading ??= load().finally(() => {
    loading = null;
  });
  return loading;
}
