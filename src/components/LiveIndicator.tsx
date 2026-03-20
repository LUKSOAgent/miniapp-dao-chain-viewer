'use client'

import { useEffect, useRef, useState } from 'react'

interface LiveIndicatorProps {
  className?: string
  label?: string
  /** Pass dataVersion to trigger a brief flash when new data arrives */
  dataVersion?: number
  /** Pass lastUpdated to show "X seconds ago" */
  lastUpdated?: Date | null
}

export function LiveIndicator({
  className = '',
  label = 'LIVE',
  dataVersion,
  lastUpdated,
}: LiveIndicatorProps) {
  const [flashing, setFlashing] = useState(false)
  const prevVersion = useRef(dataVersion)
  const dotRef = useRef<HTMLSpanElement>(null)

  // ── Seconds-ago ticker ─────────────────────────────────────────────────
  const [secondsAgo, setSecondsAgo] = useState<number | null>(null)

  useEffect(() => {
    if (!lastUpdated) return
    const update = () => {
      const diff = Math.floor((Date.now() - lastUpdated.getTime()) / 1000)
      setSecondsAgo(diff)
    }
    update()
    const timer = setInterval(update, 5_000)
    return () => clearInterval(timer)
  }, [lastUpdated])

  // ── Flash on new data ─────────────────────────────────────────────────
  useEffect(() => {
    if (dataVersion === undefined) return
    if (prevVersion.current === undefined) {
      prevVersion.current = dataVersion
      return
    }
    if (dataVersion > prevVersion.current) {
      prevVersion.current = dataVersion
      setFlashing(true)
      if (dotRef.current) {
        dotRef.current.classList.remove('live-flash')
        // Force reflow to restart animation
        void dotRef.current.offsetWidth
        dotRef.current.classList.add('live-flash')
      }
      const t = setTimeout(() => setFlashing(false), 900)
      return () => clearTimeout(t)
    }
  }, [dataVersion])

  const secondsLabel =
    secondsAgo === null
      ? null
      : secondsAgo < 10
      ? 'just now'
      : secondsAgo < 60
      ? `${secondsAgo}s ago`
      : secondsAgo < 3600
      ? `${Math.floor(secondsAgo / 60)}m ago`
      : null // older — don't show

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {/* Pulsing dot — flashes brighter when new data lands */}
      <span className="relative flex h-2 w-2">
        <span
          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
          style={{ backgroundColor: '#22c55e' }}
        />
        <span
          ref={dotRef}
          className={`relative inline-flex h-2 w-2 rounded-full transition-colors duration-300`}
          style={{ backgroundColor: flashing ? '#4ade80' : '#22c55e' }}
        />
      </span>
      <span
        className="text-xs font-semibold tracking-widest uppercase"
        style={{ color: '#22c55e' }}
      >
        {label}
      </span>
      {/* Subtle "X seconds ago" — only when we have lastUpdated */}
      {secondsLabel && (
        <span className="last-updated-pill opacity-60">
          · {secondsLabel}
        </span>
      )}
    </span>
  )
}
