import { PageIntro } from "@/components/content/page-intro";

export const metadata = { title: "Risk Disclosure" };

export default function RiskDisclosurePage() {
  return (
    <PageIntro placement="risk-disclosure" kicker="Legal" title="Risk Disclosure">
      <p>
        MegaDraw currently operates in demo mode. Joining fees, bids and prizes are recorded in demo credits, an
        internal unit with no monetary value that cannot be bought, sold, withdrawn or converted.
      </p>
      <p>
        Draw outcomes are random. Taking part in a table never guarantees a placement, a prize or any return. Sample
        payout percentages shown on the site are illustrative; only the rules published on each table apply to that
        table.
      </p>
      <p>
        Cryptocurrency wallet features are limited to supported asset and network information and simulated records.
        Deposits, withdrawals, conversion and crypto participation are disabled. Real-money or cryptocurrency wagering
        will not be enabled without the required legal approvals, licensing, age and identity verification and
        responsible-participation controls.
      </p>
      <p>
        If participation stops feeling like entertainment, use the participation break in your account settings or
        read our responsible participation guidance.
      </p>
    </PageIntro>
  );
}
