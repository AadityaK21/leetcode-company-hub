import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Progress } from "@/components/ui/progress";
import { TOPIC_SHEETS, sheetCompany } from "@/data/sheets";

export const metadata = {
  title: "LeetCode Study Sheets: Blind 75, Company Top 50 and Topics",
  description:
    "Free LeetCode sheets with progress tracking: Blind 75, the top 50 for Google, Amazon, Microsoft, Meta, TCS and more, SQL, and topic lists built from the questions companies ask most.",
};

export default async function SheetsPage() {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const sheets = await prisma.studySheet.findMany({
    where: { isOfficial: true },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { questions: true } } },
  });

  const solvedBySheet: Record<string, number> = {};
  if (userId) {
    await Promise.all(
      sheets.map(async (sheet) => {
        solvedBySheet[sheet.id] = await prisma.progress.count({
          where: {
            userId,
            status: { in: ["SOLVED", "MASTERED"] },
            question: { sheetItems: { some: { sheetId: sheet.id } } },
          },
        });
      }),
    );
  }

  const isTopic = (slug: string) => TOPIC_SHEETS.some((t) => t.slug === slug);
  const groups = [
    { title: null, sheets: sheets.filter((s) => !sheetCompany(s.slug) && !isTopic(s.slug)) },
    { title: "By company", sheets: sheets.filter((s) => sheetCompany(s.slug)) },
    { title: "By topic", sheets: sheets.filter((s) => isTopic(s.slug)) },
  ].filter((g) => g.sheets.length > 0);

  return (
    <div>
      <PageHeader
        title="Study sheets"
        description="Short lists to work through in order. Blind 75, plus sheets made from the questions companies ask most."
      />

      {sheets.length === 0 ? (
        <EmptyState icon={Layers} title="No sheets yet" description="Study sheets will show up here soon." />
      ) : (
        groups.map((group) => (
          <section key={group.title ?? "general"} className="mb-10">
            {group.title && <h2 className="mb-4 text-xl font-semibold tracking-tight">{group.title}</h2>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.sheets.map((sheet) => {
                const company = sheetCompany(sheet.slug);
                const total = sheet._count.questions;
                const solved = solvedBySheet[sheet.id] ?? 0;
                const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
                return (
                  <Link key={sheet.slug} href={`/sheets/${sheet.slug}`} className="group">
                    <Card className="h-full transition-colors duration-200 group-hover:border-foreground/40">
                      <CardContent className="flex h-full flex-col p-5">
                        <div className="flex items-center gap-3">
                          {company && <CompanyLogo slug={company} name={sheet.title} size={28} />}
                          <p className="flex-1 text-lg font-semibold tracking-tight">{sheet.title}</p>
                          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                        <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted-foreground">
                          {sheet.description}
                        </p>
                        <div className="mt-5">
                          <div className="figure mb-1.5 flex justify-between text-xs text-muted-foreground">
                            <span>{userId ? `${solved} / ${total} solved` : `${total} questions`}</span>
                            {userId && <span>{pct}%</span>}
                          </div>
                          <Progress value={pct} />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
