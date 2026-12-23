"use client";

import { CloudOff, Construction } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore, type ReactNode } from "react";
import { Brand } from "@/components/brand/logo";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { ButtonLink } from "@/components/ui/button";
import { AppFooter } from "./app-footer";
import { AppRail } from "./app-rail";
import { MobileDock } from "./mobile-dock";
import { SessionSync } from "./session";
import { TopBar } from "./top-bar";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

// The pit desk and the front door bring their own full-screen layouts.
const standalone = /^\/(admin|signup|login|logout|forgot-password|reset-password|verify-email|session-expired|account-locked)(\/|$)/;
const openDuringMaintenance = /^\/(admin|login|logout|reset-password|forgot-password)(\/|$)/;

export function SiteShell({
  children,
  maintenance,
  unavailable,
  brand,
  signedIn,
}: {
  children: ReactNode;
  maintenance: boolean;
  unavailable: boolean;
  brand: { name: string; logoUrl: string };
  /** Decided on the server. Signing in and out always reloads the page. */
  signedIn: boolean;
}) {
  const path = usePathname();
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const paused = maintenance && !openDuringMaintenance.test(path);

  const alert = (!online || unavailable) && (
    <div role="alert" className="flex items-center justify-center gap-2 border-b border-gold/30 bg-[#33260d] p-3 text-center text-[0.9375rem] font-semibold text-gold-bright">
      <CloudOff className="size-5 shrink-0" aria-hidden />
      {online ? "Live services are unavailable." : "You’re offline. Reconnect for live updates."}
      <button onClick={() => location.reload()} className="underline underline-offset-4">Retry</button>
    </div>
  );

  if (standalone.test(path) && !paused) {
    return <Brand.Provider value={brand}>{alert}{children}</Brand.Provider>;
  }

  const page = paused ? (
    <main className="m-auto max-w-xl px-6 py-20 text-center">
      <Construction className="mx-auto mb-6 text-gold" size={44} aria-hidden />
      <h1 className="type-page">Scheduled maintenance</h1>
      <p className="my-5 text-lg text-mist">Tables are temporarily paused. Check back shortly.</p>
      <ButtonLink href="/login" variant="outline">Staff sign in</ButtonLink>
    </main>
  ) : <div className="flex-1">{children}</div>;

  // Visitors get a website; members get the casino.
  if (!signedIn) {
    return (
      <Brand.Provider value={brand}>
        <div aria-hidden className="house-floor fixed inset-0" />
        <div className="relative flex min-h-dvh flex-col">
          <PublicHeader />
          {alert}
          {page}
          <PublicFooter />
        </div>
      </Brand.Provider>
    );
  }

  return (
    <Brand.Provider value={brand}>
      <SessionSync />
      <div aria-hidden className="house-floor fixed inset-0" />
      <Suspense fallback={null}><AppRail /></Suspense>
      <div className="relative flex min-h-dvh flex-col pb-(--dock) lg:pb-0 lg:pl-(--rail)">
        <TopBar />
        {alert}
        {page}
        <AppFooter />
      </div>
      <Suspense fallback={null}><MobileDock /></Suspense>
    </Brand.Provider>
  );
}
