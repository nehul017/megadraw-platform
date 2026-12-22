"use client";

import { CircleHelp, Home, Sparkles, Table2, Trophy, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { navLinks } from "@/lib/site";

const icons: Record<(typeof navLinks)[number]["href"], LucideIcon> = {
  "/": Home,
  "/tables": Sparkles,
  "/dashboard/my-tables": Table2,
  "/draws": Trophy,
  "/dashboard/wallet": Wallet,
  "/help": CircleHelp,
};

export function NavLinks({ onNavigate, mobile = false }: { onNavigate?: () => void; mobile?: boolean }) {
  const pathname = usePathname();

  return (
    <>
      {navLinks.map((link) => {
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        const Icon = icons[link.href];
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "flex items-center transition",
              mobile
                ? "min-h-14 gap-4 rounded-2xl border px-4 text-lg font-bold"
                : "h-11 gap-2 rounded-full px-3.5 text-[0.95rem] font-bold xl:px-4",
              mobile &&
                (active ? "border-gold/50 bg-gold/15 text-gold-bright" : "border-white/5 bg-white/[0.03] text-paper hover:border-gold/30"),
              !mobile &&
                (active
                  ? "bg-gradient-to-b from-gold/25 to-gold/10 text-gold-bright ring-1 ring-gold/50"
                  : "text-[#d9e4dd] hover:bg-white/5 hover:text-paper"),
            )}
          >
            <Icon className={cn(mobile ? "size-5" : "hidden size-4 xl:block", active ? "text-gold-bright" : "text-gold/80")} aria-hidden />
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
