'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Activity, TrendingUp, Zap } from 'lucide-react'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey, ChainStats } from '../types'
import { formatDistanceToNow } from 'date-fns'

// ── Chain Icons (inline SVG for reliability) ──────────────────────────────

function ChainIcon({ chainKey, className }: { chainKey: ChainKey; className?: string }) {
  const chain = CHAINS[chainKey]

  if (chainKey === 'lukso') {
    return (
      <svg viewBox="0 0 32 32" className={className} fill="none">
        <circle cx="16" cy="16" r="14" fill={chain.color} fillOpacity={0.15} />
        <path
          d="M16 6L22 12L16 18L10 12L16 6Z"
          fill={chain.color}
          fillOpacity={0.6}
        />
        <path
          d="M16 14L22 20L16 26L10 20L16 14Z"
          fill={chain.color}
        />
      </svg>
    )
  }

  if (chainKey === 'ethereum') {
    return (
      <svg viewBox="0 0 32 32" className={className} fill="none">
        <circle cx="16" cy="16" r="14" fill={chain.color} fillOpacity={0.15} />
        <path d="M16 4L16 13L23 16L16 4Z" fill={chain.color} fillOpacity={0.6} />
        <path d="M16 4L9 16L16 13L16 4Z" fill={chain.color} />
        <path d="M16 21.97L23 17.5L16 28L9 17.5L16 21.97Z" fill={chain.color} />
        <path d="M16 20.57L23 16.1L16 13L9 16.1L16 20.57Z" fill={chain.color} fillOpacity={0.6} />
      </svg>
    )
  }

  // Base
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <circle cx="16" cy="16" r="14" fill={chain.color} fillOpacity={0.15} />
      <circle cx="16" cy="16" r="8" fill={chain.color} />
      <circle cx="16" cy="16" r="4" fill="white" fillOpacity={0.9} />
    </svg>
  )
}

// ── Animated counter ──────────────────────────────────────────────────────────

function AnimatedCounter({ value, duration = 1200 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0)
  const prevValue = useRef(0)

  useEffect(() => {
    const start = prevValue.current
    const diff = value - start
    if (diff === 0) return

    const startTime = performance.now()

    function animate(now: number) {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(start + diff * eased))
      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        prevValue.current = value
      }
    }

    requestAnimationFrame(animate)
  }, [value, duration])

  return <>{display.toLocaleString()}</>
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function StatsCardSkeleton({ chainKey }: { chainKey: ChainKey }) {
  return (
    <div className="glass-card relative overflow-hidden rounded-2xl p-5 h-full">
      {/* Shimmer overlay */}
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-gray-200/20 to-transparent dark:via-white/5" />

      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl bg-gray-200 dark:bg-dark-border" />
        <div className="space-y-1.5">
          <div className="h-4 w-20 rounded bg-gray-200 dark:bg-dark-border" />
          <div className="h-3 w-14 rounded bg-gray-200 dark:bg-dark-border" />
        </div>
      </div>
      <div className="mt-5 space-y-3">
        <div className="h-9 w-28 rounded bg-gray-200 dark:bg-dark-border" />
        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-dark-border" />
        <div className="h-3 w-28 rounded bg-gray-200 dark:bg-dark-border" />
      </div>
    </div>
  )
}

// ── Sparkline mini chart ─────────────────────────────────────────────────────

