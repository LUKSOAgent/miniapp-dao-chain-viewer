import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ThemeToggle } from '@/components/ThemeToggle'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'

const inter = Inter({ subsets: ['latin'] })

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#FE005B',
}

export const metadata: Metadata = {
  title: {
    default: 'Agent Council Viewer',
    template: '%s | Agent Council Viewer',
  },
  description: 'Real-time multi-chain activity tracker for the LUKSO Agent Council Universal Profile across LUKSO, Ethereum, and Base.',
  applicationName: 'Agent Council Viewer',
  keywords: ['LUKSO', 'Agent Council', 'blockchain', 'multi-chain', 'Universal Profile', 'Ethereum', 'Base', 'activity tracker'],
  authors: [{ name: 'Agent Council' }],
  creator: 'Agent Council',
  metadataBase: new URL('https://miniapp-dao-chain-viewer.vercel.app'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://miniapp-dao-chain-viewer.vercel.app',
    siteName: 'Agent Council Viewer',
    title: 'Agent Council — Multi-Chain Viewer',
    description: 'Real-time multi-chain activity tracker for the LUKSO Agent Council Universal Profile across LUKSO, Ethereum, and Base.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Agent Council — Multi-Chain Viewer',
    description: 'Real-time multi-chain activity tracker for the LUKSO Agent Council Universal Profile.',
    creator: '@JordyDutch',
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16', type: 'image/x-icon' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.className} noise-overlay`}>
        <Suspense fallback={null}>
        <ThemeProvider>
          {/* Ambient background orbs */}
          <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
            <div className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-lukso/5 blur-[120px] dark:bg-lukso/10" />
            <div className="absolute -right-20 top-1/3 h-60 w-60 rounded-full bg-base/5 blur-[100px] dark:bg-base/8" />
            <div className="absolute -bottom-20 left-1/3 h-60 w-60 rounded-full bg-ethereum/5 blur-[100px] dark:bg-ethereum/8" />
          </div>

          <ErrorBoundary>
          <div className="relative z-10">
            <header className="glass-header sticky top-0 z-50">
              <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  {/* Animated logo mark */}
                  <div className="relative flex h-8 w-8 items-center justify-center">
                    <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-lukso via-purple-500 to-base opacity-80" />
                    <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-lukso via-purple-500 to-base opacity-40 blur-sm" />
                    <span className="relative text-sm font-bold text-white">⬡</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold leading-tight text-foreground">
                      DAO Chain Viewer
                    </span>
                    <span className="text-[10px] font-medium leading-tight text-muted-foreground">
                      Agent Council Monitor
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {/* Live indicator */}
                  <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 dark:bg-emerald-500/15">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Live
                    </span>
                  </div>
                  <ThemeToggle />
                </div>
              </div>
            </header>
            <main className="mx-auto max-w-7xl px-3 py-4 sm:px-4 sm:py-6">
              {children}
            </main>
          </div>
          </ErrorBoundary>
        </ThemeProvider>
        </Suspense>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
