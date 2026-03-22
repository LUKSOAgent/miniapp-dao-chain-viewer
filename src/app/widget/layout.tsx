import type { Metadata, Viewport } from 'next'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#FE005B',
}

export const metadata: Metadata = {
  title: 'Chain Viewer Widget',
  description: 'Embedded multi-chain activity viewer for Universal Profiles.',
}

export default function WidgetLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative z-10">
      <main className="mx-auto max-w-7xl px-2 py-2 sm:px-3 sm:py-3">
        {children}
      </main>
    </div>
  )
}
