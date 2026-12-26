"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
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

/** Clear while the photographs are behind it, solid once the page begins. */
export function SiteHeader({ photosId }: { photosId: string }) {
  const [solid, setSolid] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const photos = document.getElementById(photosId);
    if (!photos) return;
    // The photos start the page, so they are behind the header until they end above its lower edge.
    const observer = new IntersectionObserver(([entry]) => setSolid(!entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    observer.observe(photos);
    return () => observer.disconnect();
  }, [photosId]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300",
        solid ? "border-border bg-background text-foreground" : "border-white/20 text-[#f5f2e9] [&_svg]:text-current"
      )}
    >
      <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="CompanyHub home" className="[&_.text-foreground]:text-current">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="opacity-80 transition-opacity hover:opacity-100">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <UserMenu />
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger aria-label="Open menu" className="grid size-10 place-items-center md:hidden">
              <Menu className="size-5" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Content className="fixed inset-0 z-50 flex flex-col bg-background p-5 text-foreground duration-300 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
                <Dialog.Title className="sr-only">Menu</Dialog.Title>
                <Dialog.Description className="sr-only">Pages on CompanyHub</Dialog.Description>
                <Dialog.Close aria-label="Close menu" className="grid size-10 place-items-center self-end">
                  <X className="size-5" />
                </Dialog.Close>
                <nav className="mt-auto flex flex-col pb-10" aria-label="Menu">
                  {LINKS.map((l, i) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="headline card-enter border-t border-border py-4 text-4xl"
                      style={{ animationDelay: `${60 + i * 45}ms` }}
                    >
                      {l.label}
                    </Link>
                  ))}
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
