import { Megaphone } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";
import type { Entry } from "@/services/content";

export function Notices({ banner, announcement, news }: { banner?: Entry; announcement?: string; news: Entry[] }) {
  const items = [
    ...(banner ? [{ key: `banner-${banner.key}`, title: banner.title, body: banner.body }] : []),
    ...news.map((item) => ({ key: item.key, title: item.title, body: item.body })),
  ];
  if (!items.length && !announcement) return null;

  return (
    <section aria-labelledby="notices-title" className="relative pb-6">
      <Reveal className="home-wrap">
        <div className="casino-panel rounded-3xl p-6 sm:p-8">
          <h2 id="notices-title" className="type-label flex items-center gap-2.5 text-gold">
            <Megaphone className="size-4" aria-hidden /> Platform notices
          </h2>
          {announcement && <p className="mt-4 max-w-4xl text-paper/90">{announcement}</p>}
          {items.length > 0 && (
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <article key={item.key} className="rounded-2xl border border-line-soft bg-ink/40 p-5">
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-mist">{item.body}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}
