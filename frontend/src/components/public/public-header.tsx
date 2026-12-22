"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const links = [
  { href: "/tables", label: "Play Tables" },
  { href: "/draws", label: "Draw Room" },
  { href: "/winners", label: "Winners" },
  { href: "/how-it-works", label: "How to Play" },
  { href: "/faq", label: "Questions" },
];

function subscribe(listener: () => void) {
  window.addEventListener("scroll", listener, { passive: true });
  return () => window.removeEventListener("scroll", listener);
}

/** Header for visitors who are not signed in. Members get the casino rail instead. */
export function PublicHeader() {
  const path = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const scrolled = useSyncExternalStore(subscribe, () => window.scrollY > 24, () => false);
  // The homepage picture runs up behind the header until you scroll.
  const clear = path === "/" && !scrolled && !open;

  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpenAt(null); };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);

  const active = (href: string) => path === href || path.startsWith(`${href}/`);

  return (
    <header className={cn("sticky top-0 z-40 border-b transition-colors duration-300", clear ? "border-transparent" : "border-gold/25 bg-[#080d0a]/97")}>
      <div className="wrap flex h-(--topbar) items-center gap-2 sm:gap-3">
        <Logo className="mr-auto" />
        <nav aria-label="Primary" className="mr-auto hidden items-center lg:flex">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={cn("flex min-h-11 items-center border-b-2 px-3 font-semibold transition xl:px-4",
                active(href) ? "border-gold text-gold-bright" : "border-transparent text-paper/85 hover:text-gold-bright")}>
              {label}
            </Link>
          ))}
        </nav>
        <ButtonLink href="/login" variant="ghost" className="max-sm:hidden">Login</ButtonLink>
        <ButtonLink href="/signup" variant="gold" className="max-sm:px-4">Sign Up</ButtonLink>
        <button type="button" aria-label="Toggle menu" aria-expanded={open} aria-controls="public-menu"
          onClick={() => setOpenAt(open ? null : path)}
          className="grid size-11 shrink-0 place-items-center rounded-lg border border-gold/40 bg-black/45 text-gold-bright lg:hidden">
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="public-menu" aria-label="Mobile" className="wrap absolute inset-x-0 top-full max-h-[calc(100dvh-var(--topbar))] overflow-y-auto border-b border-gold/40 bg-[#080d0a] pt-2 pb-6 shadow-lift lg:hidden">
          <ul className="divide-y divide-gold/15">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} onClick={() => setOpenAt(null)} aria-current={active(href) ? "page" : undefined}
                  className={cn("flex min-h-15 items-center font-marquee text-2xl", active(href) ? "text-gold-bright" : "text-paper")}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <ButtonLink href="/login" variant="goldOutline" size="xl" className="mt-4 w-full">Login</ButtonLink>
        </nav>
      )}
    </header>
  );
}
