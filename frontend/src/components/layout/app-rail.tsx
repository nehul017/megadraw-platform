"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { appNav, isActive } from "./app-nav";

/** Persistent casino rail: icon rail from 1024px, full rail from 1280px. */
export function AppRail() {
  const path = usePathname();
  const search = useSearchParams().toString();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-(--rail) flex-col border-r border-gold/20 bg-[linear-gradient(180deg,#0d1712,#070c09_40%)] lg:flex">
      <div aria-hidden className="absolute inset-y-0 -right-px w-px bg-[linear-gradient(180deg,transparent,var(--color-gold)_18%,transparent_60%)]" />
      <div className="flex h-(--topbar) shrink-0 items-center justify-center border-b border-gold/15 xl:justify-start xl:px-5">
        <Logo href="/lobby" compact className="xl:hidden" />
        <Logo href="/lobby" className="hidden xl:flex" />
      </div>
      <nav aria-label="Casino" className="no-scrollbar flex-1 overflow-y-auto px-2 py-3 xl:px-3">
        {appNav.map((group, index) => (
          <div key={group.title} className={cn(index > 0 && "mt-3 border-t border-gold/12 pt-3")}>
            <p className="hidden px-3 pb-1.5 text-[0.8125rem] font-semibold text-muted xl:block">{group.title}</p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(item, path, search);
                return (
                  <li key={`${item.href}-${item.label}`}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-center text-[11px] leading-tight font-semibold transition",
                        "xl:min-h-11 xl:flex-row xl:justify-start xl:gap-3 xl:px-3 xl:text-left xl:text-[0.9375rem]",
                        active ? "brass" : "text-paper/75 hover:bg-white/5 hover:text-paper",
                      )}
                    >
                      <item.icon aria-hidden strokeWidth={active ? 2.25 : 1.75} className={cn("size-5 shrink-0", !active && "text-gold")} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <p className="hidden border-t border-gold/12 px-5 py-4 text-[0.8125rem] leading-snug text-muted xl:block">
        Demo credits only. No real money or crypto play.
      </p>
    </aside>
  );
}
