"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowRight, Search } from "lucide-react";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

export interface CompanyMatch {
  slug: string;
  name: string;
  totalQuestions: number;
}

/**
 * Type a few letters, pick a company. "photo" is the large one on the home
 * page's picture; "field" looks like the other form fields.
 */
export function CompanyPicker({
  variant = "field",
  initialName = "",
  onPick,
  onUnmatched,
}: {
  variant?: "photo" | "field";
  initialName?: string;
  onPick: (company: CompanyMatch) => void;
  /** Enter was pressed with nothing to pick. */
  onUnmatched?: (typed: string) => void;
}) {
  const listId = React.useId();
  const [query, setQuery] = React.useState(initialName);
  const [active, setActive] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const typed = query.trim();
  const term = useDebounce(typed, 150);

  const { data } = useQuery<CompanyMatch[]>({
    queryKey: ["company-search", term],
    queryFn: async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
      if (!res.ok) throw new Error("Search failed");
      return (await res.json()).companies;
    },
    enabled: open && term.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
  const matches = typed ? (data ?? []) : [];
  const showing = open && matches.length > 0;
  const photo = variant === "photo";

  function pick(company: CompanyMatch) {
    setQuery(company.name);
    setOpen(false);
    onPick(company);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const match = matches[active];
    if (match && term === typed) pick(match);
    else onUnmatched?.(typed);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") setOpen(false);
    if (!showing || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
  }

  return (
    <form
      onSubmit={submit}
      className="relative flex w-full items-center"
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        setOpen(false);
        if (!photo) setQuery(initialName);
      }}
    >
      {!photo && <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />}
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={(e) => {
          setOpen(true);
          if (!photo) e.target.select();
        }}
        onKeyDown={onKeyDown}
        placeholder="Which company?"
        aria-label="Search for a company"
        role="combobox"
        aria-expanded={showing}
        aria-controls={listId}
        aria-activedescendant={showing ? `${listId}-${active}` : undefined}
        autoComplete="off"
        className={cn(
          "min-w-0 flex-1 outline-none transition-colors",
          photo
            ? "h-14 border border-white/60 bg-black/25 px-5 text-base font-medium text-white placeholder:text-white/70 focus:border-white focus:bg-black/45"
            : "h-10 rounded-lg border border-input bg-card pl-9 pr-3 text-sm font-medium placeholder:text-muted-foreground focus:border-foreground/50"
        )}
      />
      {photo && (
        <button
          type="submit"
          aria-label="Show questions"
          className="group -ml-px grid size-14 shrink-0 place-items-center rounded-full border border-white/60 text-white transition-colors duration-300 hover:bg-white hover:text-black"
        >
          <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </button>
      )}
      {showing && (
        <ul
          id={listId}
          role="listbox"
          className={cn(
            "card-enter absolute inset-x-0 z-30 border p-1.5 shadow-2xl",
            photo
              ? "bottom-full mb-2 mr-14 border-white/25 bg-[#101815] text-white"
              : "top-full mt-1.5 rounded-lg border-border bg-popover"
          )}
        >
          {matches.map((m, i) => (
            <li
              key={m.slug}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(m);
              }}
              className={cn(
                "flex cursor-pointer items-center gap-3 px-2.5 py-2 text-sm transition-colors",
                !photo && "rounded-md",
                i === active && (photo ? "bg-white/10" : "bg-accent")
              )}
            >
              <CompanyLogo slug={m.slug} name={m.name} size={24} />
              <span className="min-w-0 flex-1 truncate font-medium">{m.name}</span>
              <span className={cn("figure", photo ? "text-white/65" : "text-muted-foreground")}>
                {m.totalQuestions.toLocaleString("en-US")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
