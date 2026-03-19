'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { WidgetViewer } from '@/components/WidgetViewer'

function WidgetContent() {
  const searchParams = useSearchParams()
  const address = searchParams.get('address') || undefined

  return <WidgetViewer initialAddress={address} />
}

export default function WidgetPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-12 text-muted-foreground text-sm">Loading widget…</div>}>
      <WidgetContent />
    </Suspense>
  )
}
