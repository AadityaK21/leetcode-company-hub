import { RollingNumber } from "@/components/shared/rolling-number";
import { cn } from "@/lib/utils";

export type Fact = [label: string, value: React.ReactNode, className?: string];

/** Key numbers set like a till receipt: a name, a run of dots, a figure. */
export function Receipt({ facts, className }: { facts: Fact[]; className?: string }) {
  return (
    <dl className={cn("mono border-y border-border py-3 text-[15px] leading-8", className)}>
      {facts.map(([label, value, tone], i) => (
        <div
          key={label}
          className="card-enter flex items-center gap-2.5"
          style={{ animationDelay: `${180 + i * 70}ms` }}
        >
          <dt className="text-muted-foreground">{label}</dt>
          <span aria-hidden className="leader" />
          <dd className={cn("font-semibold", tone)}>{typeof value === "string" && /^[\d,]+$/.test(value) ? <RollingNumber value={value} /> : value}</dd>
        </div>
      ))}
    </dl>
  );
}
