import {
  BellRing,
  Coins,
  Dice6,
  UsersRound,
  FileClock,
  FileText,
  HandCoins,
  Headset,
  ReceiptText,
  Scale,
  Wallet,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Table2,
  Trophy,
  Users,
} from "lucide-react";
import type { SidebarItem } from "@/components/layout/sidebar-nav";
import type { UserRole } from "@/types/auth";

export const adminSidebarItems: SidebarItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/tables", label: "Tables", icon: Table2 },
  { href: "/admin/participants", label: "Participants", icon: UsersRound },
  { href: "/admin/bids", label: "Bids", icon: Coins },
  { href: "/admin/draws", label: "Draws", icon: Dice6 },
  { href: "/admin/results", label: "Results", icon: Trophy },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/wallets", label: "Wallets", icon: Wallet },
  { href: "/admin/transactions", label: "Ledger", icon: ReceiptText },
  { href: "/admin/payouts", label: "Payouts", icon: HandCoins },
  { href: "/admin/compliance", label: "Compliance", icon: Scale },
  { href: "/admin/content", label: "Content", icon: FileText },
  { href: "/admin/notifications", label: "Notifications", icon: BellRing },
  { href: "/admin/support", label: "Support", icon: Headset },
  { href: "/admin/security", label: "Security", icon: ShieldCheck },
  { href: "/admin/audit-logs", label: "Audit log", icon: FileClock },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function canVisitAdmin(role: UserRole, path: string) {
  const section = path.split(/[?#]/)[0].split("/")[2];
  if (role === "user") return false;
  if (!section) return true;
  if (role === "support") return section === "support";
  if (role === "moderator") {
    return (
      ["tables", "draws", "results"].includes(section) &&
      !path.startsWith("/admin/tables/create")
    );
  }
  if (role === "admin") return section !== "settings";
  return role === "super_admin";
}

export function adminSidebarFor(role: UserRole) {
  return adminSidebarItems.filter(({ href }) => canVisitAdmin(role, href));
}
