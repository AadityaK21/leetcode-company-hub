import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPlatformStats } from "@/lib/queries";
import { getInitialQuestions } from "@/lib/question-list";
import { pageLabel, parseQuestionFilters, questionListCanonical, type QuestionSearchParams } from "@/lib/question-filters";
import { PageHeader } from "@/components/shared/page-header";
import { QuestionTable } from "@/components/questions/question-table";
import { RandomPickButton } from "@/components/questions/random-pick-button";

interface Props {
  searchParams: Promise<QuestionSearchParams>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = parseQuestionFilters(await searchParams);
  const path = questionListCanonical("/problems", filters);
  return {
    title: `Most Asked LeetCode Interview Questions${pageLabel(path, filters)}`,
    description:
      "LeetCode problems ranked by how many companies ask them in interviews. Filter by topic and difficulty, see which companies ask each one, and track what you've solved. Free.",
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "CompanyHub", url: path },
  };
}

export default async function ProblemsPage({ searchParams }: Props) {
  const [sp, session] = await Promise.all([searchParams, auth()]);
  const filters = parseQuestionFilters(sp);
  const [topics, stats, initialQuestions] = await Promise.all([
    prisma.topic.findMany({
      orderBy: { questions: { _count: "desc" } },
      select: { slug: true, name: true },
    }),
    getPlatformStats(),
    getInitialQuestions(filters, session?.user?.id ?? null),
  ]);

  return (
    <div>
      <PageHeader
        title="Most asked LeetCode questions"
        description="Every question across every company, ranked by how many companies ask it."
        actions={<RandomPickButton variant="default" />}
        facts={[
          ["Questions", stats.questions.toLocaleString("en-US")],
          ["Companies", stats.companies.toLocaleString("en-US")],
          ["Topics", stats.topics.toLocaleString("en-US")],
        ]}
      />

      <QuestionTable
        topicOptions={topics}
        initialFilters={filters}
        initialQuestions={initialQuestions}
      />
    </div>
  );
}
