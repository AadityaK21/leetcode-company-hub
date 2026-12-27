"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Button } from "@/components/ui/button";
import { daysBetween, formatDate, isDate, localToday } from "@/lib/plan";
import { countLabel } from "@/lib/site";

const KEY = "companyhub:plan";

/** Remember the plan on screen, so the plan page can offer it next time. */
export function savePlan(url: string, name: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ url, name }));
  } catch {
    // Storage is full or switched off. The plan still works, it just isn't remembered.
  }
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};
const stored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Your last plan, until its interview day has passed. */
function useSavedPlan() {
  const raw = React.useSyncExternalStore(subscribe, stored, () => null);
  return React.useMemo(() => {
    if (!raw) return null;
    try {
      // Plans saved before names were kept are only an address.
      const { url, name } = raw.startsWith("/plan?") ? { url: raw, name: undefined } : JSON.parse(raw);
      if (typeof url !== "string" || !url.startsWith("/plan?")) return null;
      const sp = new URLSearchParams(url.slice("/plan?".length));
      const [slug, start, date] = [sp.get("company"), sp.get("start"), sp.get("date")];
      const today = localToday();
      if (!slug || !isDate(start) || !isDate(date) || date < today) return null;
      return {
        url,
        slug,
        name: typeof name === "string" ? name : slug.replace(/(^|-)(\w)/g, (_, dash, c) => (dash && " ") + c.toUpperCase()),
        date,
        perDay: sp.get("perDay") ?? "3",
        day: daysBetween(start, today) + 1,
        days: daysBetween(start, date),
        left: daysBetween(today, date),
      };
    } catch {
      return null;
    }
  }, [raw]);
}

/** A way back into the plan you already have. Shows nothing if you have none. */
export function SavedPlanCard({ className }: { className?: string }) {
  const plan = useSavedPlan();
  if (!plan) return null;
  return (
    <div className={className}>
      <Link
        href={plan.url}
        className="card-enter group block rounded-2xl border border-border bg-card p-5 transition-colors duration-200 hover:border-foreground/40"
      >
        <span className="flex items-center gap-3.5">
          <CompanyLogo slug={plan.slug} name={plan.name} size={44} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-lg font-bold tracking-tight">Your {plan.name} plan</span>
            <span className="block text-sm text-muted-foreground">
              Interview on {formatDate(plan.date, { weekday: "long", month: "long", day: "numeric" })}
            </span>
          </span>
          <ArrowRight className="size-5 shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-1" />
        </span>
        <span className="mt-5 flex justify-between text-sm">
          <span className="font-semibold">
            {plan.left === 0 ? "It's today" : plan.day < 1 ? "Not started yet" : `Day ${plan.day} of ${plan.days}`}
          </span>
          <span className="text-muted-foreground">
            {plan.left > 0 ? `${countLabel(plan.left, "day")} left, ${plan.perDay} a day` : "Good luck!"}
          </span>
        </span>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-secondary">
          <span
            className="grow block h-full rounded-full bg-lime"
            style={{ width: `${Math.min(100, Math.max(0, (plan.day / Math.max(1, plan.days)) * 100))}%` }}
          />
        </span>
      </Link>
    </div>
  );
}

/** Opens your plan if you have one, or the page to make one. */
export function PlanButton() {
  const plan = useSavedPlan();
  return (
    <Button asChild>
      <Link href={plan?.url ?? "/plan"}>
        {plan ? `Your ${plan.name} plan` : "Make an interview plan"} <ArrowRight />
      </Link>
    </Button>
  );
}
