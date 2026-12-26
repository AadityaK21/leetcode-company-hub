"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ExternalLink, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import type { Difficulty } from "@prisma/client";
import { CompanyLogo } from "@/components/shared/company-logo";
import { CompanyPicker } from "@/components/shared/company-picker";
import { DifficultyBadge } from "@/components/shared/difficulty-badge";
import { PageHeader } from "@/components/shared/page-header";
import { postJson, useQuestionMutations } from "@/components/questions/use-question-mutations";
import { Button } from "@/components/ui/button";
import { countLabel } from "@/lib/site";
import { cn } from "@/lib/utils";

interface Company {
  slug: string;
  name: string;
}

interface MockQuestion {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  leetcodeUrl: string;
  topics: string[];
}

interface Round {
  company: Company | null;
  minutes: number;
  startedAt: number;
  /** Set once the round is over. */
  endedAt: number | null;
  questions: MockQuestion[];
  /** Question id to the moment it was finished. */
  done: Record<string, number>;
  saved: boolean;
}

const STORE = "companyhub:mock";
const LENGTHS = [30, 45, 60, 90];
const COUNTS = [1, 2, 3];

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * A timed round. It lives in this browser only, so a refresh, or a trip to
 * LeetCode and back, picks up where the clock is.
 */
export function MockInterview({ initialCompany }: { initialCompany: Company | null }) {
  const [round, setRound] = React.useState<Round | null>(null);

  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Round | null;
      // Coming from a company's page means a new round, unless one is running.
      if (saved && (!saved.endedAt || !initialCompany)) setRound(saved);
    } catch {
      localStorage.removeItem(STORE);
    }
  }, [initialCompany]);

  const update = React.useCallback((next: Round | null) => {
    setRound(next);
    if (next) localStorage.setItem(STORE, JSON.stringify(next));
    else localStorage.removeItem(STORE);
  }, []);

  if (!round) return <Setup initialCompany={initialCompany} onStart={update} />;
  if (round.endedAt) return <Results round={round} onChange={update} />;
  return <Running round={round} onChange={update} />;
}

