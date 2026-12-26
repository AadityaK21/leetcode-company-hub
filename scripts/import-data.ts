/**
 * Imports company-wise LeetCode questions from two public GitHub repositories
 * (see SOURCES).
 *
 * Usage: npm run db:import (GitHub Actions also runs it every day)
 *
 * Each company takes its list from whichever source is newer; a company in
 * neither keeps the list it has, and an older list never replaces a newer one.
 * Lists that haven't changed are left alone. Nothing belonging to users is
 * touched, and no company or question is ever deleted.
 *
 * The repo layout is one folder per company, each holding CSVs bucketed by
 * recency ("1. Thirty Days.csv" … "5. All.csv"). Two CSV schemas exist in the
 * wild and both are handled:
 *   A) DIFFICULTY,Title,Frequency,Acceptance(0–1, or 0–0.01),Link,"Topic, Topic"
 *   B) ID,Title,Acceptance("55.5%"),Difficulty,Frequency,Link
 */
import AdmZip from "adm-zip";
import { PrismaClient, Difficulty } from "@prisma/client";
import { COMPANY_ALIASES, COMPANY_NAMES } from "./lib/companies";
import { enrichTopics, linkTopics } from "./lib/leetcode-topics";
import { buildSheets } from "./lib/sheets";

const prisma = new PrismaClient();

const SOURCES: { repo: string; branch: string; dateInReadme?: boolean }[] = [
  // Widest coverage. Pushed well after its data was taken; the README has the real date.
  { repo: "snehasishroy/leetcode-companywise-interview-questions", branch: "master", dateInReadme: true },
  // Fewer companies, updated more often.
  { repo: "liquidslr/leetcode-company-wise-problems", branch: "main" },
];

type Bucket = "d30" | "m3" | "m6" | "y1" | "all";

interface ParsedQuestion {
  slug: string;
  title: string;
  difficulty: Difficulty;
  acceptance: number | null;
  url: string;
  topics: string[];
}

interface CompanyLink {
  frequency: number;
  buckets: Set<Bucket>;
}

