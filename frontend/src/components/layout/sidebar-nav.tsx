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
  badge?: string | number;
}

export function SidebarNav({
  items,
  admin,
}: {
  items: (Omit<SidebarItem, "icon"> & { icon: ReactNode })[];
  admin: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1" aria-label={admin ? "Admin navigation" : "Member navigation"}>
      {items.map((item, index) => {
        const active = pathname === item.href || (
          !["/dashboard", "/admin"].includes(item.href) && pathname.startsWith(`${item.href}/`)
        );
        const startsGroup = admin && (item.href === "/admin/content" || item.href === "/admin/security");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={(event) => {
              const menu = event.currentTarget.closest("details");
              if (menu) menu.open = false;
            }}
            className={cn(
              "flex items-center gap-3 rounded-xl border border-transparent px-3 transition",
              admin ? "min-h-10 py-2 text-sm font-medium" : "min-h-12 py-2 text-base font-bold",
              index === 5 && !admin && "lg:mt-4",
              startsGroup && "mt-4",
              active
                ? admin
                  ? "border-accent-2/30 bg-accent-2/15 text-violet-200 shadow-[inset_3px_0_0_#8B5CF6]"
                  : "border-gold/40 bg-gold/15 text-gold-bright"
                : "text-mist hover:bg-white/5 hover:text-paper",
            )}
          >
            {item.icon}
            <span className="flex-1">{item.label}</span>
            {item.badge !== undefined ? (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
