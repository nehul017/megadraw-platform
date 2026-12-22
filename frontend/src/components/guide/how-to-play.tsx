"use client";

import Image from "next/image";
import { useState } from "react";
import { DigitalChip } from "@/components/casino/digital-chip";
import { cn } from "@/lib/cn";

const steps = [
  { title: "Choose your table", text: "Walk the floor and pick a table you like. Each one shows its entry fee, seats left and number of winners.", art: "/art/rooms/emerald.webp", position: "50% 60%" },
  { title: "Get your credits", text: "You play with free demo credits. Claim them from your wallet. They have no cash value.", art: "/art/rooms/vault.webp", position: "80% 50%" },
  { title: "Take a seat", text: "Press Join table and confirm. Your entry fee is held, and you get it back if you leave before joining closes.", art: "/art/rooms/gold.webp", position: "50% 60%" },
  { title: "Watch the draw", text: "When the clock reaches zero, the draw picks winners at random. Every seat has the same chance.", art: "/art/rooms/stage-draw.webp", position: "50% 40%" },
] as const;

/** A walkthrough the player can click through; every step stays readable without clicking. */
export function HowToPlay() {
  const [active, setActive] = useState(0);
  return (
    <section aria-label="How to play in four steps" className="grid overflow-hidden rounded-xl border border-gold/45 bg-black lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div aria-hidden className="relative min-h-56 sm:min-h-80 lg:min-h-[34rem]">
        {steps.map((step, i) => (
          <Image key={step.art} src={step.art} alt="" fill loading={i ? "lazy" : "eager"} sizes="(min-width: 1024px) 50vw, 100vw"
            style={{ objectPosition: step.position }}
            className={cn("object-cover transition-[opacity,scale] duration-700", i === active ? "scale-100 opacity-100" : "scale-105 opacity-0")} />
        ))}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_65%,#000)] max-lg:bg-[linear-gradient(180deg,transparent_60%,#000)]" />
      </div>
      <ol className="flex flex-col justify-center gap-2 p-4 sm:p-6">
        {steps.map((step, i) => (
          <li key={step.title}>
            <button type="button" aria-pressed={i === active} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
              className={cn("flex w-full items-start gap-4 rounded-xl border p-4 text-left transition duration-300",
                i === active ? "room-felt border-gold/60" : "border-transparent hover:border-gold/30")}>
              <DigitalChip size={52} value={String(i + 1)} tone={i === active ? "gold" : "emerald"} />
              <span>
                <span className="block type-table-title">{step.title}</span>
                <span className="mt-1.5 block leading-7 text-paper/80">{step.text}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
