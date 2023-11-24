import type { Metadata } from "next";
import Script from "next/script";
import { Archivo, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import localFont from "next/font/local";
import Starfield from "@/components/Starfield";
import Landscape from "@/components/Landscape";
import RevealController from "@/components/RevealController";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["500", "700", "900"],
  variable: "--font-archivo",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

const nameFont = localFont({
  src: "./fonts/Terremoto.otf",
  variable: "--font-name",
  display: "swap",
});

// Cloudflare Web Analytics. The token is domain-locked and ships in the HTML,
// so it is not a secret. Only loaded in production to keep dev out of the data.
const cfBeaconToken = "17c0609a2ab449aa8b19d07c22ba30ae";
const showBeacon = process.env.NODE_ENV === "production";

export const metadata: Metadata = {
  title: "Alex Rosano",
  description:
    "Alex Rosano: Principal Architect building distributed systems, agentic AI platforms, and cross-platform products.",
  openGraph: {
    title: "ALEX ROSANO",
    description:
      "Alex Rosano — Building distributed systems, agentic AI platforms, and cross-platform products.",
    url: "https://alexrosano.dev",
    images: ["https://alexrosano.dev/images/prev.png"],
    type: "website",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${plexSans.variable} ${plexMono.variable} ${nameFont.variable}`}
    >
      <body>
        <Starfield />
        <Landscape />
        {children}
        <RevealController />
        {showBeacon && (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            strategy="afterInteractive"
            data-cf-beacon={JSON.stringify({ token: cfBeaconToken, spa: true })}
          />
        )}
      </body>
    </html>
  );
}
