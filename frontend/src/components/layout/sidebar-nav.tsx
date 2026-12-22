"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export interface SidebarItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export type RenderedItem = Omit<SidebarItem, "icon"> & { icon: ReactNode };

const roots = ["/dashboard", "/admin"];
const matches = (href: string, path: string) => path === href || (!roots.includes(href) && path.startsWith(`${href}/`));

const deskGroups = [
  { title: "The floor", paths: ["", "/tables", "/participants", "/bids", "/draws", "/results"] },
  { title: "Players and credits", paths: ["/users", "/wallets", "/transactions", "/payouts"] },
  { title: "Service", paths: ["/content", "/notifications", "/support"] },
  { title: "Control", paths: ["/compliance", "/security", "/audit-logs", "/settings"] },
];

/** Pit-desk navigation, grouped by the job staff are doing. */
export function AdminNav({ items }: { items: RenderedItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin navigation" className="space-y-4">
      {deskGroups.map((group) => {
        const visible = items.filter((item) => group.paths.includes(item.href.slice("/admin".length)));
        if (!visible.length) return null;
        return (
          <div key={group.title}>
            <p className="px-3 pb-1 text-[0.8125rem] font-semibold text-gold">{group.title}</p>
            <ul className="grid gap-0.5 max-lg:sm:grid-cols-2">
              {visible.map((item) => {
                const active = matches(item.href, path);
                return (
                  <li key={item.href}>
                    <Link href={item.href} aria-current={active ? "page" : undefined}
                      onClick={(event) => {
                        const menu = event.currentTarget.closest("details");
                        if (menu) menu.open = false;
                      }}
                      className={cn(
                        "flex min-h-10 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-semibold transition",
                        active ? "bg-accent text-[#150b2b]" : "text-paper/75 hover:bg-white/6 hover:text-paper",
                      )}>
                      {item.icon}{item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

const memberFamilies = [
  ["/dashboard", "/dashboard/my-tables", "/dashboard/results", "/dashboard/activity"],
  ["/dashboard/wallet", "/dashboard/transactions", "/dashboard/bids"],
  ["/dashboard/profile", "/dashboard/security", "/dashboard/settings", "/dashboard/notifications", "/dashboard/support"],
];

/** Sibling pages for the member area, as a tab strip under the page title. */
export function MemberTabs({ items }: { items: RenderedItem[] }) {
  const path = usePathname();
  const family = memberFamilies.find((paths) => paths.some((href) => matches(href, path)));
  if (!family) return null;
  return (
    <nav aria-label="Section" className="no-scrollbar -mx-4 mt-5 flex gap-1 overflow-x-auto border-b border-gold/20 px-4 sm:mx-0 sm:px-0">
      {items.filter((item) => family.includes(item.href)).map((item) => {
        const active = matches(item.href, path);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-12 shrink-0 items-center gap-2 border-b-[3px] px-3.5 font-bold transition",
              active ? "border-gold text-gold-bright" : "border-transparent text-mist hover:text-paper",
            )}>
            {item.icon}{item.label}
          </Link>
        );
      })}
    </nav>
  );
}
