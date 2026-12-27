import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { planSize, readPlan } from "@/lib/plan";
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

  const company = sp.company
    ? await prisma.company.findUnique({
        where: { slug: sp.company },
        select: { id: true, slug: true, name: true, totalQuestions: true },
      })
    : null;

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
  const rows = await prisma.companyQuestion.findMany({
    where: {
      companyId: company.id,
      question: {
        ...(plan.free ? { isPremium: false } : {}),
        // Leave out what was solved before the plan began. Anything solved since
        // stays, so the days don't shuffle as you work through them.
        ...(userId
          ? {
              progress: {
                none: {
                  userId,
                  status: { in: ["SOLVED", "MASTERED"] },
                  solvedAt: { lt: new Date(`${plan.start}T00:00:00Z`) },
                },
              },
            }
          : {}),
      },
    },
    orderBy: [{ frequency: "desc" }, { question: { companies: { _count: "desc" } } }, { questionId: "asc" }],
    take: planSize(plan.days, plan.perDay),
    select: {
      question: {
        select: { id: true, slug: true, title: true, difficulty: true, isPremium: true, leetcodeUrl: true },
      },
    },
  });
  const questions = rows.map((r) => r.question);
  const solved = userId
    ? await prisma.progress.findMany({
        where: {
          userId,
          status: { in: ["SOLVED", "MASTERED"] },
          questionId: { in: questions.map((q) => q.id) },
        },
        select: { questionId: true },
      })
    : [];

  const { days, ...settings } = plan;
  return (
    <PlanView
      key={company.slug}
      company={company}
      settings={{ ...settings, company: company.slug }}
      days={days}
      dated={!!sp.start && !!sp.date}
      today={today}
      questions={questions}
      initialSolved={solved.map((s) => s.questionId)}
    />
  );
}
