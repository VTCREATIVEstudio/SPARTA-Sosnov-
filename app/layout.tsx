import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import {
  HOMEPAGE_FALLBACK_DESCRIPTION,
  HOMEPAGE_FALLBACK_TITLE,
} from "@/features/homepage/homepage-seo";
import { getSiteUrl } from "@/lib/env";

import "./globals.css";

const inter = localFont({
  display: "swap",
  src: "../public/fonts/InterVariable.woff2",
  variable: "--font-inter",
  weight: "400 700",
});

export const metadata: Metadata = {
  description: HOMEPAGE_FALLBACK_DESCRIPTION,
  icons: {
    apple: [{ sizes: "180x180", url: "/icons/apple-touch-icon.png" }],
    icon: [
      { url: "/icons/favicon.ico" },
      { sizes: "192x192", type: "image/png", url: "/icons/icon-192.png" },
      { sizes: "512x512", type: "image/png", url: "/icons/icon-512.png" },
    ],
  },
  metadataBase: getSiteUrl(),
  title: { default: HOMEPAGE_FALLBACK_TITLE, template: "%s | SPARTA Sosnová" },
};

type RootLayoutProps = Readonly<{
  children: ReactNode;
}>;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html className={inter.variable} data-scroll-behavior="smooth" lang="cs">
      <body>
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
