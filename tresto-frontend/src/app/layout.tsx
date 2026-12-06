import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PLATFORM_DESCRIPTOR, PLATFORM_NAME } from "@/lib/brand";

// Site-wide font; bound to --font-sans, which globals.css applies to <html>.
const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-sans",
  subsets: ["arabic", "latin"],
  weight: ["400", "600"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: PLATFORM_NAME, template: `%s | ${PLATFORM_NAME}` },
  description: PLATFORM_DESCRIPTOR,
  applicationName: PLATFORM_NAME,
  openGraph: { siteName: PLATFORM_NAME, title: PLATFORM_NAME, description: PLATFORM_DESCRIPTOR, locale: "ar_IQ", type: "website" },
  // Browser tab and "Add to Home Screen" icon.
  icons: {
    icon: "/EATRO-RED-LOGO.png",
    apple: "/EATRO-RED-LOGO.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlexSansArabic.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
