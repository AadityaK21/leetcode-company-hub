"use client";

import * as React from "react";

/** How far you scroll for each beat, in window heights. About one flick of a wheel. */
const STRETCH = 0.36;
/** The first one is already up while the section slides in, so it gives way sooner. */
const HEAD_START = 0.2;
/** The last one opens a whole photo, so it stays put a little longer. */
const TAIL = 0.15;
/** A beat stays at least this long, so a fast scroll doesn't skip over it. */
const HOLD = 750;

/**
 * The page stops here while a few lines take turns. Scrolling only says whose turn
 * it is; each one then plays by itself. The motion is in globals.css under `.story`,
 * and people who have motion turned off get the lines one under another.
 */
export function Story({ beats, label }: { beats: React.ReactNode[]; label: string }) {
  const section = React.useRef<HTMLElement>(null);
  const [turn, setTurn] = React.useState(-1);
  const count = beats.length;

  React.useEffect(() => {
    let shown = -1;
    let timer = 0;

    const update = () => {
      const el = section.current;
      if (!el || timer) return;
      const { top, height } = el.getBoundingClientRect();
      const view = window.innerHeight;
      const goal = top > view * 0.4 ? -1 : Math.min(count - 1, Math.floor((Math.max(0, -top) / view + HEAD_START) / STRETCH));
      if (goal === shown) return;
      // Forward goes one by one. Going back, or leaving at the end, there's nothing to wait for.
      const leaving = -top > height - view * 1.1;
      shown = goal > shown && !leaving ? shown + 1 : goal;
      setTurn(shown);
      timer = window.setTimeout(() => {
        timer = 0;
        update();
      }, HOLD);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [count]);

  return (
    <section
      ref={section}
      className="story relative bg-black"
      style={{ "--travel": count * STRETCH - HEAD_START + TAIL } as React.CSSProperties}
      aria-label={label}
    >
      <div className="story-stage">
        {beats.map((beat, i) => (
          <div key={i} className="beat" data-turn={i === turn ? "now" : i < turn ? "past" : "next"}>
            {beat}
          </div>
        ))}
      </div>
    </section>
  );
}
