import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import { Providers } from "./providers";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets:  ["latin"],
  variable: "--font-display",
  weight:   ["500", "700"],
  display:  "swap",
});

const inter = Inter({
  subsets:  ["latin"],
  variable: "--font-body",
  weight:   ["400", "500"],
  display:  "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets:  ["latin"],
  variable: "--font-mono",
  weight:   ["400", "500"],
  display:  "swap",
});

export const metadata: Metadata = {
  title:       { default: "HackRadar", template: "%s · HackRadar" },
  description: "Every hackathon, ideathon, and case competition across Mumbai & Pune — in one live feed. Verified data. Real countdowns.",
  keywords:    ["hackathon", "mumbai", "pune", "ideathon", "datathon", "case study", "college", "tech event"],
  authors:     [{ name: "HackRadar" }],
  creator:     "HackRadar",
  metadataBase: new URL("https://hackradar.zoronewbie.xyz"),
  openGraph: {
    type:        "website",
    siteName:    "HackRadar",
    title:       "HackRadar",
    description: "Every Hackathon. Every City. One Pulse.247 verified hackathons, ideathons, and case competitions across Mumbai & Pune.",
    url:         "https://hackradar.in",
    images: [{ url:"/og-image.png", width:1200, height:630 }],
  },
  twitter: {
    card:        "summary_large_image",
    title:       "HackRadar",
    description: "Mumbai & Pune hackathon discovery platform.",
    images:      ["/og-image.png"],
  },
  robots: {
    index:  true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  icons: {
    icon:  "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor:    "#050508",
  width:         "device-width",
  initialScale:  1,
  maximumScale:  5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body>
        <Providers>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  );
}
