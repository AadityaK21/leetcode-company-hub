"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowUpDown,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileCode2,
  Lock,
  MoreHorizontal,
  NotebookPen,
  ShieldCheck,
  RotateCcw,
  SearchX,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DifficultyBadge } from "@/components/shared/difficulty-badge";
import { FrequencyMeter } from "@/components/shared/frequency-meter";
import { EmptyState } from "@/components/shared/empty-state";
import { TopicChipFilter, type TopicChipOption } from "@/components/questions/topic-chip-filter";
import { useDebounce } from "@/hooks/use-debounce";
import { useQuestionMutations } from "@/components/questions/use-question-mutations";
import {
  DIFFICULTIES,
  RECENCY,
  STATUSES,
  parseQuestionFilters,
  questionFiltersToQuery,
  type QuestionFilters,
  type QuestionRow,
  type QuestionsResponse,
  type SortKey,
} from "@/lib/question-filters";

interface Props {
  company?: string;
  sheet?: string;
  showRecency?: boolean;
  /** When provided, renders the multi-select topic chip row above the table. */
  topicOptions?: TopicChipOption[];
  /** The filters the server used for `initialQuestions`. */
  initialFilters: QuestionFilters;
  /** Rows loaded on the server, so they are in the HTML. */
  initialQuestions?: { data: QuestionsResponse; loadedAt: number };
}