function Setup({ initialCompany, onStart }: { initialCompany: Company | null; onStart: (r: Round) => void }) {
  const [company, setCompany] = React.useState(initialCompany);
  const [minutes, setMinutes] = React.useState(45);
  const [count, setCount] = React.useState(2);
  const [loading, setLoading] = React.useState(false);

  async function start() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ count: String(count) });
      if (company) params.set("company", company.slug);
      const res = await fetch(`/api/mock?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (!data.questions.length) throw new Error("This company has no free questions to use. Try another one.");
      onStart({
        company,
        minutes,
        startedAt: Date.now(),
        endedAt: null,
        questions: data.questions,
        done: {},
        saved: false,
      });
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Couldn't start. Check your connection.");
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Mock interview"
        description="Real questions, a running clock, and no hint about difficulty or topic until you finish."
      />
      <div className="max-w-xl space-y-7">
        <div>
          <p className="eyebrow mb-2">Company</p>
          {company ? (
            <div className="flex h-14 items-center gap-3 rounded-lg border border-border bg-card pl-3 pr-2">
              <CompanyLogo slug={company.slug} name={company.name} size={30} />
              <span className="flex-1 truncate font-semibold">{company.name}</span>
              <Button variant="ghost" size="icon" aria-label="Choose another company" onClick={() => setCompany(null)}>
                <X />
              </Button>
            </div>
          ) : (
            <>
              <CompanyPicker onPick={setCompany} />
              <p className="mt-2 text-sm text-muted-foreground">Leave it empty for a mix from every company.</p>
            </>
          )}
        </div>
        <Choice label="Minutes" options={LENGTHS} value={minutes} onChange={setMinutes} />
        <Choice label="Questions" options={COUNTS} value={count} onChange={setCount} />
        <Button variant="lime" size="lg" onClick={start} disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} Start the clock
        </Button>
      </div>
    </div>
  );
}

function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: number[];
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="eyebrow mb-2">{label}</p>
      <div className="flex gap-2">
        {options.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={n === value}
            onClick={() => onChange(n)}
            className={cn(
              "figure h-11 min-w-14 rounded-lg border px-4 font-semibold transition-colors duration-200",
              n === value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground"
            )}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

function Running({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  const end = round.startedAt + round.minutes * 60_000;
  const [now, setNow] = React.useState(() => Date.now());

  React.useEffect(() => {
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= end) onChange({ ...round, endedAt: end });
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [end, round, onChange]);

  const left = end - now;
  const low = left < 5 * 60_000;

  // The clock stays visible in the tab while you're on LeetCode.
  const label = clock(left);
  React.useEffect(() => {
    const title = document.title;
    return () => {
      document.title = title;
    };
  }, []);
  React.useEffect(() => {
    document.title = `${label} left · Mock interview`;
  }, [label]);

  function toggle(id: string) {
    const done = { ...round.done };
    if (done[id]) delete done[id];
    else done[id] = Date.now();
    onChange({ ...round, done });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="text-center">
        <h1 className="text-sm font-medium text-muted-foreground">
          {round.company ? `${round.company.name} mock interview` : "Mock interview"}
        </h1>
        <p
          role="timer"
          className={cn(
            "headline figure mt-2 text-[clamp(5rem,18vw,10rem)] transition-colors duration-500",
            low && "text-rose-600 dark:text-rose-400"
          )}
        >
          {label}
        </p>
        <div className="mx-auto mt-6 h-0.5 max-w-md overflow-hidden bg-border" aria-hidden>
          <div
            className={cn("h-full origin-left transition-transform duration-500 ease-linear", low ? "bg-rose-500" : "bg-lime")}
            style={{ transform: `scaleX(${Math.max(0, left / (round.minutes * 60_000))})` }}
          />
        </div>
      </div>

      <ol className="mt-12 border-t border-border">
        {round.questions.map((q, i) => (
          <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border py-5">
            <span className="figure w-6 text-muted-foreground">{i + 1}</span>
            <span className={cn("min-w-48 flex-1 text-xl font-medium tracking-tight", round.done[q.id] && "text-muted-foreground")}>
              {q.title}
            </span>
            <Button asChild variant="outline" size="sm">
              <a href={q.leetcodeUrl} target="_blank" rel="noreferrer">
                Open on LeetCode <ExternalLink />
              </a>
            </Button>
            <Button
              variant={round.done[q.id] ? "lime" : "outline"}
              size="sm"
              aria-pressed={!!round.done[q.id]}
              onClick={() => toggle(q.id)}
            >
              <Check /> {round.done[q.id] ? "Solved" : "I solved it"}
            </Button>
          </li>
        ))}
      </ol>

      <div className="mt-8 text-center">
        <Button size="lg" onClick={() => onChange({ ...round, endedAt: Date.now() })}>
          Finish interview
        </Button>
      </div>
    </div>
  );
}

function Results({ round, onChange }: { round: Round; onChange: (r: Round | null) => void }) {
  const { guard } = useQuestionMutations();
  const [saving, setSaving] = React.useState(false);
  const solved = round.questions.filter((q) => round.done[q.id]);
  const missed = round.questions.filter((q) => !round.done[q.id]);
  const used = clock((round.endedAt ?? round.startedAt) - round.startedAt);

  async function save() {
    if (!guard()) return;
    setSaving(true);
    try {
      await Promise.all([
        ...solved.map((q) => postJson("/api/progress", { questionId: q.id, status: "SOLVED" })),
        ...missed.map((q) => postJson("/api/revisions", { questionId: q.id, action: "schedule" })),
      ]);
      onChange({ ...round, saved: true });
      toast.success("Saved to your progress");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={`${solved.length} of ${round.questions.length} solved`}
        description={`${round.company ? `${round.company.name}, ` : ""}${used} used of ${countLabel(round.minutes, "minute")}.`}
      />
      <ol className="border-t border-border">
        {round.questions.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border py-5">
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full",
                round.done[q.id] ? "bg-lime text-lime-foreground" : "bg-secondary text-muted-foreground"
              )}
            >
              {round.done[q.id] ? <Check className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" />}
            </span>
            <div className="min-w-48 flex-1">
              <Link href={`/problems/${q.slug}`} className="text-lg font-medium tracking-tight hover:underline">
                {q.title}
              </Link>
              {q.topics.length > 0 && <p className="mt-0.5 text-sm text-muted-foreground">{q.topics.slice(0, 4).join(", ")}</p>}
            </div>
            <DifficultyBadge difficulty={q.difficulty} />
            <span className="figure w-24 text-right text-sm text-muted-foreground">
              {round.done[q.id] ? `at ${clock(round.done[q.id] - round.startedAt)}` : "not solved"}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button variant="lime" onClick={save} disabled={saving || round.saved}>
          {saving && <Loader2 className="animate-spin" />}
          {round.saved ? "Saved" : "Save to my progress"}
        </Button>
        <Button variant="outline" onClick={() => onChange(null)}>
          New interview
        </Button>
        {!round.saved && missed.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {missed.length === 1 ? "The one you missed goes" : "The ones you missed go"} to your revision list.
          </p>
        )}
      </div>
    </div>
  );
}
