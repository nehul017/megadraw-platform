import {
  Armchair, CircleHelp, Clover, DoorOpen, Headset, LayoutGrid, Medal, Trophy, Tv, Vault, type LucideIcon,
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
      { href: "/", label: "Lobby", icon: DoorOpen },
      { href: "/tables", label: "Play Tables", icon: Clover, also: ["/dashboard/tables"] },
      { href: "/draws", label: "Draw Room", icon: Tv },
      { href: "/winners", label: "Winners", icon: Trophy },
    ],
  },
  {
    title: "Your seat",
    items: [
      { href: "/dashboard", label: "My Lobby", icon: LayoutGrid, also: ["/dashboard/activity"] },
      { href: "/dashboard/my-tables", label: "My Tables", icon: Armchair },
      { href: "/dashboard/results", label: "My Results", icon: Medal },
      { href: "/dashboard/wallet", label: "Wallet", icon: Vault, also: ["/dashboard/transactions", "/dashboard/bids"] },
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

export function isActive(item: AppNavItem, path: string) {
  const within = (base: string) => path === base || path.startsWith(`${base}/`);
  if (item.href === "/" || item.href === "/dashboard") return path === item.href || Boolean(item.also?.some(within));
  return within(item.href) || Boolean(item.also?.some(within));
}

export const dockNav: AppNavItem[] = [
  { href: "/", label: "Lobby", icon: DoorOpen },
  { href: "/draws", label: "Draws", icon: Tv },
  { href: "/tables", label: "Play", icon: Clover, also: ["/dashboard/tables"] },
  { href: "/dashboard/my-tables", label: "My seats", icon: Armchair },
];
