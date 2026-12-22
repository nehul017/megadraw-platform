import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { footerLinks, site, socialLinks } from "@/lib/site";

const columns = [
  { title: "Explore", links: footerLinks.explore },
  { title: "Platform", links: footerLinks.platform },
  { title: "Legal", links: footerLinks.legal },
] as const;

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t-2 border-gold/20 bg-[#040b08]">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-72 w-[60rem] -translate-x-1/2 rounded-full bg-felt/10 blur-[110px]" />
      <div className="wrap relative mx-auto grid max-w-[1680px] gap-12 py-16 lg:grid-cols-[1.4fr_repeat(3,minmax(0,1fr))] lg:gap-10">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-base leading-relaxed text-mist">
            Pick a table, join the fun and follow the draw. A friendly online casino-style game room.
          </p>
          <p className="mt-5 flex max-w-sm items-start gap-2 rounded-2xl border border-gold/20 bg-black/30 p-4 text-sm leading-relaxed text-mist">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
            You play with demo credits that have no cash value. Real money, crypto play, deposits and withdrawals are turned off.
          </p>
          {socialLinks.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Social media">
              {socialLinks.map((link) => (
                <li key={link.key}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-xs font-medium text-paper/80 transition hover:border-gold/50 hover:text-gold"
                  >
                    {link.label} <ArrowUpRight className="size-3.5" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-3">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="font-display text-lg font-semibold text-gold">{column.title}</p>
              <ul className="mt-4 space-y-3 text-base">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-paper/75 transition hover:text-paper">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="relative border-t border-white/5">
        <div className="wrap mx-auto flex max-w-[1680px] flex-col gap-2 py-6 text-xs text-mist sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p>Demo credits only · No real money · Play responsibly</p>
        </div>
      </div>
    </footer>
  );
}
