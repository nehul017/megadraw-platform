import { PageIntro } from "@/components/content/page-intro";

export const metadata = { title: "Responsible Participation" };

export default function ResponsibleGamingPage() {
  return (
    <PageIntro placement="responsible-participation" title="Responsible participation">
      <p>
        MegaDraw uses demo credits only. Entry fees, bids and prizes are play money with no cash value, and there are
        no real-money or crypto wagers, deposits or withdrawals.
      </p>
      <p>
        If real-money play is introduced later, MegaDraw will require age checks, spending
        controls, and local licensing before those features go live. Until then, do not
        treat this website as gambling.
      </p>
      <p>
        If you feel pressure around games of chance, pause and seek local support services.
        MegaDraw will not encourage chasing losses or guaranteed returns.
      </p>
    </PageIntro>
  );
}
