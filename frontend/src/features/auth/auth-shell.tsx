import { ArrowLeft, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { LotteryHero } from "@/components/hero/lottery-hero";

export function AuthShell({
  title,
  subtitle,
  children,
  scene = false,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  scene?: boolean;
}) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[1160px] flex-col gap-6 px-4 py-5 sm:px-8 sm:py-7">
      <header className="flex items-center justify-between gap-3">
        <Logo />
        <Link href="/" className="flex items-center gap-2 text-sm text-mist hover:text-paper">
          <ArrowLeft size={16} aria-hidden="true" /> Back home
        </Link>
      </header>
      <div className="my-auto grid w-full overflow-hidden rounded-3xl border border-line bg-ink-2 shadow-2xl max-lg:mx-auto max-lg:max-w-xl lg:grid-cols-[0.96fr_1.04fr]">
        <aside className={`relative isolate flex-col items-center justify-center overflow-hidden border-line bg-gradient-to-b from-accent/10 via-ink-2 to-ink ${scene ? "flex border-b py-4 lg:border-r lg:border-b-0 lg:py-9" : "hidden border-r py-9 lg:flex"}`}>
          <div className="surface-grid absolute inset-0 -z-10" />
          <div className="absolute top-1/4 -z-10 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
          {scene ? (
            <div className="relative h-[230px] w-full sm:h-[280px] lg:h-[420px]">
              <LotteryHero />
            </div>
          ) : (
            <Image src="/art/orbit.svg" alt="" width={740} height={540} unoptimized className="w-full max-w-[470px]" />
          )}
          <div className="hidden px-10 text-center lg:block">
            <p className="font-display text-[2.1rem] leading-tight font-bold">
              Follow the draw.<br /><span className="text-accent">Verify the result.</span>
            </p>
            <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-mist">
              Join free tables, track live countdowns and check every published result.
            </p>
          </div>
        </aside>
        <section className="my-auto w-full px-5 py-7 sm:px-10 sm:py-9 lg:px-12">
          <h1 className="font-display text-3xl font-bold">{title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-mist">{subtitle}</p>
          <div className="mt-5">{children}</div>
        </section>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-mist">
        <span className="flex items-center gap-2"><ShieldCheck size={16} className="text-accent" /> Free demo · No real money</span>
        <div className="flex gap-4">
          <Link href="/privacy" className="hover:text-paper">Privacy</Link>
          <Link href="/terms" className="hover:text-paper">Terms</Link>
          <Link href="/help" className="hover:text-paper">Help</Link>
        </div>
      </footer>
    </main>
  );
}
