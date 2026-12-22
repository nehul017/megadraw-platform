"use client";

import { CalendarClock } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Component, type ReactNode } from "react";
import { useCasinoMedia } from "@/components/casino/casino-table-3d";
import { ButtonLink } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import type { PublicDraw } from "@/types/table";

const EntranceScene = dynamic(() => import("./entrance-scene").then((m) => m.EntranceScene), { ssr: false });

/** The photograph is complete on its own, so a graphics failure simply leaves it bare. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

/** The homepage opening: you arrive in your seat at the table. */
export function Entrance({ next }: { next?: PublicDraw }) {
  const media = useCasinoMedia();
  return (
    <section className="relative isolate -mt-(--topbar) flex flex-col justify-end overflow-hidden border-b border-gold/30 bg-[#030705] lg:min-h-[min(52rem,100svh)]">
      <div className="absolute inset-x-0 top-0 -z-10 h-[27rem] overflow-hidden sm:h-[34rem] lg:h-full">
        <Image src="/art/rooms/entrance.webp" alt="" fill sizes="(min-width: 1024px) 100vw, 180vw" loading="eager" fetchPriority="high"
          className="slow-push object-cover object-[92%_50%] lg:object-[70%_60%]" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,#030705_2%,rgb(3_7_5/70%)_24%,transparent_52%,rgb(3_7_5/55%))] lg:bg-[linear-gradient(90deg,#030705_18%,rgb(3_7_5/55%)_42%,transparent_62%),linear-gradient(180deg,rgb(3_7_5/60%),transparent_16%)]" />
      </div>
      <div className="absolute inset-x-0 top-14 -z-[5] h-[17rem] sm:h-[24rem] lg:inset-y-0 lg:left-[46%] lg:h-auto">
        {media.ready && media.webgl && <Quiet><EntranceScene reduced={media.reduced} compact={media.compact} /></Quiet>}
      </div>

      <div className="wrap pointer-events-none pt-[19rem] pb-8 sm:pt-[25rem] lg:my-auto lg:pt-[calc(var(--topbar)+2.5rem)] lg:pb-10">
        <div className="hero-rise pointer-events-auto max-w-[44rem]">
          <h1 className="font-marquee text-[clamp(1.9rem,9.6vw,3.4rem)] leading-[.98] text-paper lg:max-w-[7em] lg:text-[clamp(3.4rem,5.7vw,5.6rem)]">
            <span className="block">ENTER THE GAME.</span>{" "}
            <span className="block text-gold-bright">FIND YOUR TABLE.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-paper/90 sm:text-xl lg:max-w-md xl:max-w-xl">
            MegaDraw is an online casino floor where every table ends in a draw. Pick a table, take a seat and watch the winners come out.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <ButtonLink href="/tables" variant="gold" size="2xl" className="btn-shine max-sm:w-full">Explore Tables</ButtonLink>
            <ButtonLink href="/signup" variant="goldOutline" size="2xl" className="max-sm:flex-1">Sign Up</ButtonLink>
            <ButtonLink href="/login" variant="outline" size="2xl" className="max-sm:flex-1">Login</ButtonLink>
          </div>
          <p className="mt-4 text-mist">Free demo credits. No real money, no crypto.</p>
        </div>
      </div>

      {next && (
        <div className="border-t border-gold/25 bg-black/60">
          <Link href={`/draws/${next.id}`} className="wrap group flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <CalendarClock className="size-5 text-gold" aria-hidden />
            <span className="mr-auto min-w-0 text-paper/85">Next draw: <strong className="text-paper group-hover:text-gold-bright">{next.tableName}</strong></span>
            <Countdown target={next.scheduledAt} compact className="flap px-3 py-1.5 text-lg" />
          </Link>
        </div>
      )}
    </section>
  );
}
