import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOGOS } from "@/data/logos";
import { prisma } from "@/lib/prisma";
import { SHARE_SIZE, shareImage } from "@/lib/share-image";
import { countLabel } from "@/lib/site";

export const alt = "LeetCode questions this company asks";
export const size = SHARE_SIZE;
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = await prisma.company.findUnique({ where: { slug }, select: { name: true, totalQuestions: true } });
  if (!company) return shareImage("The exact questions they’ll ask.", "Company-wise LeetCode questions. Free.");

  const logo = LOGOS.has(slug)
    ? await readFile(path.join(process.cwd(), "public", "logos", `${slug}.png`)).catch(() => null)
    : null;
  return shareImage(
    `${company.name} LeetCode questions`,
    `${countLabel(company.totalQuestions, "question")}, ranked by how often they come up. Free.`,
    logo
  );
}
