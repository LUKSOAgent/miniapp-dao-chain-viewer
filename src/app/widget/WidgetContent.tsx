'use client'

import { useSearchParams } from 'next/navigation'
import { WidgetViewer } from '@/components/WidgetViewer'

export function WidgetContent() {
  const searchParams = useSearchParams()
  const address = searchParams.get('address') || undefined

  return <WidgetViewer initialAddress={address} />
}
