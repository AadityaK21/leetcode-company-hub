"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CompanyLogo } from "@/components/shared/company-logo";
import { DifficultySpectrum } from "@/components/shared/difficulty-spectrum";
import { EmptyState } from "@/components/shared/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

export interface CompanyCardData {
  slug: string;
  name: string;
  totalQuestions: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
  topFrequency: number;
}

type SortKey = "questions" | "name" | "hard";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "questions", label: "Most questions" },
  { value: "name", label: "A to Z" },
  { value: "hard", label: "Most hard" },
];

const PAGE = 50;
/** Rows on the first screen come in one after another; later ones as you reach them. */
const FOLD = 12;
const COLUMNS = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 md:grid-cols-[2.5rem_minmax(0,1fr)_8rem_repeat(3,3.5rem)_4.5rem]";

export function CompanyExplorer({ companies }: { companies: CompanyCardData[] }) {
  const searchParams = useSearchParams();
  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const [sort, setSort] = React.useState<SortKey>("questions");
  const [visible, setVisible] = React.useState(PAGE);

  // Kept in the address, so it's still there when you come back from a company.
  const typed = useDebounce(query.trim(), 300);
  React.useEffect(() => {
    window.history.replaceState(null, "", typed ? `/companies?q=${encodeURIComponent(typed)}` : "/companies");
  }, [typed]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = companies.filter((c) => !q || c.name.toLowerCase().includes(q));
    switch (sort) {
      case "name":
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      case "hard":
        return [...list].sort((a, b) => b.hardCount - a.hardCount);
      default:
        return [...list].sort((a, b) => b.totalQuestions - a.totalQuestions);
    }
  }, [companies, query, sort]);

  return (
    <div>
      <div className="sticky top-14 z-20 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-background py-3">
        <label className="flex h-9 min-w-52 flex-1 items-center gap-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE);
            }}
            placeholder={`Search ${companies.length} companies`}
            aria-label="Search companies"
            className="h-9 border-none bg-transparent px-0 text-base shadow-none"
          />
        </label>
        <Segmented label="Sort companies" options={SORTS} value={sort} onChange={setSort} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies found"
          description={
            companies.length === 0
              ? "The company list didn't load. Refresh the page to try again."
              : `Nothing matches “${query}”. Try a shorter search.`
          }
        />
      ) : (
        <>
          <div className={`${COLUMNS} eyebrow hidden border-b border-border px-3 py-2.5 md:grid`} aria-hidden>
            <span>No.</span>
            <span>Company</span>
            <span>Mix</span>
            <span className="text-right">Easy</span>
            <span className="text-right">Med.</span>
            <span className="text-right">Hard</span>
            <span className="text-right">Total</span>
          </div>
          <ul>
            {filtered.slice(0, visible).map((c, i) => (
              <li
                key={c.slug}
                className={cn("border-b border-border motion-reduce:animate-none", i < FOLD ? "card-enter" : "row-enter")}
                style={i < FOLD ? ({ animationDelay: `${i * 40}ms`, "--d": `${i * 40}ms` } as React.CSSProperties) : undefined}
              >
                <Link href={`/companies/${c.slug}`} className={`${COLUMNS} flip px-2 py-3 sm:px-3`}>
                  <span className="mono hidden text-[13px] text-muted-foreground md:block">{String(i + 1).padStart(3, "0")}</span>
                  <span className="flex min-w-0 items-center gap-3.5">
                    <CompanyLogo slug={c.slug} name={c.name} size={32} />
                    <span className="truncate text-lg font-semibold tracking-tight">{c.name}</span>
                  </span>
                  <DifficultySpectrum easy={c.easyCount} medium={c.mediumCount} hard={c.hardCount} className="hidden md:flex" />
                  <Count n={c.easyCount} />
                  <Count n={c.mediumCount} />
                  <Count n={c.hardCount} />
                  <span className="mono text-right text-[15px] font-semibold">
                    {c.totalQuestions.toLocaleString("en-US")}
                    <span className="sr-only"> questions</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {visible < filtered.length && (
            <div className="flex justify-center pt-8">
              <Button variant="outline" onClick={() => setVisible((v) => v + PAGE)}>
                Show more ({filtered.length - visible} remaining)
              </Button>
            </div>
          )}
        </>
      )}

      <CompanyIndex companies={companies} />
    </div>
  );
}

function Count({ n }: { n: number }) {
  return (
    <span aria-hidden className="mono hidden text-right text-[13px] text-muted-foreground md:block">
      {n.toLocaleString("en-US")}
    </span>
  );
}

/** Every company as a plain link: quick to scan, and reachable by search engines. */
const CompanyIndex = React.memo(function CompanyIndex({ companies }: { companies: CompanyCardData[] }) {
  const sorted = [...companies].sort((a, b) => a.name.localeCompare(b.name, "en"));
  if (sorted.length === 0) return null;
  return (
    <details className="mt-16 border-y border-border py-5">
      <summary className="cursor-pointer text-lg font-medium tracking-tight">All {sorted.length} companies, A to Z</summary>
      <ul className="mt-4 columns-2 gap-6 text-sm text-muted-foreground sm:columns-3 lg:columns-4">
        {sorted.map((c) => (
          <li key={c.slug} className="truncate py-1">
            <a href={`/companies/${c.slug}`} className="hover:text-foreground hover:underline">
              {c.name}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
});
