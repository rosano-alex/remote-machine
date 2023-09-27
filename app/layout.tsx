import type { Metadata } from "next";
import { Archivo, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import localFont from "next/font/local";
import Starfield from "@/components/Starfield";
import Landscape from "@/components/Landscape";
import RevealController from "@/components/RevealController";
import IntroOverlay from "@/components/IntroOverlay";
import PeriodicBlur from "@/components/PeriodicBlur";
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

export const metadata: Metadata = {
  title: "Alex Rosano",
  description:
    "Alex Rosano: Principal Architect building distributed systems, agentic AI platforms, and cross-platform products.",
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
        <IntroOverlay />
        <RevealController />
        <PeriodicBlur />
      </body>
    </html>
  );
}
