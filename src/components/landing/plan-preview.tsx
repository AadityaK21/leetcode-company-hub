"use client";

import * as React from "react";
import { ArrowLink } from "@/components/landing/arrow-link";
import { planSize, revisionDays } from "@/lib/plan";
import { cn } from "@/lib/utils";

interface Curve {
  slug: string;
  name: string;
  total: number;
  curve: number[];
}

const W = 1000;
const H = 260;

/** Drag the days, watch how far down a company's list you get. */
export function PlanPreview({ companies }: { companies: Curve[] }) {
  const [slug, setSlug] = React.useState(companies[0]?.slug);
  const [days, setDays] = React.useState(21);
  const [perDay, setPerDay] = React.useState(3);
  const clip = React.useId();

  const company = companies.find((c) => c.slug === slug) ?? companies[0];
  if (!company) return null;
  const { curve } = company;
  const count = Math.min(planSize(days, perDay), curve.length);
  const revise = revisionDays(days);
  const x = (i: number) => (i / (curve.length - 1)) * W;
  const area = `M0,${H} ${curve.map((f, i) => `L${x(i).toFixed(1)},${(H - (f / 100) * H).toFixed(1)}`).join(" ")} L${W},${H} Z`;

  return (
    <div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-lg font-medium" role="group" aria-label="Company">
        {companies.map((c) => (
          <button
            key={c.slug}
            onClick={() => setSlug(c.slug)}
            aria-pressed={c.slug === company.slug}
            className={cn(
              "border-b-2 pb-1 transition-colors duration-300",
              c.slug === company.slug
                ? "border-lime text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {c.name}
          </button>
        ))}
      </div>

      <figure className="mt-8">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-44 w-full sm:h-60"
          role="img"
          aria-label={`${company.name}'s ${curve.length} most-asked questions from most to least frequent, with the first ${count} highlighted`}
        >
          <clipPath id={clip}>
            <rect
              width={W}
              height={H}
              className="origin-left transition-transform duration-500 ease-out"
              style={{ transform: `scaleX(${count / curve.length})` }}
            />
          </clipPath>
          <path d={area} className="fill-foreground/10" />
          <path d={area} className="fill-lime" clipPath={`url(#${clip})`} />
        </svg>
        <figcaption className="figure mt-3 flex justify-between text-sm text-muted-foreground">
          <span>Asked most</span>
          <span>Question {curve.length}</span>
        </figcaption>
      </figure>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Slider label="Days until your interview" value={days} min={3} max={60} onChange={setDays} />
        <Slider label="Questions a day" value={perDay} min={1} max={6} onChange={setPerDay} />
      </div>

      <p className="mt-8 max-w-xl text-lg">
        That gets you through {company.name}&apos;s{" "}
        <strong className="figure font-semibold text-lime">{count} most-asked questions</strong>
        {count >= company.total ? ", the whole list" : `, out of ${company.total.toLocaleString("en-US")}`}
        {revise > 0 ? `, with ${revise === 1 ? "a day" : `${revise} days`} left to revise.` : "."}
      </p>
      <ArrowLink href={`/plan?company=${company.slug}&days=${days}&perDay=${perDay}`} className="mt-6">
        Make this plan
      </ArrowLink>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm text-muted-foreground">
        {label}
        <span className="figure text-3xl font-medium tracking-tight text-foreground">{value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range mt-3"
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
      />
    </label>
  );
}
