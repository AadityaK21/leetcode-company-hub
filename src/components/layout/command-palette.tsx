"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CornerDownLeft, FileCode2, Hash, Loader2, Moon, Search, Shuffle, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { NAV_ITEMS, SETTINGS_ITEM } from "@/components/layout/nav";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useUiStore } from "@/stores/ui-store";
import { useDebounce } from "@/hooks/use-debounce";
import { DIFFICULTY_LABEL, isTypingTarget } from "@/lib/utils";
import type { Difficulty } from "@prisma/client";

interface SearchResults {
  questions: { slug: string; title: string; difficulty: Difficulty }[];
  companies: { slug: string; name: string; totalQuestions: number }[];
  topics: { slug: string; name: string }[];
}

const POPULAR = [
  { slug: "google", name: "Google" },
  { slug: "amazon", name: "Amazon" },
  { slug: "microsoft", name: "Microsoft" },
  { slug: "meta", name: "Meta" },
  { slug: "tcs", name: "TCS" },
];

/** Search box for everything: companies, questions, topics and pages. */
export function CommandPalette() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { commandOpen, setCommandOpen } = useUiStore();
  const [query, setQuery] = React.useState("");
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

  function onOpenChange(open: boolean) {
    setCommandOpen(open);
    if (!open) setQuery("");
  }

  function go(path: string) {
    onOpenChange(false);
    router.push(path);
  }

  const results = term ? data : undefined;
  const matches = (label: string) => label.toLowerCase().includes(term.toLowerCase());
  const pages = [...NAV_ITEMS, SETTINGS_ITEM].filter((n) => matches(n.label));
  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
  const waiting = term !== "" && (isFetching || term !== debounced);

  const companies = results?.companies.length ? (
    <Group heading="Companies" key="companies">
      {results.companies.map((c) => (
        <Item key={c.slug} value={`company-${c.slug}`} onSelect={() => go(`/companies/${c.slug}`)}>
          <CompanyLogo slug={c.slug} name={c.name} size={22} />
          <span className="flex-1 truncate">{c.name}</span>
          <span className="figure text-xs text-muted-foreground">
            {c.totalQuestions.toLocaleString("en-US")} questions
          </span>
        </Item>
      ))}
    </Group>
  ) : null;

  return (
    <Dialog open={commandOpen} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="top-3 w-[calc(100%-1.5rem)] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 sm:top-[14vh]"
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Find a company, question, topic or page</DialogDescription>
        <Command shouldFilter={false} loop className="w-full">
          <div className="flex items-center gap-3 border-b border-border px-4">
            {waiting ? (
              <Loader2 className="size-5 shrink-0 animate-spin text-muted-foreground" />
            ) : (
              <Search className="size-5 shrink-0 text-muted-foreground" />
            )}
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Company, question or topic"
              className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          <Command.List className="scrollbar-thin h-[min(var(--cmdk-list-height),60vh)] overflow-y-auto overscroll-contain transition-[height] duration-200 ease-out">
            <div className="p-2">
              <Command.Empty className="px-4 py-10 text-center text-sm text-muted-foreground">
                {isError
                  ? "Search isn't answering right now. Try again in a moment."
                  : waiting
                    ? "Searching…"
                    : `Nothing matches “${term}”. Check the spelling or try fewer letters.`}
              </Command.Empty>

              {!term && (
                <Group heading="Popular companies">
                  {POPULAR.map((c) => (
                    <Item key={c.slug} value={`popular-${c.slug}`} onSelect={() => go(`/companies/${c.slug}`)}>
                      <CompanyLogo slug={c.slug} name={c.name} size={22} />
                      <span className="flex-1 truncate">{c.name}</span>
                    </Item>
                  ))}
                </Group>
              )}

              {companies}

              {!!results?.questions.length && (
                <Group heading="Questions">
                  {results.questions.map((q) => (
                    <Item key={q.slug} value={`question-${q.slug}`} onSelect={() => go(`/problems/${q.slug}`)}>
                      <FileCode2 className="mx-[3px] size-4 text-muted-foreground" />
                      <span className="flex-1 truncate">{q.title}</span>
                      <span className="text-xs text-muted-foreground">{DIFFICULTY_LABEL[q.difficulty]}</span>
                    </Item>
                  ))}
                </Group>
              )}

              {!!results?.topics.length && (
                <Group heading="Topics">
                  {results.topics.map((t) => (
                    <Item key={t.slug} value={`topic-${t.slug}`} onSelect={() => go(`/problems?topic=${t.slug}`)}>
                      <Hash className="mx-[3px] size-4 text-muted-foreground" />
                      <span className="flex-1 truncate">{t.name}</span>
                    </Item>
                  ))}
                </Group>
              )}

              {pages.length > 0 && (
                <Group heading="Pages">
                  {pages.map((n) => (
                    <Item key={n.href} value={`page-${n.href}`} onSelect={() => go(n.href)}>
                      <n.icon className="mx-[3px] size-4 text-muted-foreground" />
                      <span className="flex-1">{n.label}</span>
                    </Item>
                  ))}
                </Group>
              )}

              {(!term || matches("light dark theme random question")) && (
                <Group heading="Actions">
                  <Item
                    value="action-random"
                    onSelect={async () => {
                      const res = await fetch("/api/questions/random").catch(() => null);
                      const slug = res?.ok ? (await res.json()).question?.slug : null;
                      go(slug ? `/problems/${slug}` : "/problems");
                    }}
                  >
                    <Shuffle className="mx-[3px] size-4 text-muted-foreground" />
                    <span className="flex-1">Open a random question</span>
                  </Item>
                  <Item
                    value="action-theme"
                    onSelect={() => {
                      setTheme(nextTheme);
                      onOpenChange(false);
                    }}
                  >
                    {nextTheme === "light" ? (
                      <Sun className="mx-[3px] size-4 text-muted-foreground" />
                    ) : (
                      <Moon className="mx-[3px] size-4 text-muted-foreground" />
                    )}
                    <span className="flex-1">Switch to {nextTheme} mode</span>
                  </Item>
                </Group>
              )}
            </div>
          </Command.List>
          <p className="hidden items-center gap-4 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:flex">
            <span>↑ ↓ to move</span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="size-3" /> to open
            </span>
            <span>Esc to close</span>
          </p>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function Group({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <Command.Group
      heading={heading}
      className="[&:not(:first-child)]:mt-2 [&_[cmdk-group-heading]]:eyebrow [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5"
    >
      {children}
    </Command.Group>
  );
}

function Item({
  value,
  children,
  onSelect,
}: {
  value: string;
  children: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium aria-selected:bg-accent"
    >
      {children}
    </Command.Item>
  );
}
