import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";

import {
  HOMEPAGE_FALLBACK_DESCRIPTION,
  HOMEPAGE_FALLBACK_TITLE,
} from "@/features/homepage/homepage-seo";
import { getSiteUrl } from "@/lib/env";

import "./globals.css";

const inter = Inter({
  display: "swap",
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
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
    <html className={inter.variable} lang="cs">
      <body>{children}</body>
    </html>
  );
}
