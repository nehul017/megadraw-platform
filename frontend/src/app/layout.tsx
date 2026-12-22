import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource/limelight";
import { SiteShell } from "@/components/layout/site-shell";
import { getContent } from "@/services/content";
import { entranceHeader, memberDestination } from "@/services/entrance";
import { currentUser } from "@/services/session";
import { site } from "@/lib/site";
import "@/styles/globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: {
    title: site.name,
    description: site.description,
    type: "website",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [content, user, request] = await Promise.all([getContent(), currentUser(), headers()]);
  // Redirecting here, before any HTML is sent, spares members a flash of the visitors' page.
  const entrance = request.get(entranceHeader);
  if (user && entrance) redirect(memberDestination(user, entrance));
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-ink font-sans text-paper antialiased">
        <SiteShell
          brand={{
            name: content?.platformName || site.name,
            logoUrl: content?.logoUrl || "",
          }}
          maintenance={content?.maintenanceMode ?? false}
          unavailable={!content}
          signedIn={Boolean(user)}
        >
          {children}
        </SiteShell>
      </body>
    </html>
  );
}
