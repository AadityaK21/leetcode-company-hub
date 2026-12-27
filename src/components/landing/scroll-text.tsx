import { Fragment, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

type Span = [from: number, to: number];

/**
 * Text that comes in letter by letter as you scroll. This only works out when each
 * letter moves; the motion itself is in globals.css. "story" lines are timed against
 * the pinned section, in percent of its scroll; the others against their own passage
 * up the window. Browsers without scroll timelines show the text as it is.
 */
export function ScrollText({
  children: text,
  enter,
  leave,
  heavy,
}: {
  children: string;
  enter: Span;
  leave?: Span;
  /** Letters also thicken as they arrive. For short, large words. */
  heavy?: boolean;
}) {
  const phase = leave ? "contain" : "cover";
  const last = Math.max(1, text.replaceAll(" ", "").length - 1);
  // Letters overlap: each takes a third of the whole stretch.
  const at = ([from, to]: Span, i: number) => {
    const each = (to - from) / 3;
    const start = from + ((to - from - each) * i) / last;
    return `${phase} ${start.toFixed(2)}% ${phase} ${(start + each).toFixed(2)}%`;
  };

  let i = -1;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, w) => (
          <Fragment key={w}>
            {w > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, l) => {
                i++;
                const animationRange = leave ? `${at(enter, i)}, ${at(leave, i)}` : at(enter, i);
                return (
                  <span
                    key={l}
                    className={cn("letter inline-block", heavy && "letter-heavy")}
                    style={{ animationRange } as CSSProperties}
                  >
                    {letter}
                  </span>
                );
              })}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  );
}
