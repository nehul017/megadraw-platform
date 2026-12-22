import { Eye, HeartHandshake, ScrollText, Scale } from "lucide-react";
import { SectionHeading } from "@/components/home/section-heading";
import { Reveal } from "@/components/ui/reveal";

const promises = [
  { icon: Scale, title: "Same chance for everyone", text: "Every seat has an equal chance to win. Bigger bids grow the prize, not your odds.", color: "#18d69a" },
  { icon: ScrollText, title: "Rules before you join", text: "Entry fee, seats, prizes and draw time are always shown before you take a seat.", color: "#f2c75a" },
  { icon: Eye, title: "Results for all to see", text: "Every finished draw is posted publicly, with a fairness check anyone can open.", color: "#4aa8ff" },
  { icon: HeartHandshake, title: "Play responsibly", text: "Take a break whenever you like and set your alerts from your account.", color: "#8555ef" },
] as const;

export function TrustFeatures() {
  return (
    <section id="fair-play" className="home-section relative scroll-mt-24">
      <div className="home-wrap">
        <SectionHeading
          align="center"
          eyebrow="Fair play"
          title={<>Fun, fair and <span className="gold-text">friendly</span></>}
          description="Our promises to every player at every table."
        />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map(({ icon: Icon, title, text, color }, index) => (
            <li key={title}>
              <Reveal delay={index * 0.07} className="h-full">
                <div className="game-card h-full rounded-[1.75rem] p-6 text-center hover:-translate-y-1">
                  <span
                    className="mx-auto grid size-16 place-items-center rounded-full ring-2"
                    style={{ background: `color-mix(in srgb, ${color} 18%, transparent)`, color, "--tw-ring-color": `color-mix(in srgb, ${color} 45%, transparent)` } as React.CSSProperties}
                  >
                    <Icon className="size-8" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-2xl font-semibold">{title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-mist">{text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-mist">
          We only promise what MegaDraw really does today. We don&apos;t claim certificates or approvals we don&apos;t have.
        </p>
      </div>
    </section>
  );
}
