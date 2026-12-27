import { Suspense } from "react";
import Link from "next/link";
import { GitCompareArrows, Lock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { CompareBuilder } from "@/components/compare/compare-builder";
import { EmptyState } from "@/components/shared/empty-state";
import { DifficultyBadge } from "@/components/shared/difficulty-badge";
import { FrequencyMeter } from "@/components/shared/frequency-meter";
import { CompanyLogo } from "@/components/shared/company-logo";
import type { CompanyMatch } from "@/components/shared/company-picker";
import { RollingNumber } from "@/components/shared/rolling-number";
import { Receipt } from "@/components/shared/receipt";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export const metadata = {
  title: "Compare LeetCode Questions Between Companies",
  description:
    "Pick two or three companies and see the LeetCode questions they have in common, ranked by how often each company asks them.",
};

const MAX_ROWS = 60;

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string | string[] }>;
}) {
  const { c } = await searchParams;
  const requested = [...new Set(Array.isArray(c) ? c : c ? [c] : [])].slice(0, 3);

  const select = { id: true, slug: true, name: true, totalQuestions: true } as const;
  const [found, popular] = await Promise.all([
    prisma.company.findMany({ where: { slug: { in: requested } }, select }),
    prisma.company.findMany({ orderBy: { totalQuestions: "desc" }, take: 8 + requested.length, select }),
  ]);
  // In the order they were picked.
  const companies = requested.flatMap((slug) => found.find((o) => o.slug === slug) ?? []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compare companies"
        description="See the questions two or three companies share, so one solved question counts for all of them."
      />

      <CompareBuilder
        popular={popular}
        chosen={companies}
      />

      {companies.length < 2 ? (
        <EmptyState
          icon={GitCompareArrows}
          title="Pick at least two companies"
          description="Pick two or three companies above to see what they share."
        />
      ) : (
        // On its own, so a pick shows at once.
        <Suspense key={companies.map((co) => co.slug).join()} fallback={<ResultsLoading />}>
          <Results companies={companies} />
        </Suspense>
      )}
    </div>
  );
}

/** Holds the space. Only becomes visible if the results take a moment. */
function ResultsLoading() {
  return (
    <div className="fade-in min-h-svh space-y-6" style={{ animationDelay: "250ms" }} aria-label="Loading">
      <Skeleton className="h-40" />
      <Skeleton className="h-96" />
    </div>
  );
}

async function Results({ companies }: { companies: (CompanyMatch & { id: string })[] }) {
  const questions = await prisma.question.findMany({
    where: {
      AND: companies.map((co) => ({
        companies: { some: { companyId: co.id } },
      })),
    },
    select: {
      slug: true,
      title: true,
      difficulty: true,
      isPremium: true,
      companies: {
        where: { companyId: { in: companies.map((co) => co.id) } },
        select: { companyId: true, frequency: true },
      },
    },
  });
  const commonTotal = questions.length;

  const idToSlug = new Map(companies.map((co) => [co.id, co.slug]));
  const common = questions
    .map((q) => {
      const freq: Record<string, number> = {};
      let combined = 0;
      for (const cq of q.companies) {
        const slug = idToSlug.get(cq.companyId)!;
        freq[slug] = cq.frequency;
        combined += cq.frequency;
      }
      return {
        slug: q.slug,
        title: q.title,
        difficulty: q.difficulty,
        isPremium: q.isPremium,
        freq,
        combined,
      };
    })
    .sort((a, b) => b.combined - a.combined)
    .slice(0, MAX_ROWS);

  const smallest = Math.min(...companies.map((co) => co.totalQuestions || 1));
  const overlapPct = Math.round((commonTotal / smallest) * 100);

  return (
    <>
      {/* Overlap stats */}
      <div className="grid grid-cols-1 items-end gap-x-16 gap-y-8 border-y border-border py-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <p className="headline figure text-[clamp(4rem,10vw,8rem)]">{commonTotal.toLocaleString("en-US")}</p>
          <p className="mt-3 text-lg text-muted-foreground">
            {commonTotal === 1 ? "question" : "questions"} in common, {overlapPct}% of the shortest list
          </p>
        </div>
        <Receipt
          facts={companies.map((co) => [
            co.name,
            <span key={co.slug} className="flex items-center gap-2.5">
              <RollingNumber value={co.totalQuestions.toLocaleString("en-US")} />
              <CompanyLogo slug={co.slug} name={co.name} size={18} />
            </span>,
          ])}
        />
      </div>

      {/* Common questions */}
      {common.length === 0 ? (
        <EmptyState
          icon={GitCompareArrows}
          title="No overlap found"
          description="These companies don't share any tracked questions. Try a different combination."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="eyebrow p-3 font-normal">Question</th>
                <th className="eyebrow p-3 font-normal">Level</th>
                {companies.map((co) => (
                  <th key={co.slug} className="eyebrow p-3 font-normal">
                    <span className="flex items-center gap-1.5">
                      <CompanyLogo slug={co.slug} name={co.name} size={18} />
                      {co.name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {common.map((q) => (
                <tr
                  key={q.slug}
                  className="flip border-b border-border"
                >
                  <td className="max-w-[300px] p-3">
                    <span className="flex items-center gap-2">
                      <Link
                        href={`/problems/${q.slug}`}
                        className="truncate text-base font-medium tracking-tight underline-offset-4 hover:underline"
                      >
                        {q.title}
                      </Link>
                      {q.isPremium && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Lock
                              className="size-3.5 shrink-0 text-medium"
                              aria-label="LeetCode Premium"
                            />
                          </TooltipTrigger>
                          <TooltipContent>LeetCode Premium</TooltipContent>
                        </Tooltip>
                      )}
                    </span>
                  </td>
                  <td className="p-3">
                    <DifficultyBadge difficulty={q.difficulty} />
                  </td>
                  {companies.map((co) => (
                    <td key={co.slug} className="p-3">
                      <FrequencyMeter value={q.freq[co.slug] ?? 0} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {commonTotal > MAX_ROWS && (
            <p className="mono p-4 text-center text-xs text-muted-foreground">
              Showing the top {MAX_ROWS} of {commonTotal} shared questions, ranked by combined
              frequency.
            </p>
          )}
        </div>
      )}
    </>
  );
}
