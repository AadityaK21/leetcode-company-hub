"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarPlus, Check, Link2, Lock, Minus, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import type { Difficulty } from "@prisma/client";
import { savePlan } from "@/components/plan/saved-plan";
import { CompanyLogo } from "@/components/shared/company-logo";
import { CompanyPicker } from "@/components/shared/company-picker";
import { PageTitle } from "@/components/shared/page-header";
import { DifficultyBadge } from "@/components/shared/difficulty-badge";
import { useQuestionMutations } from "@/components/questions/use-question-mutations";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { calendarFile } from "@/lib/calendar-file";
import { PLAN_LIMITS, addDays, daysBetween, formatDate, isDate, localToday, planUrl, type PlanSettings } from "@/lib/plan";
import { SITE_URL, countLabel } from "@/lib/site";
import { cn } from "@/lib/utils";

interface PlanQuestion {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  isPremium: boolean;
  leetcodeUrl: string;
}

export function PlanView({
  company,
  settings,
  days,
  dated,
  today: serverToday,
  questions,
  initialSolved,
}: {
  company: { slug: string; name: string; totalQuestions: number };
  settings: PlanSettings;
  days: number;
  /** The address already says when the plan starts and ends. */
  dated: boolean;
  /** The visitor's date as the server sees it. */
  today: string;
  questions: PlanQuestion[];
  initialSolved: string[];
}) {
  const router = useRouter();
  const { setStatus, guard } = useQuestionMutations();
  const [pending, startTransition] = React.useTransition();
  const [solved, setSolved] = React.useState(() => new Set(initialSolved));
  const [today, setToday] = React.useState(serverToday);

  const url = planUrl(settings);
  React.useEffect(() => {
    const now = localToday();
    setToday(now);
    if (dated || now === settings.start) {
      // Give a new plan its full address, so it can be shared and doesn't move with the days.
      if (!dated) window.history.replaceState(null, "", url);
      savePlan(url, company.name);
    } else {
      router.replace(planUrl({ ...settings, start: now, date: addDays(now, days) }), { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `url` stands for every setting
  }, [url, dated]);

  // Two changes in a row build on each other, even while the first is still loading.
  const wanted = React.useRef(settings);
  React.useEffect(() => {
    wanted.current = settings;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `url` stands for every setting
  }, [url]);
  const change = (next: Partial<PlanSettings>) => {
    wanted.current = { ...wanted.current, ...next };
    startTransition(() => router.replace(planUrl(wanted.current), { scroll: false }));
  };

  function toggle(q: PlanQuestion) {
    if (!guard()) return;
    const done = !solved.has(q.id);
    const mark = (on: boolean) =>
      setSolved((s) => {
        const next = new Set(s);
        if (on) next.add(q.id);
        else next.delete(q.id);
        return next;
      });
    mark(done);
    setStatus.mutate({ questionId: q.id, status: done ? "SOLVED" : "TODO" }, { onError: () => mark(!done) });
  }

  const { start, date, perDay, free } = settings;
  const schedule = Array.from({ length: days }, (_, i) => ({
    date: addDays(start, i),
    questions: questions.slice(i * perDay, (i + 1) * perDay),
  }));
  const revising = schedule.filter((d) => d.questions.length === 0).length;
  const doneCount = questions.filter((q) => solved.has(q.id)).length;
  const behind = schedule
    .filter((d) => d.date < today)
    .flatMap((d) => d.questions)
    .filter((q) => !solved.has(q.id)).length;
  const daysLeft = daysBetween(today, date);

  function downloadCalendar() {
    const file = calendarFile(
      `${company.name} interview plan`,
      schedule.map((d) => ({
        date: d.date,
        title: d.questions.length
          ? `${company.name} prep: ${countLabel(d.questions.length, "question")}`
          : `${company.name} prep: revise`,
        notes: d.questions.length
          ? d.questions.map((q) => `${q.title}\n${q.leetcodeUrl}`).join("\n\n")
          : `Go back over what was hard.\n${SITE_URL}/revisions`,
      }))
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([file], { type: "text/calendar" }));
    link.download = `${company.slug}-interview-plan.ics`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast.success("Downloaded. Open the file to add it to your calendar.");
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4 pt-2 lg:pt-6">
        <CompanyLogo slug={company.slug} name={company.name} size={60} className="rounded-xl border border-border" />
        <div className="min-w-60 flex-1">
          <PageTitle className="text-[clamp(2.4rem,4.6vw,4rem)]">{`${company.name} interview plan`}</PageTitle>
          <p className="mt-2.5 text-muted-foreground">
            {countLabel(questions.length, "question")} over {countLabel(days - revising, "day")}
            {revising > 0 && `, then ${countLabel(revising, "day")} to revise`}. Interview on{" "}
            {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={downloadCalendar}>
            <CalendarPlus /> Add to calendar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(`${window.location.origin}${url}`);
              toast.success("Link copied");
            }}
          >
            <Link2 /> Copy link
          </Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-5 lg:grid-cols-[1.4fr_1fr_auto_auto]">
        <div className="col-span-2 sm:col-span-1">
          <p className="eyebrow mb-1.5">Company</p>
          <CompanyPicker
            initialName={company.name}
            onPick={(c) => c.slug !== company.slug && change({ company: c.slug })}
          />
        </div>
        <label className="col-span-2 sm:col-span-1">
          <span className="eyebrow mb-1.5 block">Interview date</span>
          <DateInput
            value={date}
            min={addDays(start, PLAN_LIMITS.days.min)}
            max={addDays(start, PLAN_LIMITS.days.max)}
            onPick={(next) => change({ date: next })}
          />
        </label>
        <div>
          <p className="eyebrow mb-1.5">Questions a day</p>
          <div className="flex h-10 w-fit items-center rounded-full border border-input">
            <StepButton label="Fewer a day" disabled={perDay <= PLAN_LIMITS.perDay.min} onClick={() => change({ perDay: perDay - 1 })}>
              <Minus className="size-4" />
            </StepButton>
            <span className="figure w-8 text-center text-sm font-semibold" aria-live="polite">{perDay}</span>
            <StepButton label="More a day" disabled={perDay >= PLAN_LIMITS.perDay.max} onClick={() => change({ perDay: perDay + 1 })}>
              <Plus className="size-4" />
            </StepButton>
          </div>
        </div>
        <label className="flex cursor-pointer flex-col">
          <span className="eyebrow mb-1.5">Skip Premium</span>
          <span className="flex h-10 items-center">
            <Switch checked={free} onCheckedChange={(on) => change({ free: on })} aria-label="Skip LeetCode Premium questions" />
          </span>
        </label>
      </div>

      <div className={cn("transition-opacity duration-200", pending && "opacity-50")} aria-busy={pending}>
        <div className="mt-6 max-w-xl">
          <div className="mono mb-2 flex justify-between text-sm">
            <span className="font-medium">
              {doneCount} of {questions.length} solved
            </span>
            <span className="text-muted-foreground">
              {behind > 0
                ? `${behind} to catch up on`
                : daysLeft > 0
                  ? `${countLabel(daysLeft, "day")} left`
                  : daysLeft === 0
                    ? "It's today. Good luck!"
                    : "Finished"}
            </span>
          </div>
          <Progress value={questions.length ? (doneCount / questions.length) * 100 : 0} />
        </div>

        <ol className="mt-8 border-t border-border">
          {schedule.map((day, i) => {
            const isToday = day.date === today;
            return (
              <li
                key={day.date}
                className={cn(
                  "grid grid-cols-1 gap-x-8 gap-y-3 border-b border-border py-5 sm:grid-cols-[9.5rem_1fr]",
                  day.date < today && day.questions.every((q) => solved.has(q.id)) && "opacity-55"
                )}
              >
                <div className="flex items-baseline gap-3 sm:block">
                  <p className={cn("font-semibold", isToday && "w-fit rounded-full bg-foreground px-2.5 text-background")}>{isToday ? "Today" : `Day ${i + 1}`}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(day.date, { weekday: "short", month: "short", day: "numeric" })}
                  </p>
                </div>
                {day.questions.length === 0 ? (
                  <Link
                    href="/revisions"
                    className="flex items-center gap-3 self-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <RotateCcw className="size-4" /> Go back over what was hard
                  </Link>
                ) : (
                  <ul>
                    {day.questions.map((q) => (
                      <QuestionLine key={q.id} question={q} solved={solved.has(q.id)} onToggle={() => toggle(q)} />
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>

        <p className="mt-6 text-sm text-muted-foreground">
          Questions are in the order {company.name} asks them most.{" "}
          <Link href={`/companies/${company.slug}`} className="font-medium text-foreground underline underline-offset-4">
            See all {company.totalQuestions.toLocaleString("en-US")}
          </Link>
        </p>
      </div>
    </div>
  );
}

/** Typing a date by hand passes through other real dates ("2" on the way to "24"), so this waits until you're done. */
function DateInput({
  value,
  min,
  max,
  onPick,
}: {
  value: string;
  min: string;
  max: string;
  onPick: (date: string) => void;
}) {
  const box = React.useRef<HTMLInputElement>(null);
  const timer = React.useRef<number | undefined>(undefined);
  const typed = React.useRef(false);

  // Follow the plan, but never write over a date that's still being typed.
  React.useEffect(() => {
    if (box.current && timer.current === undefined) box.current.value = value;
  }, [value]);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  function finish(leaving: boolean) {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    const next = box.current?.value;
    if (next === undefined || next === value) return;
    if (isDate(next) && next >= min && next <= max) return onPick(next);
    if (!leaving) return;
    box.current!.value = value;
    if (next) {
      const day = (d: string) => formatDate(d, { month: "short", day: "numeric", year: "numeric" });
      toast.error(`Pick a date from ${day(min)} to ${day(max)}`);
    }
  }

  return (
    <input
      ref={box}
      type="date"
      defaultValue={value}
      min={min}
      max={max}
      onPointerDown={() => (typed.current = false)}
      onKeyDown={(e) => {
        typed.current = true;
        if (e.key === "Enter") finish(false);
      }}
      onChange={() => {
        window.clearTimeout(timer.current);
        // The browser itself gives you a second to type the next digit.
        timer.current = window.setTimeout(() => finish(false), typed.current ? 1000 : 200);
      }}
      onBlur={() => finish(true)}
      className="figure h-10 w-full rounded-full border border-input bg-background px-3 text-sm font-medium outline-none transition-colors focus:border-foreground/50"
    />
  );
}

function StepButton({ label, ...props }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-10 place-items-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
      {...props}
    />
  );
}

function QuestionLine({
  question: q,
  solved,
  onToggle,
}: {
  question: PlanQuestion;
  solved: boolean;
  onToggle: () => void;
}) {
  return (
    <li className="flip -mx-2 flex items-center gap-3 rounded-sm px-2 py-1">
      <button
        onClick={onToggle}
        aria-label={`${solved ? "Mark as not solved" : "Mark as solved"}: ${q.title}`}
        aria-pressed={solved}
        className={cn(
          "relative grid size-5 shrink-0 place-items-center rounded-sm border transition-[background-color,border-color,transform] duration-200 before:absolute before:-inset-2.5 before:content-[''] active:scale-90",
          solved ? "border-lime bg-lime text-lime-foreground" : "border-foreground/30 hover:border-foreground"
        )}
      >
        {solved && <Check className="size-3.5 animate-check-pop motion-reduce:animate-none" strokeWidth={3} />}
      </button>
      <Link
        href={`/problems/${q.slug}`}
        prefetch={false}
        className={cn(
          "min-w-0 flex-1 truncate py-1 font-medium",
          solved && "text-muted-foreground"
        )}
      >
        {q.title}
      </Link>
      {q.isPremium && <Lock className="size-3.5 shrink-0 text-medium" aria-label="LeetCode Premium" />}
      <DifficultyBadge difficulty={q.difficulty} />
    </li>
  );
}
