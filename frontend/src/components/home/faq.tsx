import { ChevronDown, MessageCircleQuestion } from "lucide-react";
import { SectionHeading } from "@/components/home/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

const faqs = [
  {
    q: "What is MegaDraw?",
    a: "MegaDraw is a fun, casino-style game room. You pick a table, join it, and wait for the draw. When the draw happens, winners are picked at random and shown on the Results page. Right now you play with demo credits only. Real money and crypto play are turned off.",
  },
  {
    q: "How does a table work?",
    a: "Each table has a set number of seats, a time when joining closes, and a draw time. While the table is open you can take one seat. When joining closes, the seats are locked in and the draw picks the winners at the draw time.",
  },
  {
    q: "What is the entry fee?",
    a: "The entry fee is the number of demo credits you need to take a seat. It is put aside when you join. If you leave before joining closes, or the table is cancelled, you get it back. Some tables are free.",
  },
  {
    q: "What is a bid?",
    a: "Some tables let you add an optional bid on top of the entry fee. Bids make the prize pot bigger. They do not improve your chance of winning: every seat has the same chance. Each table shows its minimum and maximum bid.",
  },
  {
    q: "How are prizes shared?",
    a: "Entry fees and bids go into a prize pot. If the table keeps a small fee, it is shown up front and taken first. The rest is shared between the winners, as shown on the table page before you join.",
  },
  {
    q: "What are demo credits?",
    a: "Demo credits are play money for MegaDraw. They have no cash value. You can claim free credits from your wallet. Your wallet shows how many credits are ready to play and how many are held for tables you joined.",
  },
  {
    q: "Can I use crypto?",
    a: "Not yet. Your wallet has a separate crypto section that is kept apart from demo credits. Crypto deposits, withdrawals and play stay switched off until all approvals are in place. MegaDraw will never ask for your private keys.",
  },
  {
    q: "How do I know the draw is fair?",
    a: "Before each draw we lock in a secret code and show a fingerprint of it. After the draw we reveal the code, so anyone can check the winners were picked fairly. You can see this on every result page under the fairness check.",
  },
  {
    q: "Where can I see my tables and results?",
    a: "Log in and open My Tables to see every table you joined. Results shows how each draw went, and your wallet shows every credit that came in or went out.",
  },
];

export function Faq({ extra = [] }: { extra?: { title: string; body: string }[] }) {
  const items = [...extra.map((e) => ({ q: e.title, a: e.body })), ...faqs];
  return (
    <section id="faq" className="home-section relative scroll-mt-20">
      <div className="home-wrap grid gap-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            eyebrow="Questions"
            title={<>Got a <span className="gold-text">question?</span></>}
            description="Quick, simple answers about tables, fees, wallets and draws."
          />
          <Reveal className="mt-8 hidden rounded-3xl border border-gold/20 bg-black/25 p-6 lg:block">
            <MessageCircleQuestion className="size-8 text-gold" aria-hidden />
            <p className="font-display mt-3 text-xl font-semibold">Still need help?</p>
            <p className="mt-1 text-base text-mist">Our friendly team is happy to help with tables, your account and results.</p>
            <ButtonLink href="/help" variant="goldOutline" size="lg" className="mt-4">
              Get Help
            </ButtonLink>
          </Reveal>
        </div>
        <Reveal className="divide-y divide-white/8 overflow-hidden rounded-[1.75rem] border-2 border-gold/20 bg-black/25">
          {items.map((item, index) => (
            <details key={item.q} className="faq-item group transition-colors open:bg-gold/[0.04] hover:bg-white/[0.02]">
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 px-5 py-4 sm:px-7 [&::-webkit-details-marker]:hidden">
                <span className="lottery-ball size-9 shrink-0 text-sm" style={{ "--ball": ["#18d69a", "#f2c75a", "#8555ef", "#4aa8ff", "#f87171"][index % 5] } as React.CSSProperties}>
                  <span>{index + 1}</span>
                </span>
                <span className="flex-1 text-lg font-bold text-paper">{item.q}</span>
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-gold/25 text-gold transition group-open:rotate-180 group-open:bg-gold/15">
                  <ChevronDown className="size-5" aria-hidden />
                </span>
              </summary>
              <p className="max-w-3xl pr-6 pb-6 pl-[4.5rem] text-base leading-relaxed whitespace-pre-line text-mist sm:pr-16 sm:pl-[5rem]">{item.a}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
