import { Suspense } from "react";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { FeaturedTables } from "@/components/home/featured-tables";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Notices } from "@/components/home/notices";
import { QuickAnswers } from "@/components/home/quick-answers";
import { RecentResults } from "@/components/home/recent-results";
import { TrustFeatures } from "@/components/home/trust-features";
import { UpcomingDrawsStrip } from "@/components/home/upcoming-draws-strip";
import { WalletSection } from "@/components/home/wallet-section";
import { WinnerDistribution } from "@/components/home/winner-distribution";
import { getCurrentUser } from "@/services/auth";
import { getContent } from "@/services/content";

function SectionFallback({ tall = false }: { tall?: boolean }) {
  return (
    <div className="home-wrap home-section" aria-hidden>
      <div className="h-8 w-40 animate-pulse rounded-full bg-gold/10" />
      <div className="mt-5 h-12 w-80 max-w-full animate-pulse rounded-xl bg-surface" />
      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${tall ? "h-[38rem]" : "h-72"} animate-pulse rounded-[1.75rem] bg-surface/60`} />
        ))}
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [content, user] = await Promise.all([getContent(), getCurrentUser()]);
  const entries = content?.entries ?? [];
  return (
    <main>
      <Hero />
      <QuickAnswers />
      <Notices
        banner={entries.find((e) => e.kind === "banner")}
        announcement={content?.announcement}
        news={entries.filter((e) => e.kind === "announcement").slice(0, 3)}
      />
      <Suspense fallback={<SectionFallback tall />}>
        <FeaturedTables />
      </Suspense>
      <HowItWorks />
      <Suspense fallback={<SectionFallback />}>
        <UpcomingDrawsStrip />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <RecentResults />
      </Suspense>
      <WinnerDistribution />
      <Suspense fallback={<SectionFallback />}>
        <WalletSection />
      </Suspense>
      <TrustFeatures />
      <Faq extra={entries.filter((e) => e.kind === "faq")} />
      <CtaBand signedIn={Boolean(user)} allowSignups={content?.allowSignups ?? false} />
    </main>
  );
}
