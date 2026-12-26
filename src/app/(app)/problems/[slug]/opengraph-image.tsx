import { prisma } from "@/lib/prisma";
import { SHARE_SIZE, shareImage } from "@/lib/share-image";
import { countLabel } from "@/lib/site";
import { DIFFICULTY_LABEL } from "@/lib/utils";

export const alt = "Which companies ask this LeetCode question";
export const size = SHARE_SIZE;
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const q = await prisma.question.findUnique({
    where: { slug },
    select: { title: true, difficulty: true, _count: { select: { companies: true } } },
  });
  if (!q) return shareImage("The exact questions they’ll ask.", "Company-wise LeetCode questions. Free.");
  return shareImage(q.title, `${DIFFICULTY_LABEL[q.difficulty]}. Asked by ${countLabel(q._count.companies, "company", "companies")}. See which ones.`);
}
