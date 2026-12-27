"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CompanyLogo } from "@/components/shared/company-logo";
import type { CompanyMatch } from "@/components/shared/company-picker";
import { useDebounce } from "@/hooks/use-debounce";

const MAX = 3;

/** Chip-based picker; selection lives in the URL so results are shareable. */
export function CompareBuilder({
  popular,
  chosen,
}: {
  /** Suggested until you type. */
  popular: CompanyMatch[];
  chosen: CompanyMatch[];
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [pending, startTransition] = React.useTransition();
  const [, nudge] = React.useState(0);

  // React 19 can miss an answer that arrives within a few milliseconds, and then the page never
  // changes. Any update makes it look again, so give it one now and then until the change is in.
  React.useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => nudge((n) => n + 1), 100);
    return () => clearInterval(timer);
  }, [pending]);

  const typed = query.trim();
  const term = useDebounce(typed, 150);
  const selected = chosen.map((c) => c.slug);

  const { data: matches, isPlaceholderData } = useQuery<CompanyMatch[]>({
    queryKey: ["company-search", term],
    queryFn: async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
      if (!res.ok) throw new Error("Search failed");
      return (await res.json()).companies;
    },
    enabled: term.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  function apply(slugs: string[]) {
    const params = new URLSearchParams();
    slugs.forEach((s) => params.append("c", s));
    startTransition(() => router.push(slugs.length ? `/compare?${params}` : "/compare"));
  }

  const suggestions = (typed && matches ? matches : popular).filter((c) => !selected.includes(c.slug)).slice(0, 8);

  return (
    <div className="space-y-4" aria-busy={pending}>
      {/* Selected chips */}
      <div className="flex flex-wrap items-center gap-2">
        {chosen.map((c) => (
          <span
            key={c.slug}
            className="flex items-center gap-2 rounded-full bg-primary py-1 pl-1 pr-2 text-sm font-medium text-primary-foreground"
          >
            <CompanyLogo slug={c.slug} name={c.name} size={22} />
            {c.name}
            <button
              onClick={() => apply(selected.filter((s) => s !== c.slug))}
              aria-label={`Remove ${c.name}`}
              className="rounded-full p-1 transition-colors hover:bg-primary-foreground/20"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        {chosen.length === 0 && (
          <span className="text-sm text-muted-foreground">
            Pick two or three companies.
          </span>
        )}
      </div>

      {/* Search + suggestions */}
      {selected.length < MAX && (
        <>
          <div className="flex h-12 items-center gap-3 rounded-full border border-border px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Add a company (${selected.length} of ${MAX})`}
              aria-label="Search companies to compare"
              className="h-full w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {typed && term === typed && matches && !isPlaceholderData && suggestions.length === 0 && (
              <p className="px-1 py-1 text-sm text-muted-foreground">No other company matches “{typed}”.</p>
            )}
            {suggestions.map((o) => (
              <button
                key={o.slug}
                onClick={() => {
                  apply([...selected, o.slug]);
                  setQuery("");
                }}
                className={cn(
                  "flip flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[13px] font-medium",
                )}
              >
                <Plus className="size-3" /> {o.name}
                <span className="mono text-xs text-muted-foreground">{o.totalQuestions}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
