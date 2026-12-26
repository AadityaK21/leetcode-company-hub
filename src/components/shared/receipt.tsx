import { cn } from "@/lib/utils";

export type Fact = [label: string, value: React.ReactNode];

/** Key numbers set like a till receipt: a name, a run of dots, a figure. */
export function Receipt({ facts, className }: { facts: Fact[]; className?: string }) {
  return (
    <dl className={cn("mono border-y border-dashed border-foreground/35 py-3 text-[13px] leading-7", className)}>
      {facts.map(([label, value], i) => (
        <div
          key={label}
          className="print flex items-center gap-2.5"
          style={{ animationDelay: `${180 + i * 110}ms` }}
        >
          <dt className="text-muted-foreground">{label}</dt>
          <span aria-hidden className="leader" />
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
