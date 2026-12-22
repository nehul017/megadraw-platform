import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";

const answers = [
  {
    ball: "#18d69a",
    question: "What is MegaDraw?",
    answer: "A fun online game room. Pick a table, take a seat and wait for the draw to pick the winners.",
    href: "#how-to-play",
    link: "How to play",
  },
  {
    ball: "#f2c75a",
    question: "Which tables can I play?",
    answer: "Classic, VIP and special tables. Each one shows its seats, prizes and draw time.",
    href: "#tables",
    link: "See the tables",
  },
  {
    ball: "#f87171",
    question: "How much does it cost?",
    answer: "Every table shows its Entry Fee before you join. You play with demo credits, not real money.",
    href: "#wallet",
    link: "About credits",
  },
  {
    ball: "#8555ef",
    question: "How do I join?",
    answer: "Open a table, press JOIN TABLE, check the fee and confirm. That's it, your seat is saved.",
    href: "/tables",
    link: "Join a table",
  },
  {
    ball: "#4aa8ff",
    question: "When is the draw?",
    answer: "Each table has its own draw time with a live countdown, so you always know when it starts.",
    href: "#draws",
    link: "Next draws",
  },
  {
    ball: "#27d8dc",
    question: "Where are the results?",
    answer: "Winners are posted on the Results page after every draw, for everyone to see.",
    href: "/draws#history",
    link: "See results",
  },
] as const;

export function QuickAnswers() {
  return (
    <section aria-labelledby="quick-answers" className="relative pb-6">
      <div className="home-wrap">
        <h2 id="quick-answers" className="sr-only">MegaDraw in six quick answers</h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {answers.map((item, index) => (
            <li key={item.question}>
              <Reveal delay={index * 0.05} className="h-full">
                <Link
                  href={item.href}
                  className="group flex h-full items-start gap-4 rounded-3xl border border-gold/20 bg-[linear-gradient(160deg,rgb(19_44_34/85%),rgb(8_20_15/90%))] p-5 transition hover:-translate-y-1 hover:border-gold/60 hover:shadow-[0_18px_50px_rgb(0_0_0/40%),0_0_30px_rgb(217_180_106/12%)]"
                >
                  <span className="lottery-ball size-12 shrink-0 text-lg" style={{ "--ball": item.ball } as React.CSSProperties}>
                    <span>{index + 1}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="font-display block text-xl font-semibold text-paper">{item.question}</span>
                    <span className="mt-1.5 block text-base leading-relaxed text-mist">{item.answer}</span>
                    <span className="mt-3 inline-flex items-center gap-1.5 font-bold text-gold transition-all group-hover:gap-2.5">
                      {item.link} <ArrowRight className="size-4" aria-hidden />
                    </span>
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
