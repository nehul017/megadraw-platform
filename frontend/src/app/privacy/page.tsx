import { PageIntro } from "@/components/content/page-intro";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <PageIntro placement="privacy" kicker="Legal" title="Privacy Policy">
      <p>
        We store the name, email, mobile number, and hashed password you provide at
        registration. Sessions are kept in HTTP-only cookies and a server-side session
        record so they can be revoked.
      </p>
      <p>
        Audit logs record authentication events and table joins. They are used to protect
        the integrity of draw history, not for advertising.
      </p>
      <p>
        Passwords are hashed with Argon2id and are never returned in API responses. Email
        verification and reset links are issued as opaque tokens stored only as hashes.
      </p>
    </PageIntro>
  );
}
