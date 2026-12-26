import type { Metadata } from "next";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { GitCompareArrows } from "lucide-react";
import { CompanyExplorer } from "@/components/companies/company-explorer";
import { PageHeader } from "@/components/shared/page-header";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import type { Fact } from "@/components/shared/receipt";
import { Button } from "@/components/ui/button";
import { getPlatformStats } from "@/lib/queries";
import { formatDay } from "@/lib/utils";

export const metadata: Metadata = {
  title: "LeetCode Questions by Company: Full List",
  description:
    "Pick a company to see the LeetCode questions it asks, ranked by frequency, with difficulty, topics and how recently each one came up. Google, Amazon, Meta, Microsoft and 650+ more, free.",
};
export const revalidate = 300;

export default async function CompaniesPage() {
  const companies = await prisma.company.findMany({
    orderBy: { totalQuestions: "desc" },
    select: {
      slug: true,
      name: true,
      totalQuestions: true,
      easyCount: true,
      mediumCount: true,
      hardCount: true,
      topFrequency: true,
      lastSyncedAt: true,
    },
  });
  const { questions } = await getPlatformStats();
  const updated = Math.max(0, ...companies.map((c) => c.lastSyncedAt?.getTime() ?? 0));

  return (
    <div>
      <BreadcrumbJsonLd items={[{ name: "Companies", path: "/companies" }]} />
      <PageHeader
        title="LeetCode questions by company"
        description="Pick a company to see the questions it asks, ranked by how often they come up."
        facts={[
          ["Companies", companies.length.toLocaleString("en-US")],
          ["Questions", questions.toLocaleString("en-US")],
          ...(updated ? [["Newest list", formatDay(new Date(updated))] as Fact] : []),
        ]}
        actions={
          <Button asChild variant="outline">
            <Link href="/compare">
              <GitCompareArrows /> Compare
            </Link>
          </Button>
        }
      />
      <Suspense>
        <CompanyExplorer companies={companies} />
      </Suspense>
    </div>
  );
}
