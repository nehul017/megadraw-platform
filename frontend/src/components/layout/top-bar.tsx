"use client";

import { ChevronDown, LayoutGrid, LogOut, Settings, ShieldCheck, UserRound, Vault } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { DigitalChip } from "@/components/casino/digital-chip";
import { NotificationCenter } from "@/components/casino/notification-center";
import { ButtonLink } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import { getUpcomingDraws } from "@/services/tables";
import type { PublicUser } from "@/types/auth";
import { credits } from "@/types/finance";
import type { PublicDraw } from "@/types/table";
import { useShellSession } from "./session";

/** The house clock: the next scheduled draw, straight from the draw schedule. */
function NextDraw() {
  const [draw, setDraw] = useState<PublicDraw | null>(null);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      const items = await getUpcomingDraws(12).catch(() => [] as PublicDraw[]);
      if (!active) return;
      const next = items
        .filter((item) => item.status === "scheduled" && Date.parse(item.scheduledAt) > Date.now())
        .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt))[0] ?? null;
      setDraw(next);
      const wait = next ? Date.parse(next.scheduledAt) - Date.now() + 1500 : 300_000;
      timer = setTimeout(load, Math.min(wait, 300_000));
    }
    void load();
    return () => { active = false; clearTimeout(timer); };
  }, []);

  if (!draw) return null;
  return (
    <Link href={`/draws/${draw.id}`} className="group hidden min-w-0 items-center gap-3 text-[0.9375rem] md:flex">
      <span className="truncate font-semibold text-paper group-hover:text-gold-bright">Next draw: {draw.tableName}</span>
      <Countdown target={draw.scheduledAt} compact className="flap shrink-0 px-2.5 py-1 text-base" />
    </Link>
  );
}

function BalancePill({ available }: { available?: string }) {
  return (
    <Link
      href="/dashboard/wallet"
      className="flex h-11 items-center gap-2 rounded-full border border-gold/40 bg-black/45 pr-4 pl-1.5 transition hover:border-gold-bright"
    >
      <DigitalChip size={32} tone="gold" />
      <span className="sr-only">Wallet balance</span>
      <span className="text-base font-extrabold text-gold-bright tabular-nums">{available ? credits(available) : "–"}</span>
      <span className="hidden text-[0.8125rem] text-mist xl:inline">demo credits</span>
    </Link>
  );
}

function ProfileMenu({ user }: { user: PublicUser }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const items = [
    ...(user.role !== "user" ? [{ href: "/admin", label: "Admin console", icon: ShieldCheck }] : []),
    { href: "/dashboard", label: "My lobby", icon: LayoutGrid },
    { href: "/dashboard/wallet", label: "Wallet", icon: Vault },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.fullName}`}
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 items-center gap-1.5 rounded-full border border-gold/40 bg-black/45 pr-3 pl-1.5 transition hover:border-gold-bright"
      >
        <span aria-hidden className="brass grid size-8 place-items-center rounded-full text-[0.8125rem] font-extrabold">{initials(user.fullName)}</span>
        <ChevronDown className={cn("size-4 text-gold transition", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute top-[calc(100%+10px)] right-0 w-64 overflow-hidden rounded-xl border border-gold/40 bg-surface p-1.5 shadow-lift">
          <div className="border-b border-gold/15 px-3 pt-2 pb-3">
            <p className="truncate font-bold">{user.fullName}</p>
            <p className="truncate text-[0.8125rem] text-mist">{user.email}</p>
          </div>
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} role="menuitem" onClick={() => setOpen(false)}
              className="mt-1 flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold text-paper/90 hover:bg-white/6">
              <Icon className="size-4.5 text-gold" aria-hidden /> {label}
            </Link>
          ))}
          <Link href="/logout" role="menuitem" className="mt-1 flex min-h-11 items-center gap-3 border-t border-gold/15 px-3 font-semibold text-mist hover:text-paper">
            <LogOut className="size-4.5" aria-hidden /> Log out
          </Link>
        </div>
      )}
    </div>
  );
}

export function TopBar() {
  const { ready, user, balance } = useShellSession();
  return (
    <header className="sticky top-0 z-30 border-b border-gold/20 bg-[#080d0a]/95">
      <div className="wrap flex h-(--topbar) items-center gap-3">
        <Logo className="mr-auto lg:hidden" />
        <div className="mr-auto hidden min-w-0 lg:block"><NextDraw /></div>
        {!ready ? (
          <div className="h-11 w-40 animate-pulse rounded-full bg-white/5" aria-hidden />
        ) : user ? (
          <>
            <BalancePill available={balance?.available} />
            <NotificationCenter />
            <div className="hidden lg:block"><ProfileMenu user={user} /></div>
          </>
        ) : (
          <>
            <ButtonLink href="/login" variant="ghost" className="max-sm:px-3">Login</ButtonLink>
            <ButtonLink href="/signup" variant="gold" className="max-sm:px-4">Sign Up</ButtonLink>
          </>
        )}
      </div>
    </header>
  );
}
