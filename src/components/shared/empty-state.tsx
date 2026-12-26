import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-start gap-3 border-y border-border py-14", className)}>
      <Icon className="size-6 text-muted-foreground" />
      <p className="headline text-3xl">{title}</p>
      <p className="max-w-md text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}
