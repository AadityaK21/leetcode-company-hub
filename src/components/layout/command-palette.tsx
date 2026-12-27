"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FileCode2, Hash, Loader2, Moon, Search, Shuffle, Sun, X } from "lucide-react";
import type { Difficulty } from "@prisma/client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { NAV_ITEMS, SETTINGS_ITEM } from "@/components/layout/nav";
import { CompanyLogo } from "@/components/shared/company-logo";
import { DifficultyBadge } from "@/components/shared/difficulty-badge";
import { DifficultySpectrum } from "@/components/shared/difficulty-spectrum";
import { Glide } from "@/components/shared/glide";
import { useDebounce } from "@/hooks/use-debounce";
import { useThemeSwitch } from "@/hooks/use-theme-switch";
import { useUiStore } from "@/stores/ui-store";
import { cn, isTypingTarget } from "@/lib/utils";

interface SearchResults {
  questions: { slug: string; title: string; difficulty: Difficulty }[];
  companies: {
    slug: string;
    name: string;
    totalQuestions: number;
    easyCount: number;
    mediumCount: number;
    hardCount: number;
  }[];
  topics: { slug: string; name: string }[];
}

const POPULAR = [
  { slug: "google", name: "Google" },
  { slug: "amazon", name: "Amazon" },
  { slug: "microsoft", name: "Microsoft" },
  { slug: "meta", name: "Meta" },
  { slug: "tcs", name: "TCS" },
  { slug: "infosys", name: "Infosys" },
];

const RECENT = "recent-searches";
interface Recent {
  kind: "company" | "question";
  slug: string;
  name: string;
}

function readRecent(): Recent[] {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT) ?? "[]");
    return Array.isArray(saved) ? saved.filter((r) => r?.slug && r?.name).slice(0, 3) : [];
  } catch {
    return [];
  }
}

