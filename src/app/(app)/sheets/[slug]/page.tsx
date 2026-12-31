import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { solvedQuestionIds } from "@/lib/user-questions";
import { countLabel } from "@/lib/site";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { PageHeader } from "@/components/shared/page-header";
import { SheetSections, type SheetSection } from "@/components/sheets/sheet-sections";

interface Props {
  params: Promise<{ slug: string }>;
}

const getSheet = async (slug: string) => (await getCatalog()).sheetBySlug.get(slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const sheet = await getSheet(slug);
  if (!sheet) notFound();
  return {
    title: `${sheet.title}: ${countLabel(sheet.items.length, "LeetCode Question")}`,
    description: [sheet.description, "Tick off each question as you solve it and track your progress, free."]
      .filter(Boolean)
      .join(" "),
  };
}

export default async function SheetPage({ params }: Props) {
  const { slug } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const [sheet, solved] = await Promise.all([getSheet(slug), solvedQuestionIds(userId)]);
  if (!sheet) notFound();

  // Group by section, preserving insertion order.
  const sectionMap = new Map<string, SheetSection>();
  for (const { question: q, section } of sheet.items) {
    const key = section ?? "Problems";
    if (!sectionMap.has(key)) sectionMap.set(key, { title: key, questions: [] });
    sectionMap.get(key)!.questions.push({
      id: q.id,
      slug: q.slug,
      title: q.title,
      difficulty: q.difficulty,
      isPremium: q.isPremium,
      leetcodeUrl: q.leetcodeUrl,
      solved: solved.has(q.id),
    });
  }

  return (
    <div>
      <BreadcrumbJsonLd
        items={[
          { name: "Study sheets", path: "/sheets" },
          { name: sheet.title, path: `/sheets/${sheet.slug}` },
        ]}
      />
      <PageHeader
        title={sheet.title}
        description={sheet.description ?? undefined}
      />
      <SheetSections sections={Array.from(sectionMap.values())} signedIn={!!userId} />
    </div>
  );
}
