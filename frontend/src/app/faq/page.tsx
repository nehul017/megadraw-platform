import { FaqList } from "@/components/guide/faq-list";
import { ButtonLink } from "@/components/ui/button";
import { getContent } from "@/services/content";

export const metadata = { title: "Frequently asked questions" };

export default async function Questions() {
  const extra = (await getContent())?.entries.filter((item) => item.kind === "faq");
  return (
    <main className="wrap grid items-start gap-6 pt-7 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-10 lg:pt-9">
      <header className="lg:sticky lg:top-24">
        <h1 className="type-page">Questions and answers</h1>
        <p className="mt-3 text-lg leading-relaxed text-mist">Short answers about tables, credits and draws.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/contact" variant="gold" size="lg">Ask a question</ButtonLink>
          <ButtonLink href="/how-it-works" variant="outline" size="lg">How to play</ButtonLink>
        </div>
      </header>
      <FaqList extra={extra} />
    </main>
  );
}
