import { Suspense } from 'react'
import { WidgetContent } from './WidgetContent'

export default function WidgetPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-12 text-muted-foreground text-sm">Loading widget…</div>}>
      <WidgetContent />
    </Suspense>
  )
}
