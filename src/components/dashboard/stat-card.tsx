import { formatNumber } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

/** One number in the ruled strip across the dashboard. */
export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  iconClassName,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  hint?: string;
  iconClassName?: string;
}) {
  return (
    <div className="border-border p-4 [&:nth-child(-n+2)]:border-b [&:nth-child(even)]:border-l sm:p-5 lg:[&:nth-child(-n+2)]:border-b-0 lg:[&:not(:first-child)]:border-l">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">{label}</p>
        <Icon className={iconClassName ?? "size-4 text-muted-foreground"} />
      </div>
      <p className="headline figure mt-6 text-5xl sm:text-6xl">
        {typeof value === "number" ? formatNumber(value) : value}
      </p>
      {hint && <p className="mono mt-2 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
