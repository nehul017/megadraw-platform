import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { footerLinks, site, socialLinks } from "@/lib/site";

const columns = [
  { title: "Play", links: [
    { href: "/tables", label: "All tables" }, { href: "/draws", label: "Draw room" },
    { href: "/winners", label: "Winners" }, { href: "/how-it-works", label: "How to play" },
  ] },
  { title: "Get to know us", links: footerLinks.platform },
  { title: "The small print", links: footerLinks.legal },
];

export function PublicFooter() {
  return (
    <footer className="mt-16 border-t border-gold/25 bg-[#050806]">
      <div className="wrap grid gap-10 py-12 md:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm leading-relaxed text-mist">
            You play with demo credits that have no cash value. Real money, crypto play, deposits and withdrawals are turned off.
          </p>
          {socialLinks.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
              {socialLinks.map((link) => (
                <li key={link.key}><a href={link.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-gold-bright hover:underline">{link.label}</a></li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="font-bold text-gold">{column.title}</p>
              <ul className="mt-2">
                {column.links.map((link) => (
                  <li key={link.href}><Link href={link.href} className="flex min-h-10 items-center text-paper/80 hover:text-gold-bright">{link.label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <p className="wrap border-t border-gold/12 py-5 text-[0.9375rem] text-muted">© {new Date().getFullYear()} {site.name}</p>
    </footer>
  );
}