/** Search box for everything: companies, questions, topics and pages. */
export function CommandPalette() {
  const router = useRouter();
  const { resolvedTheme, switchTheme } = useThemeSwitch();
  const { commandOpen, setCommandOpen } = useUiStore();
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState("");
  const [recent, setRecent] = React.useState<Recent[]>([]);
  const list = React.useRef<HTMLDivElement>(null);
  const enterPressed = React.useRef(false);
  const term = query.trim();
  const debounced = useDebounce(term, 120);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isTypingTarget(e))) {
        e.preventDefault();
        setCommandOpen(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setCommandOpen]);

  React.useEffect(() => {
    if (commandOpen) setRecent(readRecent());
  }, [commandOpen]);

  const { data, isFetching, isError } = useQuery<SearchResults>({
    queryKey: ["search", debounced],
    queryFn: async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(debounced)}`);
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
    enabled: commandOpen && debounced.length > 0,
    // Keep the last results on screen while the next ones load.
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const waiting = term !== "" && (isFetching || term !== debounced);

  // New results always start with the best one picked.
  React.useEffect(() => {
    if (!data) return;
    const { companies, questions, topics } = data;
    if (companies[0]) setSelected(`company-${companies[0].slug}`);
    else if (questions[0]) setSelected(`question-${questions[0].slug}`);
    else if (topics[0]) setSelected(`topic-${topics[0].slug}`);
  }, [data]);

  // Enter pressed before the answer came: open it as soon as it's here.
  React.useEffect(() => {
    if (waiting || !enterPressed.current) return;
    enterPressed.current = false;
    const frame = requestAnimationFrame(() =>
      list.current?.querySelector<HTMLElement>("[cmdk-item][data-selected=true]")?.click()
    );
    return () => cancelAnimationFrame(frame);
  }, [waiting]);

  function onOpenChange(open: boolean) {
    enterPressed.current = false;
    setCommandOpen(open);
    if (!open) setQuery("");
  }

  function go(path: string) {
    onOpenChange(false);
    router.push(path);
  }

  function pick(item: Recent) {
    try {
      const rest = readRecent().filter((r) => r.kind !== item.kind || r.slug !== item.slug);
      localStorage.setItem(RECENT, JSON.stringify([item, ...rest].slice(0, 3)));
    } catch {
      // Storage is full or switched off. Opening the page matters more.
    }
    go(item.kind === "company" ? `/companies/${item.slug}` : `/problems/${item.slug}`);
  }

  // Before you type, things sit side by side, so the arrow keys move in all four directions.
  function onKey(e: React.KeyboardEvent) {
    enterPressed.current = false;
    if (e.key === "Enter" && waiting) {
      e.preventDefault();
      enterPressed.current = true;
      return;
    }
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (term || !way || !list.current) return;
    e.preventDefault();
    const items = Array.from(list.current.querySelectorAll<HTMLElement>("[cmdk-item]"));
    const next = nearest(items, items.find((i) => i.dataset.selected === "true"), way[0], way[1]);
    if (!next?.dataset.value) return;
    setSelected(decodeURIComponent(next.dataset.value));
    next.scrollIntoView({ block: "nearest" });
  }

  const results = term ? data : undefined;
  const matches = (label: string) => label.toLowerCase().includes(term.toLowerCase());
  const pages = [...NAV_ITEMS, SETTINGS_ITEM].filter((n) => matches(n.label));
  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
  const randomShown = matches("random question");
  const themeShown = matches(`switch to ${nextTheme} mode, theme`);

  const actions = (randomShown || themeShown) && (
    <Group heading="Quick actions" columns={term ? undefined : "sm:grid-cols-2"}>
      {randomShown && (
        <Item
          value="action-random"
          onSelect={async () => {
            const res = await fetch("/api/questions/random").catch(() => null);
            const slug = res?.ok ? (await res.json()).question?.slug : null;
            go(slug ? `/problems/${slug}` : "/problems");
          }}
        >
          <Shuffle className={ICON} />
          <span className="flex-1">Open a random question</span>
        </Item>
      )}
      {themeShown && (
        <Item
          value="action-theme"
          onSelect={() => {
            switchTheme(nextTheme);
            onOpenChange(false);
          }}
        >
          {nextTheme === "light" ? <Sun className={ICON} /> : <Moon className={ICON} />}
          <span className="flex-1">Switch to {nextTheme} mode</span>
        </Item>
      )}
    </Group>
  );

  return (
    <Dialog open={commandOpen} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="top-3 w-[calc(100%-1.5rem)] max-w-2xl translate-y-0 gap-0 overflow-hidden rounded-3xl p-0 sm:top-[11vh]"
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Find a company, question, topic or page</DialogDescription>
        <Command shouldFilter={false} loop value={selected} onValueChange={setSelected} onKeyDown={onKey} className="w-full">
          <div className="flex items-center gap-3 px-5 sm:gap-4 sm:px-6">
            {waiting ? (
              <Loader2 className="size-[22px] shrink-0 animate-spin text-muted-foreground" />
            ) : (
              <Search className="size-[22px] shrink-0" />
            )}
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Company, question or topic"
              className="h-16 w-full min-w-0 bg-transparent text-lg font-medium sm:h-[4.5rem] sm:text-xl tracking-tight outline-none placeholder:text-muted-foreground"
            />
            <button type="button" onClick={() => onOpenChange(false)} className="shrink-0" aria-label="Close search">
              <kbd className="key hidden sm:grid">Esc</kbd>
              <X className="size-5 sm:hidden" />
            </button>
          </div>

          <Command.List className="scrollbar-thin h-[min(var(--cmdk-list-height),64vh)] overflow-y-auto overscroll-contain border-t border-border transition-[height] duration-300 ease-out">
            <div ref={list} className="relative isolate p-3">
              <Glide to="[cmdk-item][data-selected=true]" className="rounded-2xl bg-secondary duration-200" />
              <Command.Empty className="px-4 py-12 text-center text-[15px] text-muted-foreground">
                {isError
                  ? "Search isn't answering right now. Try again in a moment."
                  : waiting
                    ? "Searching…"
                    : `Nothing matches “${term}”. Check the spelling or try fewer letters.`}
              </Command.Empty>

              {!term && recent.length > 0 && (
                <Group heading="Recent" enter={0} columns="sm:grid-cols-3">
                  {recent.map((r) => (
                    <Item key={r.kind + r.slug} value={`recent-${r.kind}-${r.slug}`} onSelect={() => pick(r)}>
                      {r.kind === "company" ? (
                        <CompanyLogo slug={r.slug} name={r.name} size={24} />
                      ) : (
                        <FileCode2 className={ICON} />
                      )}
                      <span className="flex-1 truncate">{r.name}</span>
                    </Item>
                  ))}
                </Group>
              )}

              {!term && (
                <Group heading="Popular companies" enter={1} columns="grid-cols-3 sm:grid-cols-6">
                  {POPULAR.map((c) => (
                    <Item
                      key={c.slug}
                      value={`popular-${c.slug}`}
                      onSelect={() => pick({ kind: "company", ...c })}
                      className="flex-col gap-2 px-1 py-3 text-sm"
                    >
                      <CompanyLogo slug={c.slug} name={c.name} size={40} />
                      {c.name}
                    </Item>
                  ))}
                </Group>
              )}

              {!!results?.companies.length && (
                <Group heading="Companies">
                  {results.companies.map((c) => (
                    <Item
                      key={c.slug}
                      value={`company-${c.slug}`}
                      onSelect={() => pick({ kind: "company", slug: c.slug, name: c.name })}
                    >
                      <CompanyLogo slug={c.slug} name={c.name} size={30} />
                      <span className="flex-1 truncate">
                        <Match text={c.name} term={term} />
                      </span>
                      <DifficultySpectrum
                        easy={c.easyCount}
                        medium={c.mediumCount}
                        hard={c.hardCount}
                        className="hidden w-24 sm:flex"
                      />
                      <span className="figure w-12 text-right text-sm text-muted-foreground">
                        {c.totalQuestions.toLocaleString("en-US")}
                      </span>
                    </Item>
                  ))}
                </Group>
              )}

              {!!results?.questions.length && (
                <Group heading="Questions">
                  {results.questions.map((q) => (
                    <Item
                      key={q.slug}
                      value={`question-${q.slug}`}
                      onSelect={() => pick({ kind: "question", slug: q.slug, name: q.title })}
                    >
                      <FileCode2 className={ICON} />
                      <span className="flex-1 truncate">
                        <Match text={q.title} term={term} />
                      </span>
                      <DifficultyBadge difficulty={q.difficulty} />
                    </Item>
                  ))}
                </Group>
              )}

              {!!results?.topics.length && (
                <Group heading="Topics">
                  {results.topics.map((t) => (
                    <Item key={t.slug} value={`topic-${t.slug}`} onSelect={() => go(`/problems?topic=${t.slug}`)}>
                      <Hash className={ICON} />
                      <span className="flex-1 truncate">
                        <Match text={t.name} term={term} />
                      </span>
                    </Item>
                  ))}
                </Group>
              )}

              {pages.length > 0 && (
                <Group heading="Go to" enter={term ? undefined : 2} columns={term ? undefined : "grid-cols-2 sm:grid-cols-3"}>
                  {pages.map((n) => (
                    <Item key={n.href} value={`page-${n.href}`} onSelect={() => go(n.href)}>
                      <n.icon className={ICON} />
                      <span className="flex-1 truncate">
                        <Match text={n.label} term={term} />
                      </span>
                    </Item>
                  ))}
                </Group>
              )}

              {actions}
            </div>
          </Command.List>

          <p className="hidden items-center gap-6 border-t border-border px-6 py-3 text-[13px] text-muted-foreground sm:flex">
            <span className="flex items-center gap-1.5">
              {(term ? ["↑", "↓"] : ["←", "↑", "↓", "→"]).map((k) => (
                <kbd key={k} className="key">
                  {k}
                </kbd>
              ))}
              Move
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="key">Enter</kbd> Open
            </span>
          </p>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

const ICON = "mx-1 size-5 shrink-0";

/** The item you'd expect to reach by pressing an arrow key from here. */
function nearest(items: HTMLElement[], from: HTMLElement | undefined, dx: number, dy: number) {
  if (!from) return items[0];
  const a = from.getBoundingClientRect();
  let best: HTMLElement | undefined;
  let least = Infinity;
  for (const item of items) {
    const b = item.getBoundingClientRect();
    const ahead = dx ? dx * (b.left - a.left) : dy * (b.top - a.top);
    if (ahead < 2) continue;
    const apart = dx
      ? Math.max(0, b.top - a.bottom, a.top - b.bottom)
      : Math.max(0, b.left - a.right, a.left - b.right);
    if (dx && apart > 0) continue;
    const score = ahead + apart * 3 + Math.abs(dx ? b.top - a.top : b.left - a.left) * 0.1;
    if (score < least) {
      least = score;
      best = item;
    }
  }
  if (best || dx) return best;
  // Past either end, come round again.
  return dy > 0 ? items[0] : items[items.length - 1];
}

/** The letters you typed stand out in what they found. */
function Match({ text, term }: { text: string; term: string }) {
  const at = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
  if (at < 0) return text;
  return (
    <span className="text-foreground/60">
      {text.slice(0, at)}
      <span className="text-foreground">{text.slice(at, at + term.length)}</span>
      {text.slice(at + term.length)}
    </span>
  );
}

function Group({
  heading,
  columns,
  enter,
  children,
}: {
  heading: string;
  /** Grid columns, when the items sit side by side. */
  columns?: string;
  /** Its turn to appear when the window opens. */
  enter?: number;
  children: React.ReactNode;
}) {
  return (
    <Command.Group
      heading={<span className="block px-3 pb-1.5 pt-2 text-[13px] text-muted-foreground">{heading}</span>}
      className={cn("[&:not(:first-of-type)]:mt-2", enter !== undefined && "card-enter")}
      style={enter !== undefined ? { animationDelay: `${enter * 55}ms` } : undefined}
    >
      <div className={cn(columns && "grid", columns)}>{children}</div>
    </Command.Group>
  );
}

function Item({
  value,
  children,
  onSelect,
  className,
}: {
  value: string;
  children: React.ReactNode;
  onSelect: () => void;
  className?: string;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className={cn("flex min-h-12 min-w-0 cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 text-[15px] font-semibold sm:px-3", className)}
    >
      {children}
    </Command.Item>
  );
}
