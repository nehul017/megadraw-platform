import { PageIntro } from "@/components/content/page-intro";
import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Help Center" };

export default function HelpPage() {
  return (
    <PageIntro placement="help" kicker="Support" title="Help Center">
      <p>
        Most questions are covered in How It Works and the FAQ on the home page.
        Account issues usually come down to email verification or an expired reset link.
      </p>
      <p>
        Use the account security page to resend a verification message, or start a password reset from the sign-in screen.
      </p>
      <div className="flex flex-wrap gap-3 pt-4">
        <ButtonLink href="/how-it-works">How it works</ButtonLink>
        <ButtonLink href="/contact" variant="secondary">
          Contact
        </ButtonLink>
      </div>
    </PageIntro>
  );
}
