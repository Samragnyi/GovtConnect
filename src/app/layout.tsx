import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  Public_Sans,
  JetBrains_Mono,
  Noto_Sans_Devanagari,
  Noto_Sans_Bengali,
} from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingAssistant } from "@/components/FloatingAssistant";
import { BackBar } from "@/components/BackButton";
import { SimplifiedModeBar } from "@/components/SimplifiedModeBar";
import { TelemetryReporter } from "@/components/TelemetryReporter";
import { SkipLink } from "@/components/SkipLink";
import { getServerLanguage } from "@/lib/locales/server";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const publicSans = Public_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
});

const notoBengali = Noto_Sans_Bengali({
  variable: "--font-bengali",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialLanguage = await getServerLanguage();

  return (
    <html
      lang={initialLanguage}
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${publicSans.variable} ${jetbrainsMono.variable} ${notoDevanagari.variable} ${notoBengali.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('gc_theme');if(t==='dark'){var d=document.documentElement;d.classList.add('dark','gc-dark');d.style.colorScheme='dark';}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#F7FAFC] text-[#0F2744]">
        <AppProvider initialLanguage={initialLanguage}>
          <SkipLink />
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
