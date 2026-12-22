import { HousePromises } from "@/components/guide/house-promises";
import { HowToPlay } from "@/components/guide/how-to-play";
import { ButtonLink } from "@/components/ui/button";
import { getContent } from "@/services/content";

export const metadata = { title: "How to play" };

export default async function HowItWorksPage() {
  const page = (await getContent())?.entries.find((e) => e.kind === "page" && e.key === "how-it-works");
  return (
    <main className="wrap space-y-6 pt-7 lg:pt-9">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="type-page">{page?.title ?? "How to play"}</h1>
          <p className="mt-2 max-w-3xl text-lg leading-relaxed whitespace-pre-line text-mist">{page?.body ?? "Four steps. If you can pick a seat, you can play."}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/tables" variant="gold" size="lg">Find a table</ButtonLink>
          <ButtonLink href="/faq" variant="outline" size="lg">Questions</ButtonLink>
        </div>
      </header>
      <HowToPlay />
      <HousePromises />
    </main>
  );
}
