import { SectionHeading } from "@/components/home/section-heading";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/ui/reveal";

// Illustrative only: not the configuration of any real table.
const groups = [
  { label: "Winner #1", from: 1, to: 1, percent: 15, color: "#f2c75a", text: "The biggest single prize" },
  { label: "Winners #2 to #5", from: 2, to: 5, percent: 20, color: "#18d69a", text: "5% of the prize pot each" },
  { label: "Winners #6 to #15", from: 6, to: 15, percent: 30, color: "#4aa8ff", text: "3% of the prize pot each" },
  { label: "Winners #16 to #30", from: 16, to: 30, percent: 35, color: "#8555ef", text: "About 2.3% of the prize pot each" },
] as const;

export function WinnerDistribution() {
  const balls = Array.from({ length: 30 }, (_, i) => groups.find((g) => i + 1 >= g.from && i + 1 <= g.to)!);

  return (
    <section id="prizes" className="home-section relative scroll-mt-24 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute top-0 right-0 h-[34rem] w-[34rem] rounded-full bg-gold/[0.07] blur-[120px]" />
      <div className="home-wrap relative grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="Prizes"
            title={<>Lots of winners at <span className="gold-text">every table</span></>}
            description="Entry fees and bids go into one prize pot. After the draw, the pot is shared between the winners. Each table shows exactly how it shares its pot before you join."
          />
          <Reveal className="mt-8 rounded-3xl border border-gold/20 bg-black/25 p-5 text-base leading-relaxed text-mist">
            Some tables keep a small, clearly shown part of the pot as a fee before sharing. Draws are random, so no prize is ever guaranteed.
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <figure className="gold-frame relative overflow-hidden rounded-[1.75rem] p-6 sm:p-9 [--frame-fill:#0b1d16]" aria-labelledby="prize-caption">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id="prize-caption" className="text-2xl font-semibold">Example: a 30-winner table</h3>
              <Badge tone="gold">Example only</Badge>
            </div>

            <ol className="mt-7 grid grid-cols-6 gap-2 sm:grid-cols-10 sm:gap-2.5" aria-label="Winner positions">
              {balls.map((group, index) => (
                <li
                  key={index}
                  title={`Winner #${index + 1}`}
                  className="lottery-ball aspect-square text-xs sm:text-sm"
                  style={{ "--ball": group.color } as React.CSSProperties}
                >
                  <span>{index + 1}</span>
                </li>
              ))}
            </ol>

            <ul className="mt-7 space-y-2.5">
              {groups.map((group) => (
                <li key={group.label} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-black/25 px-4 py-3">
                  <span className="size-4 shrink-0 rounded-full" style={{ background: group.color }} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-paper">{group.label}</span>
                    <span className="block text-sm text-mist">{group.text}</span>
                  </span>
                  <span className="font-display text-2xl font-semibold text-gold-bright">{group.percent}%</span>
                </li>
              ))}
            </ul>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
