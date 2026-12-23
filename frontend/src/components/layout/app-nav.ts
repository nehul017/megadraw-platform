import {
  Armchair, CalendarClock, CircleHelp, Clover, DoorOpen, Headset, LayoutGrid, Medal, Radio, Trophy, Tv, Vault, type LucideIcon,
} from "lucide-react";

export interface AppNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Extra path prefixes that belong to this destination. */
  also?: string[];
}

export const appNav: Array<{ title: string; items: AppNavItem[] }> = [
  {
    title: "The floor",
    items: [
      { href: "/lobby", label: "Lobby", icon: DoorOpen },
      { href: "/tables", label: "All Tables", icon: Clover, also: ["/dashboard/tables"] },
      { href: "/tables?available=true", label: "Live Tables", icon: Radio },
      { href: "/draws", label: "Upcoming Draws", icon: CalendarClock },
      { href: "/draws", label: "Draw Room", icon: Tv },
      { href: "/dashboard/my-tables", label: "My Tables", icon: Armchair },
      { href: "/dashboard/results", label: "My Results", icon: Medal },
      { href: "/winners", label: "Winners", icon: Trophy },
      { href: "/dashboard/wallet", label: "Wallet", icon: Vault, also: ["/dashboard/transactions", "/dashboard/bids"] },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/dashboard", label: "My Lobby", icon: LayoutGrid, also: ["/dashboard/activity"] },
    ],
  },
  {
    title: "Help",
    items: [
      { href: "/how-it-works", label: "How to Play", icon: CircleHelp },
      { href: "/help", label: "Help Desk", icon: Headset, also: ["/faq", "/contact", "/dashboard/support"] },
    ],
  },
];

function pathOf(href: string) {
  return href.split("?")[0];
}

function queryOf(href: string) {
  const index = href.indexOf("?");
  return index === -1 ? "" : href.slice(index + 1);
}

export function isActive(item: AppNavItem, path: string, search = "") {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const within = (base: string) => path === base || path.startsWith(`${base}/`);
  const itemPath = pathOf(item.href);
  const itemQuery = queryOf(item.href);

  if (item.label === "Live Tables") {
    return path === "/tables" && params.get("available") === "true";
  }
  if (item.label === "All Tables") {
    const live = params.get("available") === "true";
    return (path === "/tables" || path.startsWith("/tables/") || Boolean(item.also?.some(within))) && !live;
  }
  if (item.label === "Upcoming Draws") {
    return path === "/draws";
  }
  if (item.label === "Draw Room") {
    return path.startsWith("/draws/");
  }
  if (item.href === "/dashboard") return path === item.href || Boolean(item.also?.some(within));
  if (itemQuery) return path === itemPath;
  return within(itemPath) || Boolean(item.also?.some(within));
}

export const dockNav: AppNavItem[] = [
  { href: "/lobby", label: "Lobby", icon: DoorOpen },
  { href: "/draws", label: "Draws", icon: Tv },
  { href: "/tables", label: "Tables", icon: Clover, also: ["/dashboard/tables"] },
  { href: "/dashboard/my-tables", label: "My seats", icon: Armchair },
];
