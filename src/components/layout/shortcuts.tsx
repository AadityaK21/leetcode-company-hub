"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NAV_ITEMS, SETTINGS_ITEM } from "@/components/layout/nav";
import { useIsMac } from "@/hooks/use-is-mac";
import { cn, isTypingTarget } from "@/lib/utils";

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm,./"];
const PAGES = [...NAV_ITEMS, SETTINGS_ITEM];
/** How long after G the second key still counts. */
const WINDOW = 1500;

/** "?" opens the shortcuts window. G, then a letter, goes to a page. */
export function useShortcuts() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [armed, setArmed] = React.useState(false);

  React.useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), WINDOW);
    return () => clearTimeout(timer);
  }, [armed]);

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "?") {
        e.preventDefault();
        setOpen((s) => !s);
      } else if (armed) {
        setArmed(false);
        const page = PAGES.find((n) => n.key === key);
        if (!page) return;
        e.preventDefault();
        setOpen(false);
        router.push(page.href);
      } else if (key === "g") {
        setArmed(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [armed, router]);

  return { open, setOpen, armed };
}

/** A keyboard with the useful keys marked. It lights up as you press the real one. */
export function Shortcuts({ open, setOpen, armed }: ReturnType<typeof useShortcuts>) {
  const router = useRouter();
  const ctrl = useIsMac() ? "⌘" : "Ctrl";
  const [pointed, setPointed] = React.useState<string | null>(null);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  const point = (key: string | null) => ({
    onPointerEnter: () => setPointed(key),
    onPointerLeave: () => setPointed(null),
    onFocus: () => setPointed(key),
    onBlur: () => setPointed(null),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-[46rem] gap-0 p-0 outline-none"
        onOpenAutoFocus={(e) => {
          // Start on the window itself, so no key is lit before you point at one.
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <DialogHeader className="px-7 pt-7">
          <DialogTitle className="headline text-3xl">Press G, then a letter</DialogTitle>
          <DialogDescription className="text-[15px]">It works on any page, as long as you aren&apos;t typing.</DialogDescription>
        </DialogHeader>

        <div className="mt-6 space-y-1.5 px-7" aria-hidden>
          {ROWS.map((row, r) => (
            <div key={row} className="flex gap-1.5" style={{ paddingLeft: r * 20 }}>
              {[...row].map((k, i) => {
                const page = PAGES.find((n) => n.key === k);
                const start = k === "g";
                const lit = start ? armed || pointed !== null : pointed === k || (armed && !!page);
                return (
                  <span
                    key={k}
                    {...(page && { ...point(k), onClick: () => go(page.href) })}
                    className={cn(
                      "flex h-[3.25rem] w-[3.6rem] flex-col justify-between rounded-xl border border-b-4 p-1.5 px-2 text-[13px] font-bold uppercase leading-none transition-[background-color,color,border-color,transform] duration-200",
                      !page && !start && "border-border/60 text-muted-foreground/35",
                      page && "cursor-pointer border-border bg-secondary",
                      start && "border-foreground/50 bg-secondary",
                      lit && "border-foreground bg-foreground text-background",
                      start && armed && "translate-y-0.5 border-b"
                    )}
                    style={armed && page ? { transitionDelay: `${i * 18}ms` } : undefined}
                  >
                    {k}
                    {page && <page.icon className="size-[18px] self-end" />}
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-x-2 px-4 sm:grid-cols-3">
          {PAGES.map((n) => (
            <li key={n.href}>
              <button
                type="button"
                onClick={() => go(n.href)}
                {...point(n.key)}
                className={cn(
                  "flex h-10 w-full items-center gap-3 rounded-full px-3 text-[15px] font-semibold transition-colors duration-200",
                  pointed === n.key && "bg-secondary"
                )}
              >
                <kbd className="key uppercase">{n.key}</kbd>
                {n.label}
              </button>
            </li>
          ))}
        </ul>

        <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border px-7 py-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <kbd className="key">{ctrl}</kbd>
            <kbd className="key">K</kbd> or <kbd className="key">/</kbd> Search
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="key">?</kbd> This window
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="key">Esc</kbd> Close
          </span>
        </p>
      </DialogContent>
    </Dialog>
  );
}
