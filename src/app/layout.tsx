import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Public_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingAssistant } from "@/components/FloatingAssistant";
import { BackBar } from "@/components/BackButton";
import { SimplifiedModeBar } from "@/components/SimplifiedModeBar";
import { TelemetryReporter } from "@/components/TelemetryReporter";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const publicSans = Public_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "GovtConnect — Discover Government Benefits & Public Services in India",
    template: "%s | GovtConnect",
  },
  description:
    "Discover Central and State government schemes, scholarships, financial assistance, healthcare coverage, employment programs, and public service centres you may be eligible for.",
  keywords: [
    "Indian government schemes",
    "scholarships India",
    "West Bengal schemes",
    "eligibility checker",
    "Bangla Sahayata Kendra",
    "Swasthya Sathi",
    "PM-KISAN",
    "citizen benefits discovery",
  ],
  openGraph: {
    title: "GovtConnect — Discover Government Benefits You May Be Eligible For",
    description:
      "Find scholarships, financial assistance, healthcare benefits, employment opportunities, and government services based on your needs.",
    type: "website",
    locale: "en_IN",
    siteName: "GovtConnect",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${publicSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7FAFC] text-[#0F2744]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0F2744] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <AppProvider>
          <Navbar />
          <main id="main-content" className="flex-1">
            <SimplifiedModeBar />
            <BackBar />
            {children}
          </main>
          <Footer />
          <FloatingAssistant />
          <TelemetryReporter />
        </AppProvider>
      </body>
    </html>
  );
}
