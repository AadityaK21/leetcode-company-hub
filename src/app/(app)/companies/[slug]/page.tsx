import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { CalendarCheck, ExternalLink, Timer } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCompanyTopicDistribution } from "@/lib/queries";
import { getInitialQuestions } from "@/lib/question-list";
import { pageLabel, parseQuestionFilters, questionListCanonical, type QuestionSearchParams } from "@/lib/question-filters";
import { countLabel, levelsLabel, listLabel } from "@/lib/site";
import { CompanyLogo } from "@/components/shared/company-logo";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { DifficultySpectrum } from "@/components/shared/difficulty-spectrum";
import { QuestionTable } from "@/components/questions/question-table";
import { CompanySummary } from "@/components/companies/company-summary";
import { CompanyBookmarkButton } from "@/components/companies/company-bookmark-button";
import { RandomPickButton } from "@/components/questions/random-pick-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<QuestionSearchParams>;
}

const getCompany = cache((slug: string) => prisma.company.findUnique({ where: { slug } }));

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const company = await getCompany(slug);
  if (!company) notFound();

  const [topics, sp] = await Promise.all([getCompanyTopicDistribution(company.id), searchParams]);
  const filters = parseQuestionFilters(sp);
  const { name, totalQuestions: total } = company;
  const path = questionListCanonical(`/companies/${slug}`, filters);
  return {
    title: `${name} LeetCode Questions${total >= 10 ? `: ${total.toLocaleString("en-US")} Ranked by Frequency` : ""}${pageLabel(path, filters)}`,
    description: [
      `${countLabel(total, "LeetCode question")} asked at ${name}, ranked by frequency: ${levelsLabel(company)}.`,
      topics.length > 0 && `Top topics: ${listLabel(topics.slice(0, 3).map((t) => t.name))}.`,
      "Free, with progress tracking.",
    ]
      .filter(Boolean)
      .join(" "),
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "CompanyHub", url: path },
  };
}

export default async function CompanyPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const company = await getCompany(slug);
  if (!company) notFound();

  const [sp, session] = await Promise.all([searchParams, auth()]);
  const filters = parseQuestionFilters(sp);
  const [topics, initialQuestions] = await Promise.all([
    getCompanyTopicDistribution(company.id),
    getInitialQuestions(filters, session?.user?.id ?? null, company.slug),
  ]);
  const maxTopic = Math.max(1, ...topics.map((t) => t.count));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
          <CompanyLogo slug={company.slug} name={company.name} size={60} className="rounded-xl border border-border" />
          <div className="min-w-52 flex-1">
            <h1 className="headline text-4xl sm:text-5xl">
              {company.name} LeetCode questions
            </h1>
            <p className="figure mt-2.5 text-sm text-muted-foreground">
              {countLabel(company.totalQuestions, "question")}
              {company.lastSyncedAt && ` · updated ${company.lastSyncedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="lime">
              <Link href={`/plan?company=${company.slug}`}>
                <CalendarCheck /> Make a plan
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href={`/mock?company=${company.slug}`}>
                <Timer /> Mock interview
              </Link>
            </Button>
            <RandomPickButton company={company.slug} />
            <CompanyBookmarkButton companyId={company.id} />
            <Button asChild variant="outline" size="sm">
              <a
                href={`https://leetcode.com/company/${company.slug}/`}
                target="_blank"
                rel="noreferrer"
              >
                LeetCode <ExternalLink />
              </a>
            </Button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 border-t border-border pt-6 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
          {/* Difficulty */}
          <div>
            <p className="eyebrow mb-3">Difficulty split</p>
            <DifficultySpectrum
              easy={company.easyCount}
              medium={company.mediumCount}
              hard={company.hardCount}
              className="h-2.5"
            />
            <div className="mt-3 flex gap-2">
              <Badge variant="easy">{company.easyCount.toLocaleString("en-US")} Easy</Badge>
              <Badge variant="medium">{company.mediumCount.toLocaleString("en-US")} Medium</Badge>
              <Badge variant="hard">{company.hardCount.toLocaleString("en-US")} Hard</Badge>
            </div>
          </div>

          {/* Topic distribution */}
          {topics.length > 0 && (
            <div>
              <p className="eyebrow mb-3">Most asked topics</p>
              <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
                {topics.slice(0, 8).map((t) => (
                  <div key={t.slug} className="flex items-center gap-2 text-xs">
                    <span className="w-28 truncate text-muted-foreground">{t.name}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-lime"
                        style={{ width: `${(t.count / maxTopic) * 100}%` }}
                      />
                    </div>
                    <span className="figure w-9 text-right text-muted-foreground">{t.count.toLocaleString("en-US")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Questions (with in-table topic chips) */}
      <QuestionTable
        company={company.slug}
        showRecency
        topicOptions={topics}
        initialFilters={filters}
        initialQuestions={initialQuestions}
      />

      <CompanySummary company={company} topics={topics} />
      <BreadcrumbJsonLd
        items={[
          { name: "Companies", path: "/companies" },
          { name: company.name, path: `/companies/${company.slug}` },
        ]}
      />
    </div>
  );
}
