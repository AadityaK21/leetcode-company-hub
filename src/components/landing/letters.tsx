import { Fragment, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Text cut into letters that can arrive one after another. When they do, and how,
 * is in globals.css under `.beat` and `.fill`. Screen readers get the plain text.
 */
export function Letters({ children: text, heavy }: { children: string; /** For short, large words: letters also thicken. */ heavy?: boolean }) {
  let i = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, w) => (
          <Fragment key={w}>
            {w > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, l) => (
                <span
                  key={l}
                  className={cn("letter inline-block", heavy && "letter-heavy")}
                  style={{ "--i": i++ } as CSSProperties}
                >
                  {letter}
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  );
}
