"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { CloudOff, Construction } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Brand } from "@/components/brand/logo";
import { AmbientBackground } from "@/components/layout/ambient-background";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function SiteShell({
  children,
  maintenance,
  unavailable,
  brand,
}: {
  children: React.ReactNode;
  maintenance: boolean;
  unavailable: boolean;
  brand: { name: string; logoUrl: string };
}) {
  const path = usePathname();
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  const privateShell =
    /^\/(dashboard|admin|signup|login|logout|forgot-password|reset-password|verify-email|session-expired|account-locked)(\/|$)/.test(
      path,
    );
  const paused =
    maintenance &&
    !/^\/(admin|login|logout|reset-password|forgot-password)(\/|$)/.test(path);
  return (
    <Brand.Provider value={brand}>
      <div className="relative flex min-h-screen flex-col">
        <AmbientBackground />
        <div className="relative z-10 flex min-h-screen flex-col">
          {(!privateShell || paused) && <SiteHeader key={path} />}
          {(!online || unavailable) && (
            <div
              role="alert"
              className="flex items-center justify-center gap-2 bg-gold/10 p-3 text-center text-sm text-gold"
            >
              <CloudOff size={18} />
              {online
                ? "Live services are unavailable."
                : "You’re offline. Reconnect for live updates."}
              <button onClick={() => location.reload()} className="underline">
                Retry
              </button>
            </div>
          )}
          {paused ? (
            <main className="m-auto max-w-xl px-6 py-24 text-center">
              <Construction className="mx-auto mb-6 text-gold" size={44} />
              <h1 className="section-title">Scheduled maintenance</h1>
              <p className="my-5 text-mist">
                Tables are temporarily paused. Check back shortly.
              </p>
              <ButtonLink href="/login" variant="outline">
                Staff sign in
              </ButtonLink>
            </main>
          ) : (
            <div className="flex-1">{children}</div>
          )}
          {!privateShell && <SiteFooter />}
        </div>
      </div>
    </Brand.Provider>
  );
}
