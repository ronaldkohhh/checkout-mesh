import "./globals.css";
import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { SHOP_NAME, SHOP_TAGLINE } from "@/lib/demo";

const display = Instrument_Serif({
  weight: ["400"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${SHOP_NAME} — Pay for shoes with USDC via Mesh`,
  description: `${SHOP_TAGLINE}. Buy sneakers with USDC on Ethereum using Mesh Link, SmartFunding, and webhook-confirmed checkout.`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${GeistSans.variable} ${GeistMono.variable}`}
      style={
        {
          ["--font-body" as string]: "var(--font-geist-sans)",
          ["--font-mono" as string]: "var(--font-geist-mono)",
        } as React.CSSProperties
      }
    >
      <body className="font-sans antialiased grain min-h-screen">
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
