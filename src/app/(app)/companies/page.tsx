import type { Metadata } from "next";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { GitCompareArrows } from "lucide-react";
import { CompanyExplorer } from "@/components/companies/company-explorer";
import { PageHeader } from "@/components/shared/page-header";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { Button } from "@/components/ui/button";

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
      logoUrl: true,
      totalQuestions: true,
      easyCount: true,
      mediumCount: true,
      hardCount: true,
      topFrequency: true,
    },
  });

  return (
    <div>
      <BreadcrumbJsonLd items={[{ name: "Companies", path: "/companies" }]} />
      <PageHeader
        eyebrow="Explorer"
        title="LeetCode questions by company"
        description={`Pick a company to see the questions it asks, ranked by how often they come up. ${companies.length} companies.`}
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
