import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { planSize, readPlan } from "@/lib/plan";
import { getCompany } from "@/lib/queries";
import { DONE, questionIdsWithStatus, solvedQuestionIds } from "@/lib/user-questions";
import { visitorDay } from "@/lib/visitor-day";
import { PlanStart } from "@/components/plan/plan-start";
import { PlanView } from "@/components/plan/plan-view";
import { PageHeader } from "@/components/shared/page-header";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = {
  title: "LeetCode Interview Plan by Company and Date",
  description:
    "Pick a company and your interview date and get a day-by-day LeetCode plan built from the questions it asks most. Add it to your calendar, share it, tick questions off. Free.",
};

export default async function PlanPage({ searchParams }: Props) {
  const [raw, session] = await Promise.all([searchParams, auth()]);
  const sp = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const userId = session?.user?.id ?? null;

  const company = sp.company ? await getCompany(sp.company) : null;

  if (!company) {
    return (
      <div>
        <PageHeader
          title="Interview plan"
          description="Pick a company and a date. You get a list for each day, starting with the questions it asks most."
        />
        <PlanStart />
      </div>
    );
  }

  const today = (await visitorDay())(new Date());
  const plan = readPlan(sp, today);
  const [{ asksByCompany }, before, solved] = await Promise.all([
    getCatalog(),
    // Leave out what was solved before the plan began. Anything solved since
    // stays, so the days don't shuffle as you work through them.
    userId ? questionIdsWithStatus(userId, DONE, new Date(`${plan.start}T00:00:00Z`)) : new Set<string>(),
    solvedQuestionIds(userId),
  ]);
  const questions = asksByCompany
    .get(company.id)!
    .filter(({ question: q }) => !(plan.free && q.isPremium) && !before.has(q.id))
    .sort(
      (a, b) =>
        b.frequency - a.frequency ||
        b.question.companiesCount - a.question.companiesCount ||
        (a.question.id < b.question.id ? -1 : 1)
    )
    .slice(0, planSize(plan.days, plan.perDay))
    .map(({ question: { id, slug, title, difficulty, isPremium, leetcodeUrl } }) => ({
      id, slug, title, difficulty, isPremium, leetcodeUrl,
    }));

  const { days, ...settings } = plan;
  return (
    <PlanView
      key={company.slug}
      company={{ slug: company.slug, name: company.name, totalQuestions: company.totalQuestions }}
      settings={{ ...settings, company: company.slug }}
      days={days}
      dated={!!sp.start && !!sp.date}
      today={today}
      questions={questions}
      initialSolved={questions.filter((q) => solved.has(q.id)).map((q) => q.id)}
    />
  );
}
