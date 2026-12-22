import { HowItWorks } from "@/components/home/how-it-works";
import { ButtonLink } from "@/components/ui/button";
import { getContent } from "@/services/content";
import { TrustFeatures } from "@/components/home/trust-features";

export const metadata = {
  title: "How It Works",
};

export default async function HowItWorksPage() {
  const page = (await getContent())?.entries.find(e=>e.kind==="page" && e.key==="how-it-works");
  return (
    <main>
      <div className="wrap pt-16">
        <p className="text-xs uppercase tracking-[0.18em] text-accent">Guide</p>
        <h1 className="font-display mt-3 max-w-2xl text-4xl tracking-tight">
          {page?.title ?? "From registration to a published draw record"}
        </h1>
        {page && <p className="mt-5 max-w-3xl whitespace-pre-line text-mist">{page.body}</p>}
      </div>
      <HowItWorks />
      <TrustFeatures />
      <div className="wrap flex flex-wrap gap-3 py-12">
        <ButtonLink href="/signup">Create an account</ButtonLink>
        <ButtonLink href="/tables" variant="secondary">
          Browse tables
        </ButtonLink>
      </div>
    </main>
  );
}
