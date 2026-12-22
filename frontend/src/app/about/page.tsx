import { PageIntro } from "@/components/content/page-intro";
import { site } from "@/lib/site";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <PageIntro placement="about" title={`What ${site.name} is`}>
      <p>
        {site.name} is an online draw room styled like a casino floor. You pick a table, take a seat and
        wait for the draw. Each table has a set number of seats and winners, and both are shown before you join.
      </p>
      <p>
        Everything runs on demo credits, which have no cash value. Some tables are free and others use demo credits
        for entry fees and bids. {site.name} is not a licensed gambling product and does not move money.
      </p>
    </PageIntro>
  );
}
