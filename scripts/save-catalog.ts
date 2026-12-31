/**
 * Saves the question data as a file that ships with the site. Visitors get it
 * when the database is off and nothing newer is cached (see src/lib/catalog.ts).
 *
 * Usage: npm run catalog:save, then commit the file. Holds no user data.
 */
import { writeFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";
import { readCatalog, unpackCatalog } from "../src/lib/catalog-data";

const prisma = new PrismaClient();

async function main() {
  const text = await readCatalog(prisma);
  const { companies, questions, sheets } = unpackCatalog(text);
  await writeFile("src/data/catalog.txt", text);
  console.log(
    `Saved ${companies.length} companies, ${questions.length} questions and ${sheets.length} sheets (${Math.round(text.length / 1024)} KB).`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
