import type { Metadata, Viewport } from "next";
import { Archivo, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { Providers } from "@/components/providers";
import { auth } from "@/lib/auth";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// One variable family does everything; its width axis gives the narrow labels.
const sans = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-sans" });
// Figures, small labels and the code editor.
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Company-Wise LeetCode Questions, Free · CompanyHub",
    template: "%s · CompanyHub",
  },
  description:
    "Free company-wise LeetCode questions for Google, Amazon, Meta, Microsoft and 650+ more, ranked by how often each one is asked. Filter by topic and track your progress.",
  // "./" is the page's own path, so filters and *.vercel.app copies all point to one address.
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "CompanyHub", url: "./" },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sans.variable} ${mono.variable} font-sans`}>
        <Providers session={session}>{children}</Providers>
        {/* Counts visits without cookies. Needs Web Analytics switched on in Vercel. */}
        {process.env.VERCEL_ENV === "production" && (
          <Script src="/_vercel/insights/script.js" strategy="lazyOnload" />
        )}
      </body>
    </html>
  );
}
