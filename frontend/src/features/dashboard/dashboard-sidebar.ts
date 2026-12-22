import {
  Activity,
  BellRing,
  Coins,
  LayoutGrid,
  LifeBuoy,
  ReceiptText,
  Settings,
  ShieldCheck,
  Sparkles,
  Table2,
  Trophy,
  User,
  Wallet,
} from "lucide-react";
import type { SidebarItem } from "@/components/layout/sidebar-nav";

export const dashboardSidebarItems: SidebarItem[] = [
  { href: "/dashboard", label: "My Lobby", icon: LayoutGrid },
  { href: "/dashboard/tables", label: "Play Tables", icon: Sparkles },
  { href: "/dashboard/my-tables", label: "My Tables", icon: Table2 },
  { href: "/dashboard/results", label: "My Results", icon: Trophy },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
  { href: "/dashboard/transactions", label: "Credit History", icon: ReceiptText },
  { href: "/dashboard/bids", label: "My Bids", icon: Coins },
  { href: "/dashboard/activity", label: "Activity", icon: Activity },
  { href: "/dashboard/notifications", label: "Notifications", icon: BellRing },
  { href: "/dashboard/profile", label: "Profile", icon: User },
  { href: "/dashboard/security", label: "Security", icon: ShieldCheck },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/support", label: "Help", icon: LifeBuoy },
];
