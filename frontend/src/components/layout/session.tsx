"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { getCurrentUser } from "@/services/auth";
import { getWallets } from "@/services/finance";
import type { PublicUser } from "@/types/auth";

export interface ShellSession {
  ready: boolean;
  user: PublicUser | null;
  balance: { available: string; reserved: string } | null;
}

const empty: ShellSession = { ready: false, user: null, balance: null };

// A store, not a context: a context change above a page that is still streaming makes React
// throw the streamed page away and render it a second time.
let current = empty;
const listeners = new Set<() => void>();

function publish(next: ShellSession) {
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** One session lookup shared by the top bar, dock and menu. Re-read on every navigation. */
export function SessionSync() {
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    void (async () => {
      const user = await getCurrentUser();
      if (!active) return;
      publish({ ready: true, user, balance: user ? current.balance : null });
      if (!user) return;
      const wallets = await getWallets().catch(() => null);
      if (active && wallets) {
        publish({ ready: true, user, balance: { available: wallets.internal.available, reserved: wallets.internal.reserved } });
      }
    })();
    return () => { active = false; };
  }, [pathname]);

  // Leaving for the desk or a sign-in page forgets the member.
  useEffect(() => () => publish(empty), []);

  return null;
}

export const useShellSession = () => useSyncExternalStore(subscribe, () => current, () => empty);
