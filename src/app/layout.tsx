import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MotionProviders } from "@/components/motion/Providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Alex Rosano — Staff Software Engineer",
  description:
    "Staff Software Engineer & AI Platform / Distributed Systems Architect. 18+ years architecting large-scale production systems serving millions of users. Available for select consulting engagements.",
  icons: {
    icon: "/images/avatar.png",
    apple: "/images/avatar.png",
  },
  openGraph: {
    title: "Alex Rosano — Staff Software Engineer",
    description:
      "AI Platform & Distributed Systems Architect. 18+ years architecting large-scale production systems serving millions of users.",
    url: siteUrl,
    siteName: "Alex Rosano",
    images: [{ url: "/images/avatar.png", width: 765, height: 860 }],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Alex Rosano — Staff Software Engineer",
    description:
      "AI Platform & Distributed Systems Architect. 18+ years architecting large-scale production systems.",
    images: ["/images/avatar.png"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProviders>{children}</MotionProviders>
      </body>
    </html>
  );
}
