import {
  BarChart3,
  Bookmark,
  Building2,
  CalendarCheck,
  FileCode2,
  GitCompareArrows,
  LayoutDashboard,
  ListChecks,
  RotateCcw,
  Settings,
  Timer,
  Trophy,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Press "g", then this key, to go there. */
  key: string;
}

/** Every page in the menu, used by the sidebar, phone menu, search and shortcuts. */
export const NAV_GROUPS: { label: string | null; items: NavItem[] }[] = [
  { label: null, items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, key: "d" }] },
  {
    label: "Practise",
    items: [
      { href: "/companies", label: "Companies", icon: Building2, key: "c" },
      { href: "/problems", label: "Problems", icon: FileCode2, key: "p" },
      { href: "/sheets", label: "Sheets", icon: ListChecks, key: "s" },
      { href: "/plan", label: "Interview plan", icon: CalendarCheck, key: "i" },
      { href: "/mock", label: "Mock interview", icon: Timer, key: "t" },
      { href: "/compare", label: "Compare", icon: GitCompareArrows, key: "m" },
    ],
  },
  {
    label: "Your progress",
    items: [
      { href: "/revisions", label: "Revisions", icon: RotateCcw, key: "r" },
      { href: "/bookmarks", label: "Bookmarks", icon: Bookmark, key: "b" },
      { href: "/analytics", label: "Analytics", icon: BarChart3, key: "a" },
      { href: "/leaderboard", label: "Leaderboard", icon: Trophy, key: "l" },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = { href: "/settings", label: "Settings", icon: Settings, key: "," };
export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const TABS = ["/dashboard", "/companies", "/problems", "/sheets"];
/** The four pages in the phone's bottom bar; the rest are behind "More". */
export const TAB_ITEMS = NAV_ITEMS.filter((n) => TABS.includes(n.href));
export const MORE_ITEMS = [...NAV_ITEMS.filter((n) => !TABS.includes(n.href)), SETTINGS_ITEM];
