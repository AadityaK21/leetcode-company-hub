import type { Metadata } from "next";
import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { auth } from "@/lib/auth";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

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
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sans.variable} ${display.variable} ${mono.variable} font-sans`}>
        <Providers session={session}>{children}</Providers>
      </body>
    </html>
  );
}
