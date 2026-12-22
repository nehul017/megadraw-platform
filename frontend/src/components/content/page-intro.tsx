import { getContent } from "@/services/content";
import { ButtonLink } from "@/components/ui/button";

export async function PageIntro({
  kicker,
  title,
  placement,
  children,
}: {
  kicker: string;
  title: string;
  placement?: string;
  children: React.ReactNode;
}) {
  const custom = (await getContent())?.entries.find(item=>item.kind==="page" && item.key===placement);
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-8 lg:py-20">
      <p className="text-xs uppercase tracking-[0.18em] text-accent">{kicker}</p>
      <h1 className="font-display mt-3 text-4xl font-bold tracking-tight">{custom?.title ?? title}</h1>
      <div className="mt-8 space-y-5 rounded-3xl border border-line bg-gradient-to-br from-surface to-ink-2 p-6 leading-7 text-[#bdcadb] sm:p-9">
        {custom ? <p className="whitespace-pre-line">{custom.body}</p>:children}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        {placement==="responsible-participation" ? <ButtonLink href="/dashboard/settings">Participation settings</ButtonLink> :
          <ButtonLink href="/tables">Explore tables</ButtonLink>}
        {placement!=="help" && <ButtonLink href="/contact" variant="outline">Contact support</ButtonLink>}
      </div>
    </main>
  );
}
