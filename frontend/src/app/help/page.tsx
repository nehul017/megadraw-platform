import { ChevronRight, CircleHelp, Inbox, MessageCircle, Spade } from "lucide-react";
import Link from "next/link";
import { FaqList } from "@/components/guide/faq-list";
import { getContent } from "@/services/content";

export const metadata = { title: "Help desk" };

const desks = [
  { href: "/how-it-works", icon: Spade, title: "How to play", text: "Four steps from picking a table to the draw." },
  { href: "/faq", icon: CircleHelp, title: "Questions and answers", text: "Fees, bids, credits, prizes and fairness." },
  { href: "/contact", icon: MessageCircle, title: "Message us", text: "Send a question, even without an account." },
  { href: "/dashboard/support", icon: Inbox, title: "My help tickets", text: "Read our replies and continue a conversation." },
];

export default async function HelpPage() {
  const entries = (await getContent())?.entries;
  const custom = entries?.find((item) => item.kind === "page" && item.key === "help");
  return (
    <main className="wrap pt-7 lg:pt-9">
      <header>
        <h1 className="type-page">{custom?.title ?? "Help desk"}</h1>
        <p className="mt-2 max-w-3xl text-lg leading-relaxed whitespace-pre-line text-mist">{custom?.body ?? "What do you need a hand with?"}</p>
      </header>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {desks.map(({ href, icon: Icon, title, text }) => (
          <li key={href}>
            <Link href={href} className="room-felt group flex h-full items-center gap-5 rounded-xl border border-gold/35 p-5 transition hover:-translate-y-1 hover:border-gold-bright sm:p-6">
              <span className="brass grid size-14 shrink-0 place-items-center rounded-full"><Icon className="size-6" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="block type-table-title">{title}</span>
                <span className="mt-1 block text-paper/80">{text}</span>
              </span>
              <ChevronRight className="size-6 shrink-0 text-gold-bright transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <section className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="casino-panel rounded-xl p-5 sm:p-6">
          <h2 className="type-section">Trouble signing in?</h2>
          <p className="mt-2 leading-7 text-mist">
            Check that your email is verified, or <Link href="/forgot-password" className="font-bold text-gold-bright underline underline-offset-4">reset your password</Link>.
            You can send yourself a new verification email from your profile.
          </p>
        </div>
        <FaqList extra={entries?.filter((item) => item.kind === "faq")} limit={5} />
      </section>
    </main>
  );
}
