import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  easy: number;
  medium: number;
  hard: number;
  className?: string;
}

/**
 * The product's signature element: a segmented spectrum bar showing the
 * difficulty makeup of any set of questions at a glance.
 */
export function DifficultySpectrum({ easy, medium, hard, className }: Props) {
  const total = Math.max(1, easy + medium + hard);
  const seg = (n: number) => `${Math.max(n > 0 ? 2 : 0, (n / total) * 100)}%`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={cn("flex h-1 w-full gap-0.5", className)}
          role="img"
          aria-label={`${easy} easy, ${medium} medium, ${hard} hard`}
        >
          <div className="bg-easy" style={{ width: seg(easy) }} />
          <div className="bg-medium" style={{ width: seg(medium) }} />
          <div className="bg-hard" style={{ width: seg(hard) }} />
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <span className="mono">{easy} easy, {medium} medium, {hard} hard</span>
      </TooltipContent>
    </Tooltip>
  );
}
