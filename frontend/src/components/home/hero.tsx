import { ArrowRight, CirclePlay, Gift, Timer, Trophy } from "lucide-react";
import { DigitalChip, type ChipTone } from "@/components/casino/digital-chip";
import { LotteryHero } from "@/components/hero/lottery-hero";
import { HeroEntrance } from "@/components/home/hero-entrance";
import { Eyebrow } from "@/components/home/section-heading";
import { ButtonLink } from "@/components/ui/button";

const perks = [
  { icon: Gift, label: "Play with free demo credits" },
  { icon: Timer, label: "Every table has a set draw time" },
  { icon: Trophy, label: "Winners shown to everyone" },
] as const;

const chips: { tone: ChipTone; value: string; size: number; className: string; rot: string; delay: string }[] = [
  { tone: "gold", value: "100", size: 74, className: "top-[6%] left-[4%]", rot: "-12deg", delay: "0s" },
  { tone: "crimson", value: "50", size: 58, className: "top-[14%] right-[6%]", rot: "18deg", delay: "-1.6s" },
  { tone: "violet", value: "25", size: 52, className: "bottom-[16%] left-[2%]", rot: "8deg", delay: "-3.1s" },
  { tone: "emerald", value: "10", size: 64, className: "right-[3%] bottom-[10%]", rot: "-20deg", delay: "-2.2s" },
];

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_62%,#0c241a_0%,#07130e_55%,#050c0a_100%)] [mask-image:linear-gradient(to_bottom,black_88%,transparent)] lg:bg-[radial-gradient(ellipse_48%_62%_at_74%_48%,#0c241a_0%,#07130e_55%,#050c0a_100%)]" />
        <div className="hero-drift absolute top-[6%] right-[-6%] h-[38rem] w-[38rem] rounded-full bg-felt/30 blur-[120px]" />
        <div className="hero-drift absolute top-[24%] right-[22%] h-80 w-80 rounded-full bg-gold/15 blur-[100px] [animation-delay:-5s]" />
        <div className="hero-drift absolute bottom-[-10rem] left-[-8rem] h-[28rem] w-[28rem] rounded-full bg-accent-2/25 blur-[110px] [animation-delay:-9s]" />
        <div className="hero-drift absolute top-[-6rem] left-[30%] h-72 w-72 rounded-full bg-sky/15 blur-[110px] [animation-delay:-3s]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink/80" />
      </div>
      <div className="home-wrap grid items-center gap-2 pt-8 pb-10 md:pt-12 lg:min-h-[min(860px,calc(100svh-84px))] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-6 lg:py-10">
        <div className="relative z-10 text-center lg:text-left">
          <HeroEntrance>
            <Eyebrow>Welcome to MegaDraw</Eyebrow>
          </HeroEntrance>
          <h1 className="type-display mt-6 text-paper drop-shadow-[0_6px_24px_rgb(0_0_0/55%)]">
            <HeroEntrance as="span" delay={0.08} className="block">Pick your table.</HeroEntrance>
            <HeroEntrance as="span" delay={0.16} className="block">
              <span className="gold-text">Join the excitement.</span>
            </HeroEntrance>
          </h1>
          <HeroEntrance delay={0.3}>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-[#d3e3da] sm:text-xl lg:mx-0">
              Explore exciting gaming tables, check participation details and experience the thrill of scheduled draws.
            </p>
          </HeroEntrance>
          <HeroEntrance delay={0.4}>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <ButtonLink href="/tables" variant="gold" size="2xl" className="btn-shine glow-pulse group">
                Explore Tables <ArrowRight className="size-6 transition-transform group-hover:translate-x-1" />
              </ButtonLink>
              <ButtonLink href="#how-to-play" variant="goldOutline" size="2xl">
                <CirclePlay className="size-6" /> How to Play
              </ButtonLink>
            </div>
          </HeroEntrance>
          <HeroEntrance delay={0.5}>
            <ul className="mx-auto mt-9 flex max-w-xl flex-wrap justify-center gap-2.5 lg:mx-0 lg:justify-start">
              {perks.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2 rounded-full border border-gold/25 bg-black/30 py-2 pr-4 pl-2 text-[0.95rem] font-bold text-paper backdrop-blur-sm">
                  <span className="grid size-8 place-items-center rounded-full bg-gold/20 text-gold-bright">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-mist">Demo credits only. Real money and crypto play are turned off.</p>
          </HeroEntrance>
        </div>
        <HeroEntrance
          delay={0.16}
          className="relative -mx-4 h-[380px] sm:mx-0 sm:h-[500px] md:h-[600px] lg:h-[min(720px,calc(100svh-100px))] lg:min-h-[540px] [&_canvas]:outline-none"
        >
          <div aria-hidden className="pointer-events-none absolute inset-[4%] rounded-full bg-[radial-gradient(circle,rgb(24_214_154/16%),transparent_62%)]" />
          <div aria-hidden className="pointer-events-none absolute inset-x-[8%] bottom-[6%] h-[30%] rounded-[50%] bg-felt/40 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute inset-x-[18%] bottom-[12%] h-[16%] rounded-[50%] bg-gold/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute inset-[10%] rounded-full bg-[radial-gradient(circle,rgb(240_212_143/12%),transparent_65%)]" />
          <LotteryHero />
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {chips.map((chip) => (
              <span
                key={chip.value}
                className={`chip-float absolute ${chip.className}`}
                style={{ "--chip-rot": chip.rot, animationDelay: chip.delay } as React.CSSProperties}
              >
                <DigitalChip tone={chip.tone} value={chip.value} size={chip.size} className="max-sm:scale-75" />
              </span>
            ))}
          </div>
        </HeroEntrance>
      </div>
    </section>
  );
}
