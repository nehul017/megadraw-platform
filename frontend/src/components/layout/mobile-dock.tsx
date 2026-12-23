"use client";

import { LogIn, LogOut, Menu, ShieldCheck, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { appNav, dockNav, isActive } from "./app-nav";
import { useShellSession } from "./session";

/** Thumb-reach dock for phones and tablets, with the full menu as a sheet above it. */
export function MobileDock() {
  const path = usePathname();
  const search = useSearchParams().toString();
  // Remember where the sheet was opened so navigating closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const { user } = useShellSession();
  const close = () => setOpenAt(null);

  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpenAt(null); };
    document.addEventListener("keydown", escape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", escape);
      document.body.style.overflow = "";
    };
  }, [open]);

  const account = user
    ? [
        ...(user.role !== "user" ? [{ href: "/admin", label: "Admin console", icon: ShieldCheck }] : []),
        { href: "/dashboard/profile", label: "Profile and settings", icon: UserRound },
        { href: "/logout", label: "Log out", icon: LogOut },
      ]
    : [{ href: "/login", label: "Sign in again", icon: LogIn }];

  return (
    <div className="lg:hidden">
      {open && (
        <>
          <button type="button" aria-label="Close menu" onClick={close} className="fixed inset-0 z-40 bg-black/70" />
          <nav
            id="mobile-menu"
            aria-label="Mobile"
            className="rise fixed inset-x-0 bottom-(--dock) z-50 max-h-[calc(100dvh-var(--dock)-3rem)] overflow-y-auto rounded-t-2xl border-t border-gold/50 bg-surface px-4 pt-5 pb-6"
          >
            {appNav.map((group) => (
              <div key={group.title} className="mb-5">
                <p className="mb-2 text-sm font-semibold text-muted">{group.title}</p>
                <ul className="grid grid-cols-2 gap-2">
                  {group.items.map((item) => {
                    const active = isActive(item, path, search);
                    return (
                      <li key={`${item.href}-${item.label}`}>
                        <Link href={item.href} onClick={close} aria-current={active ? "page" : undefined}
                          className={cn("flex min-h-13 items-center gap-3 rounded-lg px-3.5 font-bold", active ? "brass" : "border border-gold/15 bg-black/30 text-paper")}>
                          <item.icon aria-hidden className={cn("size-5 shrink-0", !active && "text-gold")} />{item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <ul className="space-y-1 border-t border-gold/15 pt-3">
              {account.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} onClick={close} className="flex min-h-12 items-center gap-3 px-2 font-semibold text-paper/90">
                    <Icon aria-hidden className="size-5 text-gold" />{label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      )}
      <div className="fixed inset-x-0 bottom-0 z-50 h-(--dock) border-t border-gold/35 bg-[linear-gradient(180deg,#121c16,#070c09)] pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid h-full max-w-xl grid-cols-5 items-center">
          {dockNav.map((item) => {
            const active = !open && isActive(item, path, search);
            const play = item.href === "/tables";
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
                className={cn("relative flex h-full flex-col items-center justify-end gap-1 pb-2.5 text-xs font-bold", active ? "text-gold-bright" : "text-mist")}>
                {play ? (
                  <span className="brass absolute -top-5 grid size-15 place-items-center rounded-full shadow-[0_0_0_5px_#0b120e,0_10px_24px_rgb(0_0_0/60%)]">
                    <item.icon aria-hidden className="size-7" />
                  </span>
                ) : <item.icon aria-hidden className="size-6" strokeWidth={active ? 2.25 : 1.75} />}
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpenAt(open ? null : path)}
            className={cn("flex h-full flex-col items-center justify-end gap-1 pb-2.5 text-xs font-bold", open ? "text-gold-bright" : "text-mist")}
          >
            {open ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
    </div>
  );
}
