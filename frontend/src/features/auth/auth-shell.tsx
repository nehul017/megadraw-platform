import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

/** The front door: the casino floor on one side, the form on the other. */
export function AuthShell({ title, subtitle, children }: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-svh bg-ink lg:grid-cols-[minmax(0,1.2fr)_minmax(30rem,1fr)]">
      <aside className="lg:sticky lg:top-0 lg:h-svh">
        <div className="relative isolate h-40 overflow-hidden sm:h-56 lg:h-full">
        <Image src="/art/rooms/lobby.webp" alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" loading="eager" className="slow-push -z-10 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,transparent_60%,var(--color-ink)),linear-gradient(0deg,rgb(3_5_4/80%),transparent_55%)] max-lg:bg-[linear-gradient(0deg,var(--color-ink),transparent_70%)]" />
        <div className="absolute inset-x-0 bottom-0 hidden p-10 lg:block">
          <p className="type-marquee max-w-lg">Your seat is waiting</p>
          <p className="mt-3 max-w-md text-lg text-paper/85">You play with demo credits. No real money, no crypto.</p>
        </div>
        </div>
      </aside>
      <div className="flex flex-col px-4 pb-6 sm:px-8 lg:px-12">
        <header className="flex min-h-18 items-center justify-between gap-3">
          <Logo />
          <Link href="/" className="flex min-h-11 items-center gap-2 font-semibold text-mist hover:text-paper">
            <ArrowLeft className="size-4.5" aria-hidden /> Lobby
          </Link>
        </header>
        <section className="my-auto w-full max-w-xl py-6 lg:mx-auto">
          <h1 className="type-page">{title}</h1>
          <p className="mt-2 text-lg text-mist">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </section>
        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[0.9375rem] text-mist">
          <span>Demo credits only. No real money.</span>
          <nav aria-label="Policies" className="flex gap-1">
            {[["Privacy", "/privacy"], ["Terms", "/terms"], ["Help", "/help"]].map(([label, href]) => (
              <Link key={href} href={href} className="flex min-h-11 items-center px-2 hover:text-paper">{label}</Link>
            ))}
          </nav>
        </footer>
      </div>
    </main>
  );
}
