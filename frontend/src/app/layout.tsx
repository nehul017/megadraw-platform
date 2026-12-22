import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/nunito";
import "@fontsource-variable/fredoka";
import { SiteShell } from "@/components/layout/site-shell";
import { getContent } from "@/services/content";
import { site } from "@/lib/site";
import "@/styles/globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} · ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  openGraph: {
    title: site.name,
    description: site.description,
    type: "website",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const content = await getContent();
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-transparent font-sans text-paper antialiased">
        <SiteShell
          brand={{
            name: content?.platformName || site.name,
            logoUrl: content?.logoUrl || "",
          }}
          maintenance={content?.maintenanceMode ?? false}
          unavailable={!content}
        >
          {children}
        </SiteShell>
      </body>
    </html>
  );
}
