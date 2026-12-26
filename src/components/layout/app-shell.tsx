"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Flame, Keyboard, Menu, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { cn, isTypingTarget } from "@/lib/utils";
import { Logo, LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { CommandPalette } from "@/components/layout/command-palette";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MORE_ITEMS,
  NAV_GROUPS,
  NAV_ITEMS,
  SETTINGS_ITEM,
  TAB_ITEMS,
  type NavItem,
} from "@/components/layout/nav";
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
  const router = useRouter();
  const pathname = usePathname();
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const ctrl = useIsMac() ? "⌘" : "Ctrl";

  // Keyboard shortcuts: "?" opens the cheatsheet, "g" then a key navigates.
  React.useEffect(() => {
    let pendingG = false;
    let timer: ReturnType<typeof setTimeout>;

    function onKey(e: KeyboardEvent) {
      if (isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((s) => !s);
        return;
      }
      if (e.key === "g") {
        pendingG = true;
        clearTimeout(timer);
        timer = setTimeout(() => (pendingG = false), 900);
        return;
      }
      if (pendingG) {
        const item = NAV_ITEMS.find((n) => n.key === e.key);
        pendingG = false;
        if (item) {
          e.preventDefault();
          router.push(item.href);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer);
    };
  }, [router]);

  return (
    <div className="min-h-dvh">
      <CommandPalette />

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border/70 bg-card transition-[width] duration-300 ease-out lg:flex",
          collapsed ? "w-[68px]" : "w-60"
        )}
      >
        <div className={cn("flex h-16 items-center", collapsed ? "justify-center" : "px-5")}>
          <Link href="/" aria-label="Home" className="flex items-center">
            {collapsed ? <LogoMark size={30} /> : <Logo />}
          </Link>
        </div>

        <SidebarNav pathname={pathname} collapsed={collapsed} pinned={pinned} />

        <div className="flex flex-col gap-1 px-3 pb-4">
          <NavLink
            item={SETTINGS_ITEM}
            className="aria-[current]:bg-accent"
            active={pathname.startsWith("/settings")}
            collapsed={collapsed}
          />
          <button
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "flex h-9 items-center gap-3 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              collapsed ? "justify-center px-0" : "px-3"
            )}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      {/* Top bar */}
      <header
        className={cn(
          "sticky top-0 z-30 border-b border-border/70 bg-background transition-[padding] duration-300",
          collapsed ? "lg:pl-[68px]" : "lg:pl-60"
        )}
      >
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center lg:hidden" aria-label="Home">
            <LogoMark size={28} />
          </Link>
          <button
            onClick={() => setCommandOpen(true)}
            className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground sm:max-w-sm"
            aria-label="Open search"
          >
            <Search className="size-4" />
            <span className="flex-1 truncate text-left">
              Search<span className="hidden sm:inline"> companies and questions</span>
            </span>
            <kbd className="eyebrow hidden rounded border border-border px-1.5 py-0.5 sm:block">{ctrl} K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            {streak > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="figure hidden items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-600 sm:flex dark:text-amber-400">
                    <Flame className="size-3.5 animate-flame motion-reduce:animate-none" />
                    {streak}
                  </span>
                </TooltipTrigger>
                <TooltipContent>{streak}-day streak. Solve one today to keep it.</TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setShortcutsOpen(true)}
                  aria-label="Keyboard shortcuts"
                  className="hidden size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:flex"
                >
                  <Keyboard className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Shortcuts (?)</TooltipContent>
            </Tooltip>
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      <main
        className={cn(
          "pb-24 transition-[padding] duration-300 lg:pb-10",
          collapsed ? "lg:pl-[68px]" : "lg:pl-60"
        )}
      >
        <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-10 lg:pt-8">
          {children}
        </div>
      </main>

      {/* Phone bottom bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Main"
      >
        {TAB_ITEMS.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                active ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute inset-x-4 -top-px h-0.5 bg-lime transition-transform duration-300 ease-out",
                  active ? "scale-x-100" : "scale-x-0"
                )}
              />
              <item.icon className="size-5" />
              {item.label}
            </Link>
          );
        })}
        <button
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          className={cn(
            "flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium",
            MORE_ITEMS.some((n) => pathname.startsWith(n.href)) ? "text-foreground" : "text-muted-foreground"
          )}
        >
          <Menu className="size-5" />
          More
        </button>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent className="bottom-0 top-auto max-w-none translate-y-0 rounded-b-none pb-8 duration-300 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom">
          <DialogHeader>
            <DialogTitle>More</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {MORE_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                className="flex h-12 items-center gap-3 rounded-lg border border-border px-3 text-sm font-medium transition-colors active:bg-accent aria-[current]:border-foreground/40 aria-[current]:bg-accent"
              >
                <item.icon className="size-4 text-muted-foreground" />
                {item.label}
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Shortcuts cheatsheet */}
      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Keyboard shortcuts</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 text-sm">
            <ShortcutRow keys={[ctrl, "K"]} label="Search" />
            <ShortcutRow keys={["/"]} label="Search, one key" />
            <ShortcutRow keys={["?"]} label="This list" />
            {NAV_ITEMS.map((n) => (
              <ShortcutRow key={n.href} keys={["g", n.key]} label={`Go to ${n.label}`} />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Sidebar links with one marker that glides to the page you're on. */
function SidebarNav({
  pathname,
  collapsed,
  pinned,
}: {
  pathname: string;
  collapsed: boolean;
  pinned: PinnedCompany[];
}) {
  const nav = React.useRef<HTMLElement>(null);
  const [marker, setMarker] = React.useState<{ top: number; height: number } | null>(null);

  React.useLayoutEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
    setMarker(link ? { top: link.offsetTop, height: link.offsetHeight } : null);
  }, [pathname, collapsed, pinned.length]);

  // Glide between pages, but don't fly in from the top on the first one.
  const [glide, setGlide] = React.useState(false);
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setGlide(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <nav ref={nav} className="relative flex-1 overflow-y-auto px-3 pb-4 scrollbar-thin" aria-label="Main">
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-3 top-0 rounded-lg bg-accent before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-lime before:content-['']",
          glide && "transition-[transform,height,opacity] duration-300 ease-out",
          !marker && "opacity-0"
        )}
        style={{ height: marker?.height ?? 36, transform: `translateY(${marker?.top ?? 0}px)` }}
      />
      {NAV_GROUPS.map((group) => (
        <div key={group.label ?? "top"} className={cn(group.label && "mt-5")}>
          {group.label && !collapsed && <p className="eyebrow relative mb-1.5 px-3">{group.label}</p>}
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
        <div className="mt-5">
          {!collapsed && <p className="eyebrow relative mb-1.5 px-3">Your companies</p>}
          {pinned.map((c) => (
            <NavLink
              key={c.slug}
              item={{ href: `/companies/${c.slug}`, label: c.name }}
              icon={<CompanyLogo slug={c.slug} name={c.name} size={20} className="-mx-0.5" />}
              active={pathname === `/companies/${c.slug}`}
              collapsed={collapsed}
            />
          ))}
        </div>
      )}
    </nav>
  );
}

function NavLink({
  item,
  icon,
  active,
  collapsed,
  className,
}: {
  item: Pick<NavItem, "href" | "label"> & { icon?: NavItem["icon"] };
  icon?: React.ReactNode;
  className?: string;
  active: boolean;
  collapsed: boolean;
}) {
  const link = (
    <Link
      href={item.href}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-9 items-center gap-3 rounded-lg text-sm font-medium transition-colors duration-200",
        collapsed ? "justify-center px-0" : "px-3",
        active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
        className
      )}
    >
      {icon ?? (item.icon && <item.icon className="size-4 shrink-0" />)}
      {!collapsed && <span className="truncate">{item.label}</span>}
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

function ShortcutRow({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-accent/50">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex gap-1">
        {keys.map((k) => (
          <kbd key={k} className="eyebrow rounded border border-border bg-secondary px-1.5 py-0.5">
            {k}
          </kbd>
        ))}
      </span>
    </div>
  );
}
