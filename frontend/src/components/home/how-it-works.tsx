import { ArrowRight, Check, Timer } from "lucide-react";
import type { ReactNode } from "react";
import { DigitalChip } from "@/components/casino/digital-chip";
import { SectionHeading } from "@/components/home/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

function TableArt() {
  const seats = [
    [50, 2], [84, 14], [98, 50], [84, 86], [50, 98], [16, 86], [2, 50], [16, 14],
  ];
  return (
    <div className="relative aspect-[2/1] w-[78%]">
      <div className="gold-rail absolute inset-0 rounded-[50%]" />
      <div className="felt absolute inset-[7%] rounded-[50%]" />
      <div className="absolute inset-[22%] rounded-[50%] border border-gold/40" />
      {seats.map(([x, y], i) => (
        <span
          key={i}
          className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold/70 shadow-md"
          style={{ left: `${x}%`, top: `${y}%`, background: i < 5 ? ["#18d69a", "#8555ef", "#f2c75a", "#4aa8ff", "#f87171"][i] : "#1d3a2e" }}
        />
      ))}
    </div>
  );
}

function FeeArt() {
  return (
    <div className="relative flex items-end gap-5">
      <div className="relative h-24 w-20">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="absolute left-1/2 -translate-x-1/2" style={{ bottom: i * 9 }}>
            <DigitalChip size={64} tone={i % 2 ? "crimson" : "gold"} />
          </span>
        ))}
      </div>
      <div className="mb-3 rounded-2xl border-2 border-gold/60 bg-black/50 px-4 py-2 text-center shadow-lg">
        <p className="text-xs font-extrabold tracking-wider text-gold uppercase">Entry Fee</p>
        <p className="font-display text-2xl font-bold text-paper">100</p>
      </div>
    </div>
  );
}

function JoinArt() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex -space-x-3">
        {[["#8555ef", "A"], ["#f2c75a", "M"], ["#18d69a", null]].map(([color, initial]) => (
          <span key={color} className="grid size-12 place-items-center rounded-full border-2 border-ink text-lg font-bold text-ink" style={{ background: color ?? undefined }}>
            {initial ?? <Check className="size-6" strokeWidth={3} />}
          </span>
        ))}
      </div>
      <span className="glow-pulse font-display rounded-2xl bg-[linear-gradient(180deg,#ffe9a8,#f2c75a_45%,#c99532)] px-7 py-2.5 text-lg font-bold tracking-wide text-[#2a1703] uppercase">
        Join Table
      </span>
    </div>
  );
}

function DrawArt() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-end gap-2.5">
        {[["#f87171", 7], ["#f2c75a", 21], ["#18d69a", 3], ["#4aa8ff", 15]].map(([color, number], i) => (
          <span
            key={number}
            className="lottery-ball ball-bounce size-12 text-base"
            style={{ "--ball": color, animationDelay: `${i * 0.18}s` } as React.CSSProperties}
          >
            <span>{number}</span>
          </span>
        ))}
      </div>
      <span className="flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 font-bold text-accent">
        <Timer className="size-4" aria-hidden /> Draw in 05:00
      </span>
    </div>
  );
}

const steps: { title: string; text: string; art: ReactNode; ball: string }[] = [
  { title: "Choose Your Table", text: "Look through the tables and pick the one you like best.", art: <TableArt />, ball: "#18d69a" },
  { title: "Check the Entry Fee", text: "Each table shows its entry fee, seats left and prizes up front. No surprises.", art: <FeeArt />, ball: "#f2c75a" },
  { title: "Join and Participate", text: "Press Join Table, confirm, and your seat is saved. Add a bid if the table allows it.", art: <JoinArt />, ball: "#8555ef" },
  { title: "Follow the Draw", text: "Watch the countdown, follow the draw live and see the winners on the Results page.", art: <DrawArt />, ball: "#4aa8ff" },
];

export function HowItWorks() {
  return (
    <section id="how-to-play" className="home-section relative scroll-mt-24 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 h-[30rem] w-[70rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-2/10 blur-[120px]" />
      <div className="home-wrap relative">
        <SectionHeading
          align="center"
          eyebrow="How to play"
          title={<>Four easy steps to <span className="gold-text">the draw</span></>}
          description="No complicated rules. If you can pick a seat, you can play."
        />
        <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((step, index) => (
            <li key={step.title} className="relative h-full">
              <Reveal delay={index * 0.1} className="h-full">
                <div className="game-card group flex h-full flex-col overflow-hidden rounded-[1.75rem] text-center hover:-translate-y-1">
                  <div aria-hidden className="relative grid h-48 place-items-center border-b-2 border-gold/20 bg-[radial-gradient(ellipse_at_50%_60%,rgb(8_124_84/40%),transparent_70%)]">
                    {step.art}
                  </div>
                  <div className="flex flex-1 flex-col items-center p-6">
                    <span className="lottery-ball -mt-12 size-14 text-xl ring-4 ring-[#0b1d16]" style={{ "--ball": step.ball } as React.CSSProperties}>
                      <span>{index + 1}</span>
                    </span>
                    <h3 className="mt-3 text-2xl font-semibold text-paper">{step.title}</h3>
                    <p className="mt-2 text-base leading-relaxed text-mist">{step.text}</p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
        <Reveal className="mt-10 flex justify-center">
          <ButtonLink href="/tables" variant="gold" size="2xl" className="btn-shine">
            Start Playing <ArrowRight className="size-6" />
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
