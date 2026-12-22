"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { AuthStatus } from "@/components/layout/auth-status";
import { NavLinks } from "@/components/layout/nav-links";
import { cn } from "@/lib/cn";
import { navLinks } from "@/lib/site";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300",
        scrolled || open
          ? "border-gold/25 bg-[#07130e]/94 shadow-[0_12px_40px_rgb(0_0_0/45%)] backdrop-blur-xl"
          : "border-gold/10 bg-[#07130e]/70 backdrop-blur-md",
      )}
    >
      <div aria-hidden className="marquee-lights absolute inset-x-0 top-0 opacity-70" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/55 to-transparent"
      />
      <div className="wrap mx-auto flex h-[72px] max-w-[1680px] items-center justify-between gap-4 pt-1.5 lg:h-[84px]">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          <Suspense
            fallback={navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="px-3.5 text-[0.95rem] font-bold text-mist">
                {link.label}
              </Link>
            ))}
          >
            <NavLinks />
          </Suspense>
        </nav>
        <div className="hidden min-w-44 items-center justify-end lg:flex">
          <Suspense fallback={<div className="h-11 w-44 animate-pulse rounded-xl bg-white/5" />}>
            <AuthStatus />
          </Suspense>
        </div>
        <button
          type="button"
          className="inline-flex size-12 items-center justify-center rounded-2xl border-2 border-gold/40 bg-surface/70 text-gold-bright transition hover:border-gold lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label="Toggle menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id="mobile-menu"
            key="mobile-menu"
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-gold/15 bg-[#07130e]/98 lg:hidden"
          >
            <nav className="wrap flex max-h-[calc(100dvh-4.5rem)] flex-col gap-2 overflow-y-auto py-4" aria-label="Mobile">
              <Suspense>
                <NavLinks mobile onNavigate={() => setOpen(false)} />
              </Suspense>
              <div className="mt-3 flex flex-col gap-2 border-t border-white/5 pt-4">
                <Suspense>
                  <AuthStatus compact onNavigate={() => setOpen(false)} />
                </Suspense>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
