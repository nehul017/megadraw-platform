import { ArrowRight, Bitcoin, Lock } from "lucide-react";
import { cookies } from "next/headers";
import { DigitalChip } from "@/components/casino/digital-chip";
import { SectionHeading } from "@/components/home/section-heading";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { accessCookie } from "@/services/auth-config";
import { getWallets } from "@/services/finance";
import { credits, type Wallets } from "@/types/finance";

async function loadWallets(): Promise<Wallets | null> {
  const store = await cookies();
  if (!store.get(accessCookie)) return null;
  return getWallets().catch(() => null);
}

export async function WalletSection() {
  const wallets = await loadWallets();
  const policy = wallets?.policy;
  const cryptoOn = Boolean(policy?.simulatedCryptoEnabled || policy?.cryptoDepositsEnabled || policy?.cryptoWithdrawalsEnabled);

  return (
    <section id="wallet" className="home-section relative scroll-mt-24">
      <div className="home-wrap">
        <SectionHeading
          eyebrow="Your wallet"
          title={<>Your balance, <span className="gold-text">made simple</span></>}
          description="You play with demo credits. They pay for entry fees and bids, and any prizes you win come back as credits."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Reveal className="h-full">
            <article className="velvet-panel relative h-full overflow-hidden rounded-[1.75rem] border-2 border-gold/40 p-7 sm:p-9">
              <div aria-hidden className="pointer-events-none absolute -top-6 -right-6 opacity-90">
                <DigitalChip size={130} tone="gold" value="MD" />
              </div>
              <Badge tone="gold">No cash value</Badge>
              <h3 className="mt-4 text-3xl font-semibold">Demo Credits</h3>
              <p className="mt-3 max-w-md text-lg leading-relaxed text-[#d4ece1]">
                Play money for MegaDraw. Use it to join tables and place bids.
                {(!policy || policy.demoCreditsEnabled) && " You can claim free credits every day from your wallet."}
              </p>
              {wallets ? (
                <dl className="mt-6 grid max-w-md grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                    <dt className="text-sm font-bold text-[#cfe8dd]">Ready to play</dt>
                    <dd className="font-display mt-1 text-2xl font-semibold text-gold-bright">{credits(wallets.internal.available)}</dd>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                    <dt className="text-sm font-bold text-[#cfe8dd]">On your tables</dt>
                    <dd className="font-display mt-1 text-2xl font-semibold text-paper">{credits(wallets.internal.reserved)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-6 max-w-md rounded-2xl border border-white/10 bg-black/30 p-4 text-base text-[#cfe8dd]">
                  Log in to see your balance.
                </p>
              )}
              <p className="mt-4 max-w-md text-sm text-[#a8cbbb]">
                &ldquo;On your tables&rdquo; is credits held for tables you joined. You get them back if you leave before joining closes.
              </p>
            </article>
          </Reveal>

          <Reveal delay={0.1} className="h-full">
            <article className="relative h-full overflow-hidden rounded-[1.75rem] border-2 border-accent-2/40 bg-[radial-gradient(ellipse_80%_70%_at_100%_0%,rgb(133_85_239/30%),transparent_60%),radial-gradient(ellipse_60%_60%_at_0%_100%,rgb(74_168_255/16%),transparent_60%),linear-gradient(180deg,#171230,#0c0b1c)] p-7 sm:p-9">
              <span aria-hidden className="pointer-events-none absolute top-6 right-6 grid size-20 place-items-center rounded-full bg-accent-2/25 text-[#d3c4ff] ring-2 ring-accent-2/40">
                <Bitcoin className="size-10" />
              </span>
              <Badge tone="violet">{cryptoOn ? "Test mode" : "Coming later"}</Badge>
              <h3 className="mt-4 text-3xl font-semibold">Crypto Balance</h3>
              <p className="mt-3 max-w-md text-lg leading-relaxed text-[#d6d0ef]">
                When it is switched on, your crypto shows up here. It is kept completely separate from demo credits and the two are never mixed.
              </p>
              {wallets?.crypto.length ? (
                <ul className="mt-6 flex max-w-md flex-wrap gap-2">
                  {Array.from(new Set(wallets.crypto.map(({ asset }) => asset.symbol))).map((symbol) => (
                    <li key={symbol} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm font-bold">{symbol}</li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-6 flex max-w-md items-start gap-2 rounded-2xl border border-white/10 bg-black/30 p-4 text-base text-[#d6d0ef]">
                <Lock className="mt-0.5 size-5 shrink-0 text-[#c4b1ff]" aria-hidden />
                You can&apos;t play with crypto yet. MegaDraw will never ask for your private keys.
              </p>
            </article>
          </Reveal>
        </div>

        <Reveal className="mt-8 flex flex-col items-start gap-5 rounded-3xl border border-gold/20 bg-black/25 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl text-base text-mist">
            Real-money deposits, withdrawals and betting are turned off for now. They stay off until all the required legal approvals are in place.
          </p>
          <ButtonLink href="/dashboard/wallet" variant="gold" size="lg" className="shrink-0">
            Open My Wallet <ArrowRight className="size-5" />
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