function companySlugFrom(folder: string): string {
  const slug = slugify(folder);
  return COMPANY_ALIASES[slug] ?? slug;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function titleCase(slug: string): string {
  return slug
    .split("-")
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

function bucketFromFilename(name: string): Bucket | null {
  // Normalize hyphens/underscores so "three-months.csv" matches "three month".
  const n = name.toLowerCase().replace(/[-_]+/g, " ");
  if (n.startsWith("1") || n.includes("thirty")) return "d30";
  // "more than six months" must be checked BEFORE "six month" (substring clash).
  if (n.startsWith("4") || n.includes("more than") || n.includes("year")) return "y1";
  if (n.startsWith("2") || n.includes("three month")) return "m3";
  if (n.startsWith("3") || n.includes("six month")) return "m6";
  if (n.startsWith("5") || n.includes("all")) return "all";
  return null;
}

/** Minimal CSV line splitter that respects double quotes. */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const DIFFS = new Set(["EASY", "MEDIUM", "HARD"]);

function parseRow(cols: string[]): { q: ParsedQuestion; frequency: number } | null {
  if (cols.length < 5) return null;
  let title = "";
  let difficulty = "";
  let acceptance: number | null = null;
  let frequency = 0;
  let url = "";
  let topics: string[] = [];

  if (DIFFS.has(cols[0].toUpperCase())) {
    // Schema A
    difficulty = cols[0].toUpperCase();
    title = cols[1];
    frequency = parseFloat(cols[2]) || 0;
    // Some versions divide the rate by 100 twice (58.3% as 0.00583). No real
    // problem is accepted less than 1% of the time, so the size gives it away.
    const acc = parseFloat(cols[3]);
    acceptance = Number.isFinite(acc) ? (acc < 0.01 ? acc * 10_000 : acc <= 1 ? acc * 100 : acc) : null;
    url = cols[4];
    topics = (cols[5] ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  } else if (
    (cols[1] ?? "").includes("problems/") &&
    DIFFS.has((cols[3] ?? "").toUpperCase())
  ) {
    // Schema C (2026 layout): ID,URL,Title,Difficulty,Acceptance %,Frequency %
    url = cols[1];
    title = cols[2];
    difficulty = cols[3].toUpperCase();
    const acc = parseFloat((cols[4] ?? "").replace("%", ""));
    acceptance = Number.isFinite(acc) ? (acc <= 1 ? acc * 100 : acc) : null;
    frequency = parseFloat((cols[5] ?? "").replace("%", "")) || 0;
  } else if (DIFFS.has((cols[3] ?? "").toUpperCase())) {
    // Schema B
    title = cols[1];
    const acc = parseFloat((cols[2] ?? "").replace("%", ""));
    acceptance = Number.isFinite(acc) ? (acc <= 1 ? acc * 100 : acc) : null;
    difficulty = cols[3].toUpperCase();
    frequency = parseFloat(cols[4]) || 0;
    url = cols[5] ?? "";
  } else {
    return null; // header or malformed row
  }

  url = url.replace(/\/$/, "");
  const match = url.match(/problems\/([a-z0-9-]+)/i);
  if (!match || !title) return null;

  if (frequency > 0 && frequency <= 1) frequency *= 100;

  return {
    q: {
      slug: match[1].toLowerCase(),
      title,
      difficulty: difficulty as Difficulty,
      acceptance: acceptance !== null ? Math.round(acceptance * 10) / 10 : null,
      url: `https://leetcode.com/problems/${match[1].toLowerCase()}`,
      topics,
    },
    frequency: Math.min(100, Math.round(frequency * 10) / 10),
  };
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

interface CompanyList {
  links: Map<string, CompanyLink>; // by question slug
  asOf: Date;
}

/** When the lists were taken, which can be weeks before they were pushed. */
function snapshotDate(zip: AdmZip, dateInReadme?: boolean): Date {
  const entries = zip.getEntries();
  if (dateInReadme) {
    const readme = entries.find((e) => /^[^/]+\/readme\.md$/i.test(e.entryName));
    const m = readme
      ?.getData()
      .toString("utf8")
      .match(/snapshot as of \**(\d{1,2})(?:st|nd|rd|th)? (\w+) (\d{4})/i);
    const date = m && new Date(`${m[1]} ${m[2]} ${m[3]} 12:00 UTC`);
    if (!date || Number.isNaN(date.getTime())) throw new Error("No snapshot date found in the README.");
    return date;
  }
  return entries[0].header.time; // GitHub stamps every file with the commit date
}

async function readSource(
  { repo, branch, dateInReadme }: (typeof SOURCES)[number],
  questions: Map<string, ParsedQuestion>
): Promise<Map<string, CompanyList>> {
  console.log(`Downloading ${repo}@${branch}…`);
  const res = await fetch(`https://codeload.github.com/${repo}/zip/refs/heads/${branch}`);
  if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`);
  const zip = new AdmZip(Buffer.from(await res.arrayBuffer()));
  const asOf = snapshotDate(zip, dateInReadme);
  const companies = new Map<string, CompanyList>();

  const allCsvs = zip
    .getEntries()
    .filter((e) => !e.isDirectory && e.entryName.toLowerCase().endsWith(".csv"));
  // Newer repo layout keeps company CSVs inside a "companies/" directory
  // (the repo root now holds scraper code). Prefer those if present.
  const underCompanies = allCsvs.filter(
    (e) => e.entryName.split("/")[1]?.toLowerCase() === "companies"
  );
  const csvEntries = underCompanies.length > 0 ? underCompanies : allCsvs;

  for (const entry of csvEntries) {
    const parts = entry.entryName.split("/").slice(1); // drop repo root dir
    if (parts[0]?.toLowerCase() === "companies") parts.shift();

    let companySlug = "";
    let bucket: Bucket | null = null;
    if (parts.length === 2) {
      // company/<bucketed file>.csv
      companySlug = companySlugFrom(parts[0]);
      bucket = bucketFromFilename(parts[1]) ?? "all";
    } else if (parts.length === 1) {
      // flat layout: companies/<Company>.csv — treat as the "all" bucket
      companySlug = companySlugFrom(parts[0].replace(/\.csv$/i, ""));
      bucket = "all";
    }
    if (!companySlug || !bucket) continue;

    const text = entry.getData().toString("utf8");
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const parsed = parseRow(splitCsvLine(line));
      if (!parsed) continue;

      const existing = questions.get(parsed.q.slug);
      if (!existing) {
        questions.set(parsed.q.slug, parsed.q);
      } else if (existing.topics.length === 0 && parsed.q.topics.length > 0) {
        existing.topics = parsed.q.topics;
      }

      let list = companies.get(companySlug);
      if (!list) {
        list = { links: new Map(), asOf };
        companies.set(companySlug, list);
      }
      const { links } = list;
      const link = links.get(parsed.q.slug) ?? { frequency: 0, buckets: new Set<Bucket>() };
      link.frequency = Math.max(link.frequency, parsed.frequency);
      link.buckets.add(bucket);
      links.set(parsed.q.slug, link);
    }
  }

  console.log(`  ${companies.size} companies, as of ${asOf.toISOString().slice(0, 10)}`);
  return companies;
}

interface LinkRow {
  questionId: string;
  frequency: number;
  inLast30Days: boolean;
  inLast3Months: boolean;
  inLast6Months: boolean;
  inLastYear: boolean;
}

const rowKey = (r: LinkRow) =>
  [r.questionId, r.frequency, r.inLast30Days, r.inLast3Months, r.inLast6Months, r.inLastYear].join("|");

function sameRows(a: LinkRow[], b: LinkRow[]): boolean {
  if (a.length !== b.length) return false;
  const keys = new Set(a.map(rowKey));
  return b.every((r) => keys.has(rowKey(r)));
}

/** Stop if a source has clearly broken, rather than wipe good lists every morning. */
function checkNothingCollapsed(before: Map<string, LinkRow[]>, after: Map<string, LinkRow[]>) {
  const covered = [...after].filter(([slug]) => (before.get(slug)?.length ?? 0) >= 20);
  const collapsed = covered.filter(([slug, rows]) => rows.length < before.get(slug)!.length / 2);
  if (collapsed.length > Math.max(3, covered.length * 0.1)) {
    throw new Error(
      `${collapsed.length} of ${covered.length} companies would lose over half their questions. ` +
        "A source has probably changed its layout, so nothing was updated."
    );
  }
}

async function main() {
  const questions = new Map<string, ParsedQuestion>();
  const companies = new Map<string, CompanyList>();
  // Read every source before writing anything, so a failed download changes nothing.
  for (const source of SOURCES) {
    for (const [slug, list] of await readSource(source, questions)) {
      const other = companies.get(slug);
      if (!other || list.asOf >= other.asOf) companies.set(slug, list);
    }
  }
  console.log(`Parsed ${companies.size} companies, ${questions.size} unique questions.`);

  // --- Questions ---
  const existingQ = new Map(
    (await prisma.question.findMany({ select: { id: true, slug: true } })).map(
      (q) => [q.slug, q.id] as const
    )
  );
  const newQuestions = [...questions.values()].filter((q) => !existingQ.has(q.slug));
  for (const batch of chunk(newQuestions, 500)) {
    await prisma.question.createMany({
      data: batch.map((q) => ({
        slug: q.slug,
        title: q.title,
        difficulty: q.difficulty,
        acceptance: q.acceptance,
        leetcodeUrl: q.url,
      })),
      skipDuplicates: true,
    });
  }
  const questionIdBySlug = new Map(
    (await prisma.question.findMany({ select: { id: true, slug: true } })).map(
      (q) => [q.slug, q.id] as const
    )
  );
  console.log(`Questions in DB: ${questionIdBySlug.size} (${newQuestions.length} new).`);

  // --- Question ↔ Topic links ---
  await linkTopics(
    prisma,
    [...questions.values()].flatMap((q) => {
      const id = questionIdBySlug.get(q.slug);
      return id ? [{ id, tags: q.topics.map((name) => ({ name, slug: slugify(name.replace(/['’]/g, "")) })) }] : [];
    })
  );

  // Fill in acceptance rates we never had.
  const noRate = await prisma.question.findMany({ where: { acceptance: null }, select: { id: true, slug: true } });
  for (const { id, slug } of noRate) {
    const acceptance = questions.get(slug)?.acceptance;
    if (acceptance != null) await prisma.question.update({ where: { id }, data: { acceptance } });
  }

  // --- Companies + company↔question links (only the ones that changed) ---
  const existing = new Map(
    (await prisma.company.findMany({ select: { id: true, slug: true, lastSyncedAt: true } })).map(
      (c) => [c.slug, c] as const
    )
  );
  const slugById = new Map([...existing.values()].map((c) => [c.id, c.slug] as const));
  const before = new Map<string, LinkRow[]>();
  for (const { companyId, ...row } of await prisma.companyQuestion.findMany({ omit: { id: true } })) {
    const slug = slugById.get(companyId)!;
    const rows = before.get(slug);
    if (rows) rows.push(row);
    else before.set(slug, [row]);
  }

  const after = new Map<string, LinkRow[]>();
  for (const [companySlug, { links, asOf }] of companies) {
    const saved = existing.get(companySlug)?.lastSyncedAt;
    if (saved && saved > asOf) continue; // we already have something newer
    after.set(
      companySlug,
      [...links].flatMap(([slug, { frequency, buckets }]) => {
        const questionId = questionIdBySlug.get(slug);
        if (!questionId) return [];
        // Each window includes the shorter ones inside it.
        const inLast30Days = buckets.has("d30");
        const inLast3Months = inLast30Days || buckets.has("m3");
        const inLast6Months = inLast3Months || buckets.has("m6");
        const inLastYear = inLast6Months || buckets.has("y1");
        return [{ questionId, frequency, inLast30Days, inLast3Months, inLast6Months, inLastYear }];
      })
    );
  }
  checkNothingCollapsed(before, after);

  const difficultyById = new Map(
    (await prisma.question.findMany({ select: { id: true, difficulty: true } })).map(
      (q) => [q.id, q.difficulty] as const
    )
  );
  let changed = 0;
  for (const [companySlug, rows] of after) {
    const { asOf } = companies.get(companySlug)!;
    const known = existing.get(companySlug);
    if (known && sameRows(before.get(companySlug) ?? [], rows)) {
      if (known.lastSyncedAt?.getTime() !== asOf.getTime()) {
        await prisma.company.update({ where: { id: known.id }, data: { lastSyncedAt: asOf } });
      }
      continue;
    }

    const count = (d: Difficulty) => rows.filter((r) => difficultyById.get(r.questionId) === d).length;
    const stats = {
      totalQuestions: rows.length,
      easyCount: count("EASY"),
      mediumCount: count("MEDIUM"),
      hardCount: count("HARD"),
      topFrequency: rows.reduce((top, r) => Math.max(top, r.frequency), 0),
      lastSyncedAt: asOf,
    };
    // All or nothing, so an interrupted import never leaves a company empty.
    await prisma.$transaction(async (tx) => {
      const { id: companyId } = await tx.company.upsert({
        where: { slug: companySlug },
        create: { slug: companySlug, name: COMPANY_NAMES[companySlug] ?? titleCase(companySlug), ...stats },
        update: stats,
        select: { id: true },
      });
      await tx.companyQuestion.deleteMany({ where: { companyId } });
      for (const batch of chunk(rows, 1000)) {
        await tx.companyQuestion.createMany({ data: batch.map((r) => ({ ...r, companyId })) });
      }
    }, { timeout: 60_000 });

    changed++;
    if (changed % 50 === 0) console.log(`  …${changed} companies updated`);
  }
  console.log(`Companies: ${changed} updated, ${companies.size - changed} already up to date.`);

  // Correct spellings everywhere, including companies this source doesn't cover.
  for (const [slug, name] of Object.entries(COMPANY_NAMES)) {
    await prisma.company.updateMany({ where: { slug, name: { not: name } }, data: { name } });
  }

  console.log("Import complete.");

  // Topics, acceptance rates and Premium marks come from LeetCode itself. Never
  // let this break the import: the company lists are already saved.
  if (process.env.SKIP_TOPIC_ENRICH !== "1") {
    try {
      const summary = await enrichTopics(prisma, (m) => console.log(m));
      console.log(
        `LeetCode: ${summary.matched} questions tagged, ${summary.topics} topics, ` +
          `${summary.facts} acceptance or Premium updates.`
      );
    } catch (err) {
      console.warn("LeetCode didn't answer; company lists are fine. Next run will retry.", err);
    }
  }

  const sheets = await buildSheets(prisma);
  console.log(`Study sheets: ${sheets.changed} of ${sheets.total} updated.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
