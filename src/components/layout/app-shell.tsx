"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Keyboard, Menu, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo, LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { CommandPalette } from "@/components/layout/command-palette";
import { Shortcuts, useShortcuts } from "@/components/layout/shortcuts";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Glide } from "@/components/shared/glide";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MORE_ITEMS, NAV_GROUPS, SETTINGS_ITEM, TAB_ITEMS, type NavItem } from "@/components/layout/nav";
import { useIsMac } from "@/hooks/use-is-mac";
import { useUiStore } from "@/stores/ui-store";

export interface PinnedCompany {
  slug: string;
  name: string;
}

export function AppShell({
  children,
  pinned = [],
  streak = 0,
}: {
  children: React.ReactNode;
  pinned?: PinnedCompany[];
  streak?: number;
}) {
  const pathname = usePathname();
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const shortcuts = useShortcuts();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const ctrl = useIsMac() ? "⌘" : "Ctrl";
  const beside = collapsed ? "lg:pl-[74px]" : "lg:pl-64";

  return (
    <div className="min-h-dvh">
      <CommandPalette />
      <Shortcuts {...shortcuts} />

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col overflow-x-clip border-r border-border bg-background transition-[width] duration-500 ease-out lg:flex",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <Link href="/" aria-label="CompanyHub home" className="relative flex h-[4.5rem] shrink-0 items-center pl-[26px]">
          <Logo height={36} writes className={cn("transition-opacity duration-300", collapsed && "opacity-0")} />
          <LogoMark
            size={34}
            className={cn("absolute left-5 transition-opacity duration-300", !collapsed && "opacity-0")}
          />
        </Link>

        <nav className="relative isolate flex-1 overflow-y-auto overflow-x-clip px-3 pb-4 scrollbar-thin" aria-label="Main">
          <Glide to="[aria-current=page]" follow="a" className="bg-secondary" />
          {NAV_GROUPS.map((group) => (
            <div key={group.label ?? "top"} className={cn(group.label && "mt-3")}>
              {group.label && <GroupLabel hidden={collapsed}>{group.label}</GroupLabel>}
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={pathname.startsWith(item.href) && !pinned.some((c) => pathname === `/companies/${c.slug}`)}
                  collapsed={collapsed}
                />
              ))}
            </div>
          ))}
          {pinned.length > 0 && (
            <div className="mt-3">
              <GroupLabel hidden={collapsed}>Your companies</GroupLabel>
              {pinned.map((c) => (
                <NavLink
                  key={c.slug}
                  item={{ href: `/companies/${c.slug}`, label: c.name }}
                  icon={<CompanyLogo slug={c.slug} name={c.name} size={22} />}
                  active={pathname === `/companies/${c.slug}`}
                  collapsed={collapsed}
                />
              ))}
            </div>
          )}
        </nav>

        <div className="relative isolate shrink-0 px-3 pb-4 pt-2">
          <Glide to="[aria-current=page]" follow="a, button" className="bg-secondary" />
          <NavLink item={SETTINGS_ITEM} active={pathname.startsWith("/settings")} collapsed={collapsed} />
          <button
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(NAV_LINK, "font-medium text-muted-foreground data-[over]:text-foreground")}
          >
            {collapsed ? <PanelLeftOpen className={NAV_ICON} /> : <PanelLeftClose className={NAV_ICON} />}
            <NavLabel hidden={collapsed}>Collapse</NavLabel>
          </button>
        </div>
      </aside>

      {/* Top bar */}
      <header className={cn("sticky top-0 z-30 bg-background transition-[padding] duration-500 ease-out", beside)}>
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center lg:hidden" aria-label="CompanyHub home">
            <LogoMark size={34} />
          </Link>
          <button
            onClick={() => setCommandOpen(true)}
            className="group flex h-10 flex-1 items-center gap-3 rounded-full border border-transparent bg-secondary pl-4 pr-2 text-[15px] text-muted-foreground transition-colors duration-200 hover:border-foreground/40 hover:bg-background hover:text-foreground sm:max-w-sm"
            aria-label="Open search"
          >
            <Search className="size-[18px] transition-transform duration-300 ease-out group-hover:-rotate-12 group-hover:scale-110" />
            <span className="flex-1 truncate text-left">
              Search<span className="hidden sm:inline"> companies and questions</span>
            </span>
            <span className="hidden gap-1 sm:flex">
              <kbd className="key">{ctrl}</kbd>
              <kbd className="key">K</kbd>
            </span>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            {streak > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="figure hidden h-9 items-center gap-1.5 px-2 text-[15px] font-bold text-medium sm:flex">
                    <Flame className="size-[18px] animate-flame fill-current motion-reduce:animate-none" />
                    {streak}
                  </span>
                </TooltipTrigger>
                <TooltipContent>{streak}-day streak. Solve one today to keep it.</TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => shortcuts.setOpen(true)}
                  aria-label="Keyboard shortcuts"
                  className="hidden size-9 items-center justify-center rounded-full transition-colors hover:bg-accent lg:flex"
                >
                  <Keyboard className="size-[18px]" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Shortcuts (?)</TooltipContent>
            </Tooltip>
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      <main className={cn("pb-24 transition-[padding] duration-500 ease-out lg:pb-10", beside)}>
        <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-10 lg:pt-8">{children}</div>
      </main>

      {/* Phone bottom bar */}
      <nav
        className="fixed inset-x-0 bottom-0 isolate z-40 grid grid-cols-5 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Main"
      >
        <Glide to="[aria-current=page] > span" className="bg-secondary" />
        {TAB_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={pathname.startsWith(item.href) ? "page" : undefined}
            className={TAB}
          >
            <span className="grid h-8 w-14 place-items-center">
              <item.icon className="size-[22px]" />
            </span>
            {item.label}
          </Link>
        ))}
        <button
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          aria-current={MORE_ITEMS.some((n) => pathname.startsWith(n.href)) ? "page" : undefined}
          className={TAB}
        >
          <span className="grid h-8 w-14 place-items-center">
            <Menu className="size-[22px]" />
          </span>
          More
        </button>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent className="bottom-0 top-auto max-w-none translate-y-0 rounded-b-none px-3 pb-8 duration-300 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom">
          <DialogHeader className="px-3">
            <DialogTitle className="headline text-2xl">More</DialogTitle>
          </DialogHeader>
          <div>
            {MORE_ITEMS.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                className="card-enter flex h-12 items-center gap-4 rounded-full px-3 text-lg font-semibold active:bg-accent aria-[current]:bg-secondary aria-[current]:font-bold"
                style={{ animationDelay: `${80 + i * 35}ms` }}
              >
                <item.icon className="size-[22px]" />
                {item.label}
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const TAB =
  "flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground transition-colors duration-200 aria-[current]:text-foreground";
const NAV_LINK = "group flex h-[42px] w-fit items-center rounded-full px-3.5 text-[17px]";
const NAV_ICON = "size-[22px] shrink-0 transition-transform duration-300 ease-out group-data-[over]:-rotate-6 group-data-[over]:scale-110";

/** Fades and folds away, so the icons stay exactly where they are. */
function NavLabel({ hidden, children }: { hidden: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "overflow-hidden truncate transition-[max-width,padding,opacity] duration-500 ease-out",
        hidden ? "max-w-0 pl-0 opacity-0" : "max-w-44 pl-4"
      )}
    >
      {children}
    </span>
  );
}

function GroupLabel({ hidden, children }: { hidden: boolean; children: React.ReactNode }) {
  return (
    <p className={cn("whitespace-nowrap px-3.5 pb-1 pt-1.5 text-[13px] text-muted-foreground transition-opacity duration-300", hidden && "opacity-0")}>
      {children}
    </p>
  );
}

function NavLink({
  item,
  icon,
  active,
  collapsed,
}: {
  item: Pick<NavItem, "href" | "label"> & { icon?: NavItem["icon"] };
  icon?: React.ReactNode;
  active: boolean;
  collapsed: boolean;
}) {
  const link = (
    <Link
      href={item.href}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(NAV_LINK, active ? "font-bold" : "font-medium")}
    >
      {icon ?? (item.icon && <item.icon className={NAV_ICON} strokeWidth={active ? 2.6 : 2} />)}
      <NavLabel hidden={collapsed}>{item.label}</NavLabel>
    </Link>
  );

  return collapsed ? (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  ) : (
    link
  );
}
