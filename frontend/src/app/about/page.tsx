import { PageIntro } from "@/components/content/page-intro";
import { site } from "@/lib/site";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <PageIntro placement="about" kicker="About" title={`What ${site.name} is`}>
      <p>
        {site.name} is a table-based draw platform. Participants join rooms with a published
        capacity. Administrators configure how many placements a draw will publish. Those
        values live on the server and are written into an audit history.
      </p>
      <p>
        All tables are free demonstrations. It is not a licensed
        gambling product and does not move money.
      </p>
    </PageIntro>
  );
}
