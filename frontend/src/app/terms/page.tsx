import { PageIntro } from "@/components/content/page-intro";

export const metadata = { title: "Terms and Conditions" };

export default function TermsPage() {
  return (
    <PageIntro placement="terms" kicker="Legal" title="Terms and Conditions">
      <p>
        These terms apply to the MegaDraw demo. By creating an account you
        agree to use the service for demonstration and evaluation only.
      </p>
      <p>
        Tables, occupancy figures, and winner lists may include sample data. They do not
        create a right to any prize, credit, or payment.
      </p>
      <p>
        You are responsible for keeping your password private. MegaDraw may suspend accounts
        that attempt to interfere with draw records or other participants.
      </p>
      <p>
        Real-money features, if ever offered, will require a separate legal review and will
        not be enabled by these terms.
      </p>
    </PageIntro>
  );
}
