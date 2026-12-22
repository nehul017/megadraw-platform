import { ArrowUpRight, CircleHelp, Inbox, Mail } from "lucide-react";
import Link from "next/link";
import { GuestContact } from "@/features/support/guest-contact";
import { getContent } from "@/services/content";
import { site } from "@/lib/site";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const email = (await getContent())?.supportEmail || site.supportEmail;
  return (
    <main className="wrap grid items-start gap-8 py-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-12 md:py-16 lg:gap-20">
      <section className="md:pt-5">
        <p className="eyebrow">MegaDraw support</p>
        <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Talk to the team</h1>
        <p className="mt-4 max-w-md leading-7 text-mist">
          Send a guest message about your account, a table or a draw. We’ll give you a reference and a private key to check replies here.
        </p>
        <nav aria-label="Support resources" className="mt-7 divide-y divide-line border-y border-line">
          {email && <a href={`mailto:${encodeURIComponent(email).replace("%40", "@")}`} className="flex items-center gap-3 py-4 text-sm font-medium wrap-anywhere hover:text-accent">
            <Mail className="size-5 shrink-0 text-accent" aria-hidden />{email}
          </a>}
          <Link href="/dashboard/support" className="flex items-center gap-3 py-4 text-sm font-medium hover:text-accent">
            <Inbox className="size-5 text-accent" aria-hidden />Use your member inbox<ArrowUpRight className="ml-auto size-4" aria-hidden />
          </Link>
          <Link href="/help" className="flex items-center gap-3 py-4 text-sm font-medium hover:text-accent">
            <CircleHelp className="size-5 text-accent" aria-hidden />Browse the help center<ArrowUpRight className="ml-auto size-4" aria-hidden />
          </Link>
        </nav>
      </section>
      <section className="rounded-xl border border-line bg-surface p-5 sm:p-7" aria-label="Guest support">
        <GuestContact />
      </section>
    </main>
  );
}
