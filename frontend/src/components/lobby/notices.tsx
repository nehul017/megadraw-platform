import { Megaphone } from "lucide-react";
import type { Entry } from "@/services/content";

/** Published CMS banner, announcement text and news. Renders nothing when there is no news. */
export function Notices({ banner, announcement, news }: { banner?: Entry; announcement?: string; news: Entry[] }) {
  const items = [...(banner ? [banner] : []), ...news];
  if (!items.length && !announcement) return null;
  return (
    <section aria-label="House notices" className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {announcement && (
        <p className="flex items-start gap-3 rounded-xl border border-gold/40 bg-[#2a200c] p-4 leading-relaxed text-gold-bright md:col-span-2 xl:col-span-3">
          <Megaphone className="mt-0.5 size-5 shrink-0" aria-hidden />{announcement}
        </p>
      )}
      {items.map((item) => (
        <article key={item.key} className="casino-panel rounded-xl p-4">
          <h3 className="flex items-start gap-2.5 text-lg leading-snug font-bold"><Megaphone className="mt-1 size-4.5 shrink-0 text-gold" aria-hidden />{item.title}</h3>
          <p className="mt-1.5 leading-relaxed whitespace-pre-line text-mist">{item.body}</p>
        </article>
      ))}
    </section>
  );
}
