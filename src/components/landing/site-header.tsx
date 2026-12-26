"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";

const LINKS = [
  { href: "/companies", label: "Companies" },
  { href: "/problems", label: "Problems" },
  { href: "/sheets", label: "Sheets" },
  { href: "/plan", label: "Plan" },
  { href: "/mock", label: "Mock interview" },
];

/** A solid bar that floats over the page, so it reads the same on any photo. */
export function SiteHeader() {
  const [open, setOpen] = React.useState(false);

  return (
    <header className="fixed inset-x-3 top-3 z-40 rounded-md border border-border bg-background sm:inset-x-4 sm:top-4">
      <div className="flex h-14 items-center justify-between gap-4 pl-4 pr-2">
        <Link href="/" aria-label="CompanyHub home">
          <Logo size={28} />
        </Link>
        <nav className="hidden items-center gap-1 text-sm font-medium md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors duration-200 hover:bg-foreground hover:text-background">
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
