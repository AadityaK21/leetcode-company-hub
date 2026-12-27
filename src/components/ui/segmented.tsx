"use client";

import * as React from "react";
import { Glide } from "@/components/shared/glide";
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
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("relative isolate flex w-fit rounded-full border border-border p-[3px]", size === "lg" ? "h-12" : "h-10", className)}
    >
      <Glide to="[aria-pressed=true]" className="bg-foreground" />
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "whitespace-nowrap rounded-full font-semibold transition-colors duration-200",
              size === "lg" ? "figure min-w-14 px-5 text-base" : "px-3.5 text-[13px]",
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
