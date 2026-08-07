import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

import { Navbar } from "@/components/navigation";
import { SiteFooter } from "@/components/site-footer";
import { AnalyticsScripts } from "@/components/analytics-scripts";
import { JsonLd } from "@/components/json-ld";
import { WhatsAppButton } from "@/components/whatsapp-button";

import { company } from "@/lib/constants";
import { travelBusinessJsonLd } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: {
    default: `${company.name} | Travel Smarter. Move Faster.`,
    template: `%s | ${company.name}`,
  },
  description:
    "Visa assistance, flight requests, documentation support and travel consultations for Uganda, Kuwait, UAE, East Africa and GCC countries.",
  openGraph: {
    title: company.name,
    description: company.tagline,
    url: siteUrl(),
    siteName: company.name,
    images: [{ url: "/jay-logo.png", width: 1536, height: 864 }],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: company.name,
    description: company.tagline,
    images: ["/jay-logo.png"],
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AnalyticsScripts />
        <JsonLd data={travelBusinessJsonLd} />

        <Navbar />

        <main className="min-h-screen">
          {children}
        </main>

        <WhatsAppButton />
        <SiteFooter />
      </body>
    </html>
  );
}