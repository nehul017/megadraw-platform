import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { getContent } from "@/services/content";
import { footerLinks } from "@/lib/site";

export async function PageIntro({ title, placement, children }: {
  title: string;
  placement?: string;
  children: React.ReactNode;
}) {
  const custom = (await getContent())?.entries.find((item) => item.kind === "page" && item.key === placement);
  return (
    <main className="wrap grid items-start gap-6 pt-7 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10 lg:pt-9">
      <article>
        <h1 className="type-page">{custom?.title ?? title}</h1>
        <div className="casino-panel mt-5 rounded-xl p-5 sm:p-8">
          <div className="max-w-[68ch] space-y-5 text-[1.0625rem] leading-8 text-paper/90">
            {custom ? <p className="whitespace-pre-line">{custom.body}</p> : children}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          {placement === "responsible-participation" ? <ButtonLink href="/dashboard/settings" variant="gold">Take a break</ButtonLink>
            : <ButtonLink href="/tables" variant="gold">See the tables</ButtonLink>}
          <ButtonLink href="/contact" variant="outline">Message us</ButtonLink>
        </div>
      </article>
      <nav aria-label="House policies" className="casino-panel rounded-xl p-3 lg:sticky lg:top-24">
        <ul>
          {footerLinks.legal.map((link) => (
            <li key={link.href}><Link href={link.href} className="flex min-h-11 items-center rounded-lg px-3 font-semibold text-mist hover:bg-gold/8 hover:text-paper">{link.label}</Link></li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
