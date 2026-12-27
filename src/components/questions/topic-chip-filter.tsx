"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TopicChipOption {
  slug: string;
  name: string;
}

const SHOWN = 12;

/**
 * Controlled, multi-select topic chips. Shows the most common topics, with the
 * rest behind "All topics" and a search box. The parent owns `selected`, so
 * toggling a chip refilters in place without any navigation or reload.
 */
export function TopicChipFilter({
  options,
  selected,
  onChange,
}: {
  options: TopicChipOption[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  if (options.length === 0) return null;

  const toggle = (slug: string) =>
    onChange(selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug]);

  const term = search.trim().toLowerCase();
  const visible = open
    ? options.filter((t) => t.name.toLowerCase().includes(term))
    : options.filter((t, i) => i < SHOWN || selected.includes(t.slug));

  return (
    <div className="mb-5 space-y-3">
      {open && (
        <label className="card-enter flex h-9 max-w-xs items-center gap-2 rounded-full border border-border px-3 text-sm focus-within:border-foreground/40">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a topic"
            aria-label="Find a topic"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </label>
      )}
      <div
        // On a phone the row swipes sideways, so the questions stay near the top.
        className={cn(
          "flex gap-1.5 sm:flex-wrap",
          open ? "flex-wrap" : "max-sm:-mx-4 max-sm:overflow-x-auto max-sm:whitespace-nowrap max-sm:px-4 max-sm:[scrollbar-width:none]"
        )}
        role="group"
        aria-label="Filter by topic"
      >
        {visible.map((t) => (
          <button
            key={t.slug}
            type="button"
            onClick={() => toggle(t.slug)}
            aria-pressed={selected.includes(t.slug)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors duration-200",
              selected.includes(t.slug)
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
            )}
          >
            {t.name}
          </button>
        ))}
        {open && visible.length === 0 && (
          <p className="py-1 text-sm text-muted-foreground">No topic called “{search}”.</p>
        )}
        {options.length > SHOWN && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => {
              setOpen(!open);
              setSearch("");
            }}
            className="px-2.5 py-1 text-[13px] font-semibold underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
          >
            {open ? "Show fewer" : `All ${options.length} topics`}
          </button>
        )}
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="px-2.5 py-1 text-[13px] font-semibold text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
