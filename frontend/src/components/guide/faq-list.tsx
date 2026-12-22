import { ChevronDown } from "lucide-react";

const faqs = [
  {
    q: "What is MegaDraw?",
    a: "MegaDraw is a fun, casino-style game room. You pick a table, join it, and wait for the draw. When the draw happens, winners are picked at random and shown in the draw room. Right now you play with demo credits only. Real money and crypto play are turned off.",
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
    a: "Before each draw we lock in a secret code and show a fingerprint of it. After the draw we reveal the code, so anyone can check the winners were picked fairly. You can see this on every result page under Check this draw yourself.",
  },
  {
    q: "Where can I see my tables and results?",
    a: "Log in and open My Tables to see every table you joined. My Results shows how each draw went, and your wallet shows every credit that came in or went out.",
  },
];

export function FaqList({ extra = [], limit }: { extra?: { title: string; body: string }[]; limit?: number }) {
  const items = [...extra.map((e) => ({ q: e.title, a: e.body })), ...faqs].slice(0, limit);
  return (
    <div className="casino-panel divide-y overflow-hidden rounded-xl">
      {items.map((item) => (
        <details key={item.q} className="faq-item group open:bg-gold/5">
          <summary className="flex min-h-16 list-none items-center gap-4 px-5 py-3 text-lg font-bold hover:text-gold-bright sm:px-6 [&::-webkit-details-marker]:hidden">
            <span className="flex-1">{item.q}</span>
            <ChevronDown className="size-5 shrink-0 text-gold transition-transform duration-300 group-open:rotate-180" aria-hidden />
          </summary>
          <p className="max-w-3xl px-5 pb-6 leading-7 whitespace-pre-line text-mist sm:px-6">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
