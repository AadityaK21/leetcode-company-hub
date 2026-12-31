import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { GitCompareArrows } from "lucide-react";
import { CompanyExplorer } from "@/components/companies/company-explorer";
import { PageHeader } from "@/components/shared/page-header";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import type { Fact } from "@/components/shared/receipt";
import { Button } from "@/components/ui/button";
import { getCatalog } from "@/lib/catalog";
import { formatDay } from "@/lib/utils";

export const metadata: Metadata = {
  title: "LeetCode Questions by Company: Full List",
  description:
    "Pick a company to see the LeetCode questions it asks, ranked by frequency, with difficulty, topics and how recently each one came up. Google, Amazon, Meta, Microsoft and 650+ more, free.",
};

export default async function CompaniesPage() {
  const { companies, questions } = await getCatalog();
  // Everything the browser needs, and nothing more: there are hundreds of these.
  const shown = companies.map(({ slug, name, totalQuestions, easyCount, mediumCount, hardCount, topFrequency }) => ({
    slug, name, totalQuestions, easyCount, mediumCount, hardCount, topFrequency,
  }));
  const updated = Math.max(0, ...companies.map((c) => c.lastSyncedAt?.getTime() ?? 0));

  return (
    <div>
      <BreadcrumbJsonLd items={[{ name: "Companies", path: "/companies" }]} />
      <PageHeader
        title="LeetCode questions by company"
        description="Pick a company to see the questions it asks, ranked by how often they come up."
        facts={[
          ["Companies", companies.length.toLocaleString("en-US")],
          ["Questions", questions.length.toLocaleString("en-US")],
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
        <CompanyExplorer companies={shown} />
      </Suspense>
    </div>
  );
}