export function QuestionTable({
  company,
  sheet,
  showRecency,
  topicOptions,
  initialFilters,
  initialQuestions,
}: Props) {
  // Start from the address, not from `initialFilters`: after pressing Back the page itself is an
  // older copy, from before you filtered. The rows it came with only fit if the two agree.
  const searchParams = useSearchParams();
  const [f0] = React.useState(() => parseQuestionFilters(Object.fromEntries(searchParams)));
  const [rowsFit] = React.useState(() => questionFiltersToQuery(f0) === questionFiltersToQuery(initialFilters));
  const [q, setQ] = React.useState(f0.q);
  const [difficulty, setDifficulty] = React.useState(f0.difficulty);
  const [status, setStatus] = React.useState(f0.status);
  const [recency, setRecency] = React.useState(f0.recency);
  const [topics, setTopics] = React.useState(f0.topics);
  const [sort, setSort] = React.useState<SortKey>(f0.sort);
  const [order, setOrder] = React.useState(f0.order);
  const [page, setPage] = React.useState(f0.page);
  const pathname = usePathname();
  const debouncedQ = useDebounce(q, 300);

  const params = new URLSearchParams();
  if (company) params.set("company", company);
  if (sheet) params.set("sheet", sheet);
  if (topics.length) params.set("topic", topics.join(","));
  if (debouncedQ) params.set("q", debouncedQ);
  if (difficulty) params.set("difficulty", difficulty);
  if (status) params.set("status", status);
  if (recency) params.set("recency", recency);
  params.set("sort", sort);
  params.set("order", order);
  params.set("page", String(page));

  // Mirror the active filters in the URL (silently, no navigation/scroll) so a
  // full page reload restores exactly what the user was looking at.
  const query = (p: number) =>
    questionFiltersToQuery({ q: debouncedQ, difficulty, status, recency, topics, sort, order, page: p });
  const currentQuery = query(page);
  React.useEffect(() => {
    window.history.replaceState(null, "", currentQuery ? `${pathname}?${currentQuery}` : pathname);
  }, [currentQuery, pathname]);

  const key = params.toString();
  const [initialKey] = React.useState(key);
  const { data, isLoading, isError, refetch } = useQuery<QuestionsResponse>({
    queryKey: ["questions", key],
    queryFn: async () => {
      const res = await fetch(`/api/questions?${key}`);
      if (!res.ok) throw new Error("Failed to load questions");
      return res.json();
    },
    placeholderData: keepPreviousData,
    initialData: rowsFit && key === initialKey ? initialQuestions?.data : undefined,
    initialDataUpdatedAt: initialQuestions?.loadedAt,
  });

  // The current data source ships no topic tags — hide the column when empty.
  const hasTopics = React.useMemo(
    () => (data?.rows ?? []).some((r) => r.topics.length > 0),
    [data]
  );

  // Real links, so search engines can reach every page; clicks stay in place.
  function pageLink(p: number) {
    const qs = query(p);
    return {
      href: qs ? `${pathname}?${qs}` : pathname,
      onClick: (e: React.MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        setPage(p);
      },
    };
  }

  function toggleSort(next: SortKey) {
    if (sort === next) setOrder(order === "desc" ? "asc" : "desc");
    else {
      setSort(next);
      setOrder("desc");
    }
    setPage(1);
  }

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  return (
    <div>
      {/* Topic chips — toggling refilters in place, keeping the other filters */}
      {topicOptions && topicOptions.length > 0 && (
        <TopicChipFilter
          options={topicOptions}
          selected={topics}
          onChange={resetPage(setTopics)}
        />
      )}

      {/* Sticky filter bar */}
      <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2 border-b border-border bg-background py-3">
        <Input
          value={q}
          onChange={(e) => resetPage(setQ)(e.target.value)}
          placeholder="Search by name"
          aria-label="Filter questions by name"
          className="h-9 w-full border-none bg-transparent px-0 text-base shadow-none sm:w-52 sm:flex-1"
        />
        <Segmented
          label="Difficulty"
          value={difficulty}
          onChange={resetPage(setDifficulty)}
          options={DIFFICULTIES.map((d) => ({
            value: d,
            label: d === "" ? "All" : d[0] + d.slice(1).toLowerCase(),
          }))}
        />
        <FilterSelect value={status} onChange={resetPage(setStatus)} options={STATUSES} label="Status" />
        {showRecency && (
          <FilterSelect value={recency} onChange={resetPage(setRecency)} options={RECENCY} label="Asked in" />
        )}
        {data && (
          <span className="mono ml-auto text-[13px] text-muted-foreground">
            {data.total.toLocaleString("en-US")} {data.total === 1 ? "question" : "questions"}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm md:min-w-[720px]">
          <thead>
            <tr className="border-b border-border text-left">
              <Th className="w-10 pl-2 sm:pl-3">
                <span className="sr-only">Solved</span>
              </Th>
              <Th className="hidden w-14 md:table-cell">No.</Th>
              <Th sortable onSort={() => toggleSort("title")} active={sort === "title"}>
                Question
              </Th>
              <Th sortable onSort={() => toggleSort("difficulty")} active={sort === "difficulty"}>
                Level
              </Th>
              {company && (
                <Th className="hidden md:table-cell" sortable onSort={() => toggleSort("frequency")} active={sort === "frequency"}>
                  Frequency
                </Th>
              )}
              <Th className="hidden md:table-cell" sortable onSort={() => toggleSort("acceptance")} active={sort === "acceptance"}>
                Acceptance
              </Th>
              {hasTopics && <Th className="hidden lg:table-cell">Topics</Th>}
              <Th className="w-10 text-right md:w-28">
                <span className="sr-only md:not-sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  <td className="p-3"><Skeleton className="size-5 rounded-sm" /></td>
                  <td className="hidden p-3 md:table-cell"><Skeleton className="h-4 w-6" /></td>
                  <td className="p-3"><Skeleton className="h-4 w-full max-w-56" /></td>
                  <td className="p-3"><Skeleton className="h-4 w-14" /></td>
                  {company && <td className="hidden p-3 md:table-cell"><Skeleton className="h-4 w-20" /></td>}
                  <td className="hidden p-3 md:table-cell"><Skeleton className="h-4 w-12" /></td>
                  {hasTopics && <td className="hidden p-3 lg:table-cell"><Skeleton className="h-4 w-32" /></td>}
                  <td className="p-3"><Skeleton className="ml-auto size-8 md:w-20" /></td>
                </tr>
              ))}

            {!isLoading &&
              data?.rows.map((row, i) => (
                <Row
                  key={row.id}
                  row={row}
                  index={i}
                  number={(data.page - 1) * data.pageSize + i + 1}
                  showFrequency={!!company}
                  showTopics={hasTopics}
                />
              ))}
          </tbody>
        </table>

        {!isLoading && data?.rows.length === 0 && (
          <EmptyState
            icon={SearchX}
            title="No questions match"
            description="Try clearing a filter or searching for something else."
            className="m-4 border-none bg-transparent"
          />
        )}
        {isError && (
          <EmptyState
            icon={FileCode2}
            title="Couldn't load questions"
            description="The request failed. Check your connection and try again."
            action={<Button size="sm" variant="outline" onClick={() => refetch()}>Retry</Button>}
            className="m-4 border-none bg-transparent"
          />
        )}
      </div>

      {/* Pagination */}
      {data && data.pageCount > 1 && (
        <div className="flex items-center justify-between pt-6">
          <p className="mono text-[13px] text-muted-foreground">
            Page {data.page} of {data.pageCount}
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Button asChild variant="outline" size="sm">
                <a {...pageLink(page - 1)}><ChevronLeft /> Previous</a>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled><ChevronLeft /> Previous</Button>
            )}
            {page < data.pageCount ? (
              <Button asChild variant="outline" size="sm">
                <a {...pageLink(page + 1)}>Next <ChevronRight /></a>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>Next <ChevronRight /></Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Th({
  children,
  className,
  sortable,
  active,
  onSort,
}: {
  children: React.ReactNode;
  className?: string;
  sortable?: boolean;
  active?: boolean;
  onSort?: () => void;
}) {
  return (
    <th className={cn("eyebrow px-3 py-2.5 font-medium", className)}>
      {sortable ? (
        <button
          onClick={onSort}
          className={cn(
            "inline-flex items-center gap-1 transition-colors hover:text-foreground",
            active && "text-foreground"
          )}
        >
          {children}
          <ArrowUpDown className="size-3" />
        </button>
      ) : (
        children
      )}
    </th>
  );
}

function Row({
  row,
  index,
  number,
  showFrequency,
  showTopics,
}: {
  row: QuestionRow;
  /** Place on this page, for the entrance, and in the whole list. */
  index: number;
  number: number;
  showFrequency: boolean;
  showTopics: boolean;
}) {
  const { setStatus, toggleBookmark, revise, guard } = useQuestionMutations();
  const solved = row.user?.status === "SOLVED" || row.user?.status === "MASTERED";

  return (
    <tr
      className={cn("flip border-b border-border motion-reduce:animate-none", index < 10 ? "card-enter" : "row-enter")}
      style={index < 10 ? ({ animationDelay: `${index * 40}ms`, "--d": `${index * 40}ms` } as React.CSSProperties) : undefined}
    >
      <td className="w-10 py-3.5 pl-2 pr-3 sm:pl-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              aria-label={solved ? "Mark as not solved" : "Mark as solved"}
              onClick={() =>
                guard() &&
                setStatus.mutate({ questionId: row.id, status: solved ? "TODO" : "SOLVED" })
              }
              className={cn(
                "relative flex size-5 items-center justify-center rounded-sm border transition-[background-color,border-color,transform] duration-200 before:absolute before:-inset-3 before:content-[''] active:scale-90",
                solved
                  ? "border-lime bg-lime text-lime-foreground"
                  : "border-foreground/30 hover:border-foreground"
              )}
            >
              {solved && <Check className="size-3.5 animate-check-pop motion-reduce:animate-none" strokeWidth={3} />}
            </button>
          </TooltipTrigger>
          <TooltipContent>{solved ? "Solved. Click to undo." : "Mark solved"}</TooltipContent>
        </Tooltip>
      </td>

      <td className="mono hidden p-3 text-[13px] text-muted-foreground md:table-cell">{String(number).padStart(3, "0")}</td>

      <td className="p-3 md:max-w-[360px]">
        <div className="flex items-center gap-2">
          <a
            href={row.leetcodeUrl}
            target="_blank"
            rel="noreferrer"
            className={cn(
              "line-clamp-2 text-base font-semibold tracking-tight underline-offset-4 hover:underline md:line-clamp-1",
              solved && "text-muted-foreground"
            )}
          >
            {row.title}
          </a>
          {row.isPremium && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Lock className="size-3.5 shrink-0 text-medium" aria-label="LeetCode Premium" />
              </TooltipTrigger>
              <TooltipContent>LeetCode Premium</TooltipContent>
            </Tooltip>
          )}
          {row.user?.hasNote && <NotebookPen className="size-3.5 shrink-0 text-muted-foreground" aria-label="Has note" />}
          {row.user?.verified && (
            <Tooltip>
              <TooltipTrigger asChild>
                <ShieldCheck className="size-3.5 shrink-0 text-lime" aria-label="Verified via LeetCode" />
              </TooltipTrigger>
              <TooltipContent>Verified: synced from LeetCode</TooltipContent>
            </Tooltip>
          )}
          {row.user?.status === "MASTERED" && <Badge variant="lime">Mastered</Badge>}
        </div>
        <p className="mono mt-0.5 text-[13px] text-muted-foreground">
          <Link href={`/problems/${row.slug}`} prefetch={false} className="hover:text-foreground hover:underline">
            asked by {row.companiesCount} {row.companiesCount === 1 ? "company" : "companies"}
          </Link>
        </p>
      </td>

      <td className="p-3"><DifficultyBadge difficulty={row.difficulty} /></td>

      {showFrequency && (
        <td className="hidden p-3 md:table-cell"><FrequencyMeter value={row.frequency ?? 0} /></td>
      )}

      <td className="mono hidden p-3 text-[13px] text-muted-foreground md:table-cell">
        {row.acceptance != null ? `${row.acceptance.toFixed(1)}%` : "—"}
      </td>

      {showTopics && (
        <td className="hidden max-w-[200px] p-3 lg:table-cell">
          <span className="line-clamp-1 text-[13px] text-muted-foreground">
            {row.topics.slice(0, 3).join(", ") || "—"}
          </span>
        </td>
      )}

      <td className="p-3">
        <div className="flex items-center justify-end gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="hidden size-8 md:inline-flex"
                aria-label={row.user?.bookmarked ? "Remove bookmark" : "Bookmark"}
                onClick={() => guard() && toggleBookmark.mutate({ questionId: row.id })}
              >
                <Bookmark className={cn("size-4", row.user?.bookmarked && "fill-lime text-lime")} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{row.user?.bookmarked ? "Bookmarked" : "Bookmark"}</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8" aria-label="More actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{row.title}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/problems/${row.slug}`}><NotebookPen /> Details &amp; notes</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={row.leetcodeUrl} target="_blank" rel="noreferrer">
                  <ExternalLink /> Open on LeetCode
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="md:hidden"
                onClick={() => guard() && toggleBookmark.mutate({ questionId: row.id })}
              >
                <Bookmark /> {row.user?.bookmarked ? "Remove bookmark" : "Bookmark"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => guard() && revise.mutate({ questionId: row.id, action: "schedule" })}
              >
                <RotateCcw /> {row.user?.revision ? "Reset revision" : "Add to revision"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => guard() && setStatus.mutate({ questionId: row.id, status: "MASTERED" })}
              >
                <Check /> Mark mastered
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  navigator.clipboard.writeText(row.leetcodeUrl);
                  toast.success("Link copied");
                }}
              >
                <Copy /> Copy link
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </td>
    </tr>
  );
}

function FilterSelect({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly { value: string; label: string }[];
  label: string;
}) {
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={value ? "default" : "outline"} size="sm" className="h-10">
          {value ? current.label : label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {options.map((o) => (
          <DropdownMenuItem key={o.value} onClick={() => onChange(o.value)}>
            {o.label}
            {value === o.value && <Check className="ml-auto size-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
