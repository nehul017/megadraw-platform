import { ChevronRight, CircleHelp, Inbox, Mail } from "lucide-react";
import Link from "next/link";
import { GuestContact } from "@/features/support/guest-contact";
import { getContent } from "@/services/content";
import { site } from "@/lib/site";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const email = (await getContent())?.supportEmail || site.supportEmail;
  return (
    <main className="wrap grid items-start gap-6 pt-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10 lg:pt-9">
      <section>
        <h1 className="type-page">Message us</h1>
        <p className="mt-3 max-w-md text-lg leading-relaxed text-mist">
          Ask about your account, a table or a draw. You get a reference and a private key, so you can come back here for our reply.
        </p>
        <nav aria-label="Support resources" className="casino-panel mt-6 divide-y rounded-xl px-5">
          {email && <a href={`mailto:${encodeURIComponent(email).replace("%40", "@")}`} className="flex min-h-14 items-center gap-3 font-semibold wrap-anywhere hover:text-gold-bright">
            <Mail className="size-5 shrink-0 text-gold" aria-hidden />{email}
          </a>}
          <Link href="/dashboard/support" className="flex min-h-14 items-center gap-3 font-semibold hover:text-gold-bright">
            <Inbox className="size-5 text-gold" aria-hidden />My help tickets<ChevronRight className="ml-auto size-5 text-gold" aria-hidden />
          </Link>
          <Link href="/help" className="flex min-h-14 items-center gap-3 font-semibold hover:text-gold-bright">
            <CircleHelp className="size-5 text-gold" aria-hidden />Help desk<ChevronRight className="ml-auto size-5 text-gold" aria-hidden />
          </Link>
        </nav>
      </section>
      <section className="casino-panel rounded-xl p-5 sm:p-7" aria-label="Guest support">
        <GuestContact />
      </section>
    </main>
  );
}
