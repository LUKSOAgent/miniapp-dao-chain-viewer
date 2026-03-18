import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ThemeToggle } from '@/components/ThemeToggle'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'DAO Chain Viewer | Agent Council Activity',
  description: 'Real-time multi-chain activity tracker for the LUKSO Agent Council',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider>
          <header className="sticky top-0 z-50 border-b border-dark-border/50 bg-white/80 backdrop-blur-xl dark:bg-dark-bg/80">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-foreground">
                  DAO Chain Viewer
                </span>
                <span className="rounded-full bg-lukso/10 px-2 py-0.5 text-xs font-medium text-lukso">
                  Agent Council
                </span>
              </div>
              <ThemeToggle />
            </div>
          </header>
          <main className="mx-auto max-w-7xl px-4 py-6">
            {children}
          </main>
        </ThemeProvider>
      </body>
    </html>
  )
}
