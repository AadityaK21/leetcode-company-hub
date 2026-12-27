import { DIFFICULTY_LABEL, cn } from "@/lib/utils";
import type { Difficulty } from "@prisma/client";

const COLOR: Record<Difficulty, string> = { EASY: "text-easy", MEDIUM: "text-medium", HARD: "text-hard" };

export function DifficultyBadge({ difficulty, className }: { difficulty: Difficulty; className?: string }) {
  return (
    <span className={cn("mono inline-flex shrink-0 items-center gap-2 text-[13px] font-semibold", COLOR[difficulty], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {DIFFICULTY_LABEL[difficulty]}
    </span>
  );
}
