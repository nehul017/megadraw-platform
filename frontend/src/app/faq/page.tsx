import { Faq } from "@/components/home/faq";
import { ButtonLink } from "@/components/ui/button";
import { getContent } from "@/services/content";

export const metadata = { title: "Frequently asked questions" };
export default async function Questions() {
  const extra = (await getContent())?.entries.filter(item=>item.kind==="faq");
  return <main>
    <h1 className="sr-only">MegaDraw help</h1>
    <Faq extra={extra}/>
    <div className="mb-14 text-center"><ButtonLink href="/contact">Ask a question</ButtonLink></div>
  </main>;
}
