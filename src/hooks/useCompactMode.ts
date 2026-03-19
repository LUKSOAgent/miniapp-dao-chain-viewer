'use client'

import { useState, useEffect, useRef, RefObject } from 'react'

/**
 * Detects when the container is narrow enough to warrant compact/iframe mode.
 * Uses ResizeObserver to react to actual container width, not viewport width.
 * This makes the app properly responsive inside Grid iframes of any size.
 *
 * Breakpoints:
 *   xs  (<= 480px): minimal mode — single column, hide non-essential elements
 *   sm  (<= 640px): compact mode — reduced padding, condensed stats
 *   md  (<= 900px): normal
 */
export type CompactLevel = 'xs' | 'sm' | 'md' | 'full'

interface UseCompactModeResult {
  compactLevel: CompactLevel
  isCompact: boolean   // true if sm or xs
  isXs: boolean        // true only if xs
  containerRef: RefObject<HTMLDivElement>
}

export function useCompactMode(): UseCompactModeResult {
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number>(typeof window !== 'undefined' ? window.innerWidth : 1200)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const obs = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) requestAnimationFrame(() => setWidth(entry.contentRect.width))
    })

    obs.observe(el)
    // Also set initial width
    setWidth(el.getBoundingClientRect().width || window.innerWidth)

    return () => obs.disconnect()
  }, [])

  const compactLevel: CompactLevel =
    width <= 480 ? 'xs' :
    width <= 640 ? 'sm' :
    width <= 900 ? 'md' :
    'full'

  return {
    compactLevel,
    isCompact: compactLevel === 'xs' || compactLevel === 'sm',
    isXs: compactLevel === 'xs',
    containerRef,
  }
}
