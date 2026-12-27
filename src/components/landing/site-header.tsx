"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { Glide } from "@/components/shared/glide";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/companies", label: "Companies" },
  { href: "/problems", label: "Problems" },
  { href: "/sheets", label: "Sheets" },
  { href: "/plan", label: "Plan" },
  { href: "/mock", label: "Mock interview" },
];

const PART =
  "pointer-events-auto flex h-14 items-center rounded-[28px] border border-border bg-popover transition-[transform,border-radius,border-color] duration-700 ease-out";

/**
 * Three parts spread along the top of the photo. Once you scroll they slide
 * together and lock into a single bar.
 */
export function SiteHeader() {
  const bar = React.useRef<HTMLElement>(null);
  const [docked, setDocked] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setDocked(window.scrollY > 120);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // How far each part has to travel for the three to meet in the middle.
  React.useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const [brand, nav, tools] = Array.from(el.children) as HTMLElement[];
    const measure = () => {
      const shown = nav.offsetWidth > 0; // phones have no middle part, and nothing moves
      const shift = shown ? (brand.offsetWidth - tools.offsetWidth) / 2 : 0;
      const left = shown ? nav.offsetLeft - brand.offsetLeft - brand.offsetWidth + 1 : 0;
      const right = shown ? tools.offsetLeft - nav.offsetLeft - nav.offsetWidth + 1 : 0;
      brand.style.setProperty("--to", `${left + shift}px`);
      nav.style.setProperty("--to", `${shift}px`);
      tools.style.setProperty("--to", `${shift - right}px`);
    };
    const observer = new ResizeObserver(measure);
    for (const part of [el, brand, nav, tools]) observer.observe(part);
    return () => observer.disconnect();
  }, []);

  const meet = docked && "md:translate-x-[var(--to)]";

  return (
    <header
      ref={bar}
      className="pointer-events-none fixed inset-x-3 top-3 z-40 grid grid-cols-[1fr_auto] items-center gap-x-2 sm:inset-x-5 sm:top-5 md:grid-cols-[1fr_auto_1fr]"
    >
      <Link
        href="/"
        aria-label="CompanyHub home"
        className={cn(PART, "w-fit px-5 lg:px-6", docked && "md:rounded-r-none md:border-r-transparent", meet)}
      >
        <Logo height={34} writes className="h-7 w-auto translate-y-0.5 lg:h-[34px]" />
      </Link>

      <nav
        className={cn(
          PART,
          "relative isolate hidden px-2 text-sm font-medium md:flex lg:gap-0.5 lg:text-[15px]",
          docked && "md:rounded-none md:border-x-transparent",
          meet
        )}
        aria-label="Main"
      >
        <Glide to="[data-over]" follow="a" className="bg-foreground" />
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="flex h-10 items-center rounded-full px-2.5 transition-colors duration-200 data-[over]:text-background lg:px-4"
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <div className={cn(PART, "gap-1 justify-self-end px-2", docked && "md:rounded-l-none md:border-l-transparent", meet)}>
        <ThemeToggle />
        <UserMenu />
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger aria-label="Open menu" className="grid size-10 place-items-center md:hidden">
            <Menu className="size-5" />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content className="fixed inset-0 z-50 flex flex-col bg-background p-6 text-foreground duration-300 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
              <Dialog.Title className="sr-only">Menu</Dialog.Title>
              <Dialog.Description className="sr-only">Pages on CompanyHub</Dialog.Description>
              <div className="flex items-center justify-between">
                <Logo height={36} />
                <Dialog.Close aria-label="Close menu" className="grid size-11 place-items-center rounded-full bg-secondary">
                  <X className="size-5" />
                </Dialog.Close>
              </div>
              <nav className="mt-auto flex flex-col gap-1 pb-8" aria-label="Menu">
                {LINKS.map((l, i) => (
                  <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="headline py-1.5 text-[2.75rem]">
                    <span className="word" style={{ "--i": i } as React.CSSProperties}>
                      <span>{l.label}</span>
                    </span>
                  </Link>
                ))}
              </nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </header>
  );
}
