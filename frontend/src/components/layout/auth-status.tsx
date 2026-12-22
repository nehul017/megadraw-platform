"use client";

import {
  Bell,
  ChevronDown,
  Coins,
  LayoutDashboard,
  LogIn,
  LogOut,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NotificationBell } from "@/features/dashboard/notification-bell";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import { getCurrentUser } from "@/services/auth";
import { getWallets } from "@/services/finance";
import type { PublicUser } from "@/types/auth";
import { credits } from "@/types/finance";

const avatarTones: Record<string, string> = {
  emerald: "bg-accent/15 text-accent",
  violet: "bg-accent-2/20 text-violet-300",
  gold: "bg-gold/15 text-gold",
  sky: "bg-cyan/15 text-cyan",
  slate: "bg-surface-2 text-paper",
};

type Balance = { available: string; reserved: string } | null;

function useSession() {
  const pathname = usePathname();
  const [state, setState] = useState<{ ready: boolean; user: PublicUser | null; balance: Balance }>({
    ready: false,
    user: null,
    balance: null,
  });

  useEffect(() => {
    let active = true;
    void (async () => {
      const user = await getCurrentUser();
      if (!active) return;
      setState({ ready: true, user, balance: null });
      if (!user) return;
      const wallets = await getWallets().catch(() => null);
      if (active && wallets) {
        setState({ ready: true, user, balance: { available: wallets.internal.available, reserved: wallets.internal.reserved } });
      }
    })();
    return () => {
      active = false;
    };
  }, [pathname]);

  return state;
}

function Avatar({ user, className }: { user: PublicUser; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ring-1 ring-gold/30",
        avatarTones[user.avatarColor ?? "emerald"] ?? avatarTones.emerald,
        className,
      )}
    >
      {initials(user.fullName)}
    </span>
  );
}

function WalletPreview({ balance }: { balance: Balance }) {
  return (
    <Link
      href="/dashboard/wallet"
      className="group hidden h-11 items-center gap-2.5 rounded-xl border border-gold/20 bg-gradient-to-b from-[#1a2233] to-[#121925] pr-3.5 pl-2 transition hover:border-gold/50 xl:flex"
    >
      <span className="grid size-7 place-items-center rounded-lg bg-gold/15 text-gold">
        <Coins className="size-4" aria-hidden />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[11px] font-bold tracking-[0.08em] text-gold/85 uppercase">My balance</span>
        <span className="mt-1 text-sm font-bold text-paper tabular-nums">
          {balance ? credits(balance.available) : "—"}
        </span>
      </span>
      <span className="sr-only">Open wallet</span>
    </Link>
  );
}

function ProfileMenu({ user }: { user: PublicUser }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const staff = user.role !== "user";

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const items = [
    staff
      ? { href: "/admin", label: "Admin console", icon: ShieldCheck }
      : { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ];

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.fullName}`}
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface pr-2.5 pl-1 transition hover:border-gold/40"
      >
        <Avatar user={user} />
        <ChevronDown className={cn("size-4 text-mist transition", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          className="casino-panel absolute top-[calc(100%+10px)] right-0 w-64 overflow-hidden rounded-2xl p-1.5"
        >
          <div className="flex items-center gap-3 border-b border-line-soft px-3 py-3">
            <Avatar user={user} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.fullName}</p>
              <p className="truncate text-xs text-mist">{user.email}</p>
            </div>
          </div>
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#cdd6e3] transition hover:bg-white/5 hover:text-paper"
            >
              <Icon className="size-4 text-gold" aria-hidden /> {label}
            </Link>
          ))}
          <Link
            href="/logout"
            role="menuitem"
            className="mt-1 flex items-center gap-3 rounded-xl border-t border-line-soft px-3 py-2.5 text-sm text-mist transition hover:bg-white/5 hover:text-paper"
          >
            <LogOut className="size-4" aria-hidden /> Log out
          </Link>
        </div>
      )}
    </div>
  );
}

export function AuthStatus({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const { ready, user, balance } = useSession();

  if (!ready) {
    return compact ? (
      <div className="h-11 animate-pulse rounded-xl bg-white/5" aria-hidden />
    ) : (
      <div className="h-11 w-44 animate-pulse rounded-xl bg-white/5" aria-hidden />
    );
  }

  if (user) {
    const staff = user.role !== "user";
    if (compact) {
      return (
        <>
          <Link href="/dashboard/wallet" onClick={onNavigate} className="flex items-center justify-between rounded-xl border border-gold/20 bg-gold/5 px-4 py-3">
            <span className="flex items-center gap-2 text-base text-mist"><Coins className="size-5 text-gold" /> My balance</span>
            <span className="font-bold tabular-nums">{balance ? credits(balance.available) : "—"}</span>
          </Link>
          <Link href={staff ? "/admin" : "/dashboard"} onClick={onNavigate} className="flex items-center gap-3 py-2 text-paper">
            {staff ? <ShieldCheck className="size-4 text-gold" /> : <LayoutDashboard className="size-4 text-gold" />}
            {staff ? "Admin console" : "Dashboard"}
          </Link>
          <Link href="/dashboard/notifications" onClick={onNavigate} className="flex items-center gap-3 py-2 text-paper">
            <Bell className="size-4 text-gold" /> Notifications
          </Link>
          <Link href="/dashboard/profile" onClick={onNavigate} className="flex items-center gap-3 py-2 text-paper">
            <UserRound className="size-4 text-gold" /> Profile
          </Link>
          <Link href="/logout" onClick={onNavigate} className="flex items-center gap-3 py-2 text-mist">
            <LogOut className="size-4" /> Log out
          </Link>
        </>
      );
    }

    return (
      <div className="flex items-center gap-2.5">
        <WalletPreview balance={balance} />
        <NotificationBell />
        <ProfileMenu user={user} />
      </div>
    );
  }

  if (compact) {
    return (
      <div className="grid grid-cols-2 gap-3">
        <ButtonLink href="/login" variant="outline" size="lg" className="w-full">
          <LogIn className="size-4" /> Login
        </ButtonLink>
        <ButtonLink href="/signup" variant="gold" size="lg" className="w-full">
          Sign Up
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <ButtonLink href="/login" variant="ghost" size="md">
        Login
      </ButtonLink>
      <ButtonLink href="/signup" variant="gold" size="md">
        Sign Up
      </ButtonLink>
    </div>
  );
}