function MiniSparkline({ color }: { color: string }) {
  // Decorative sparkline using a static SVG path
  return (
    <svg viewBox="0 0 80 24" className="h-6 w-20 opacity-30">
      <path
        d="M0 18 Q10 14, 16 16 T32 12 T48 14 T64 8 T80 10"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M0 18 Q10 14, 16 16 T32 12 T48 14 T64 8 T80 10 V24 H0 Z"
        fill={color}
        fillOpacity="0.1"
      />
    </svg>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

interface StatsCardProps {
  stats: ChainStats
  dataVersion: number
}

export function StatsCard({ stats, dataVersion }: StatsCardProps) {
  const { chainKey, totalTransactions, last24hTransactions, lastActivityTimestamp, isLoading } = stats
  const chain = CHAINS[chainKey]
  const [pulse, setPulse] = useState(false)
  const prevVersion = useRef(dataVersion)

  // Pulse animation when data version changes
  useEffect(() => {
    if (dataVersion > prevVersion.current) {
      setPulse(true)
      prevVersion.current = dataVersion
      const t = setTimeout(() => setPulse(false), 1500)
      return () => clearTimeout(t)
    }
  }, [dataVersion])

  if (isLoading) {
    return <StatsCardSkeleton chainKey={chainKey} />
  }

  const relativeTime = lastActivityTimestamp
    ? formatDistanceToNow(new Date(lastActivityTimestamp), { addSuffix: true })
    : 'No activity'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      whileHover={{
        y: -4,
        transition: { duration: 0.3, ease: 'easeOut' },
      }}
      className={cn(
        'glass-card group relative overflow-hidden rounded-2xl p-5 transition-shadow duration-500 h-full flex flex-col',
        pulse && 'scale-[1.01]'
      )}
      style={{
        boxShadow: pulse
          ? `0 0 40px ${chain.color}30, 0 4px 20px rgba(0,0,0,0.1)`
          : `0 0 0 1px ${chain.color}15, 0 4px 12px rgba(0,0,0,0.05)`,
      }}
    >
      {/* Accent gradient line at top */}
      <div
        className="absolute left-0 right-0 top-0 h-[2px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${chain.color}, transparent)`,
          opacity: 0.6,
        }}
      />

      {/* Background chain color glow on hover */}
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-0 blur-[60px] transition-opacity duration-700 group-hover:opacity-100"
        style={{ backgroundColor: chain.color }}
      />

      {/* Pulse ring */}
      {pulse && (
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-2xl"
          initial={{ opacity: 0.8 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          style={{
            boxShadow: `inset 0 0 0 2px ${chain.color}60`,
          }}
        />
      )}

      {/* Header with chain logo */}
      <div className="relative flex items-center gap-3">
        <motion.div
          whileHover={{ rotate: 5, scale: 1.1 }}
          transition={{ type: 'spring', stiffness: 300 }}
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{
            backgroundColor: `${chain.color}12`,
            boxShadow: `0 0 20px ${chain.color}10`,
          }}
        >
          <ChainIcon chainKey={chainKey} className="h-7 w-7" />
        </motion.div>
        <div>
          <h3 className="text-sm font-bold text-foreground">{chain.name}</h3>
          <div className="flex items-center gap-1.5">
            <span
              className="relative inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: chain.color }}
            >
              <span
                className="absolute inset-0 animate-ping rounded-full"
                style={{ backgroundColor: chain.color, opacity: 0.4 }}
              />
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">Active</span>
          </div>
        </div>
        {/* Mini sparkline decoration */}
        <div className="ml-auto">
          <MiniSparkline color={chain.color} />
        </div>
      </div>

      {/* Stats value */}
      <div className="relative mt-5">
        <motion.div
          className="text-4xl font-extrabold tracking-tight text-foreground"
          key={`${chainKey}-${dataVersion}`}
          initial={pulse ? { scale: 1.05 } : false}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
        >
          <AnimatedCounter value={totalTransactions} />
        </motion.div>
        <p className="mt-1 text-xs font-medium text-muted-foreground">Total transactions</p>
      </div>

      {/* Footer stats */}
      <div className="relative mt-auto flex items-center justify-between border-t border-gray-100/80 pt-3.5 dark:border-white/5">
        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-full px-2 py-0.5"
            style={{ backgroundColor: `${chain.color}10` }}
          >
            <Zap className="h-3 w-3" style={{ color: chain.color }} />
            <span className="text-xs font-bold" style={{ color: chain.color }}>
              {last24hTransactions}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">last 24h</span>
        </div>
        <span
          className="text-[11px] text-muted-foreground"
          title={lastActivityTimestamp ?? undefined}
        >
          {relativeTime}
        </span>
      </div>

      {/* Error state overlay */}
      {stats.error && (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/50 backdrop-blur-sm">
          <div className="px-4 text-center">
            <p className="text-sm font-medium text-red-400">Failed to load</p>
            <p className="mt-1 text-xs text-gray-400">{stats.error}</p>
          </div>
        </div>
      )}
    </motion.div>
  )
}
