import { ArrowRight, LayoutDashboard } from "lucide-react";
import { Eyebrow } from "@/components/home/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

export function CtaBand({ signedIn, allowSignups }: { signedIn: boolean; allowSignups: boolean }) {
  return (
    <section className="home-section relative pt-0">
      <Reveal className="home-wrap">
        <div className="relative overflow-hidden rounded-[2rem] p-[2px] gold-rail">
          <div className="velvet-panel relative overflow-hidden rounded-[calc(2rem-2px)] px-6 py-16 text-center sm:px-12 sm:py-20 lg:py-24">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div className="absolute top-1/2 left-1/2 size-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/15" />
              <div className="absolute top-1/2 left-1/2 size-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-gold/20" />
              <div className="absolute -top-24 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-gold/15 blur-[100px]" />
            </div>
            <div className="relative flex flex-col items-center">
              <Eyebrow>Your seat is waiting</Eyebrow>
              <h2 className="type-section mt-6 max-w-4xl text-balance">
                Ready to <span className="gold-text">play?</span>
              </h2>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#d4ece1] lg:text-xl">
                Pick a table, take your seat and enjoy the thrill of the draw.
              </p>
              <div className="mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                <ButtonLink href="/tables" variant="gold" size="2xl" className="btn-shine glow-pulse">
                  Explore Tables <ArrowRight className="size-6" />
                </ButtonLink>
                {signedIn ? (
                  <ButtonLink href="/dashboard/my-tables" variant="goldOutline" size="2xl">
                    <LayoutDashboard className="size-6" /> My Tables
                  </ButtonLink>
                ) : allowSignups ? (
                  <ButtonLink href="/signup" variant="goldOutline" size="2xl">
                    Sign Up Free
                  </ButtonLink>
                ) : null}
              </div>
              <p className="mt-8 text-sm text-[#a8cbbb]">Demo credits only. No real money or crypto play.</p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
