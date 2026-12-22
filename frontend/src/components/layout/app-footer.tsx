import Link from "next/link";
import { footerLinks, site, socialLinks } from "@/lib/site";

/** House rules strip. Kept small: this is an app, so navigation lives in the rail. */
export function AppFooter() {
  return (
    <footer className="mt-14 border-t border-gold/15 bg-black/35">
      <div className="wrap flex flex-col gap-4 py-7 text-[0.9375rem] xl:flex-row xl:items-center xl:justify-between">
        <p className="max-w-2xl text-mist">
          © {new Date().getFullYear()} {site.name}. You play with demo credits that have no cash value. Real money, crypto play, deposits and withdrawals are turned off.
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {[...footerLinks.platform, ...footerLinks.legal].map((link) => (
            <li key={link.href}><Link href={link.href} className="text-paper/80 hover:text-gold-bright">{link.label}</Link></li>
          ))}
          {socialLinks.map((link) => (
            <li key={link.key}><a href={link.href} target="_blank" rel="noopener noreferrer" className="text-paper/80 hover:text-gold-bright">{link.label}</a></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
