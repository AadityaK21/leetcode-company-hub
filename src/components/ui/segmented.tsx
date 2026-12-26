"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** One choice out of a few, with a solid block that slides to it. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  size = "sm",
  className,
}: {
  label: string;
  options: readonly { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "lg";
  className?: string;
}) {
  const group = React.useRef<HTMLDivElement>(null);
  const [block, setBlock] = React.useState<{ left: number; width: number } | null>(null);
  const [glide, setGlide] = React.useState(false);

  React.useLayoutEffect(() => {
    const el = group.current;
    if (!el) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>("[aria-pressed=true]");
      setBlock(on ? { left: on.offsetLeft, width: on.offsetWidth } : null);
    };
    measure();
    // Its size also changes when the font arrives.
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [value, options.length]);

  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setGlide(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      ref={group}
      role="group"
      aria-label={label}
      className={cn("relative flex w-fit rounded-md border border-border", size === "lg" ? "h-12" : "h-9", className)}
    >
      <span
        aria-hidden
        className={cn(
          "absolute -inset-y-px left-0 rounded-md bg-foreground",
          glide && "transition-[transform,width] duration-300 ease-out",
          !block && "opacity-0"
        )}
        style={{ width: block?.width, transform: `translateX(${block?.left ?? 0}px)` }}
      />
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative whitespace-nowrap font-medium transition-colors duration-200",
              size === "lg" ? "mono min-w-14 px-5 text-base" : "px-3 text-[13px]",
              on ? "text-background" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
