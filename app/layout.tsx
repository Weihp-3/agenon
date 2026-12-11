import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import type { ReactNode } from "react";

import "./globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: {
    default: "Warung Mama Zaviyar",
    template: "%s | Warung Mama Zaviyar",
  },
  description:
    "Warung Mama Zaviyar, warung klontong di Tangerang. Pilih barang dari katalog, bayar dengan tunai, QRIS, atau transfer, lalu ambil di warung dengan kode ambil.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`h-full ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <Script src="/js/theme-init.js" strategy="beforeInteractive" />
      </head>
      <body className="min-h-full bg-surface text-ink antialiased">{children}</body>
    </html>
  );
}