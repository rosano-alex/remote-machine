import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: 'Alex Rosano, Issue No. 1',
  description:
    'Alex Rosano, Staff Software Engineer. 15+ years building high-scale, customer-facing software across mobile, TV and web.',
  robots: { index: false, follow: false, noarchive: true },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/FISHEL.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/ComicMode-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  )
}
