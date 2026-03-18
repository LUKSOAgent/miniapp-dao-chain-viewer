'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Activity } from 'lucide-react'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey, ChainStats } from '../types'
import { formatDistanceToNow } from 'date-fns'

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
  const chain = CHAINS[chainKey]

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border p-5',
        'bg-white dark:bg-dark-card',
        'border-gray-200 dark:border-dark-border'
      )}
    >
      {/* Shimmer overlay */}
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-gray-200/20 to-transparent dark:via-white/5" />

      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-gray-200 dark:bg-dark-border" />
        <div className="h-5 w-20 rounded bg-gray-200 dark:bg-dark-border" />
      </div>
      <div className="mt-4 space-y-3">
        <div className="h-8 w-24 rounded bg-gray-200 dark:bg-dark-border" />
        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-dark-border" />
        <div className="h-3 w-28 rounded bg-gray-200 dark:bg-dark-border" />
      </div>
    </div>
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
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={cn(
        'group relative overflow-hidden rounded-xl border p-5 transition-all duration-500',
        'bg-white dark:bg-dark-card',
        pulse && 'scale-[1.01]'
      )}
      style={{
        borderColor: `${chain.color}33`,
        boxShadow: pulse
          ? `0 0 30px ${chain.color}25, 0 0 60px ${chain.color}10`
          : `0 0 20px ${chain.color}08`,
      }}
    >
      {/* Glow effect on hover */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          boxShadow: `inset 0 0 40px ${chain.color}08`,
        }}
      />

      {/* Pulse ring */}
      {pulse && (
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-xl"
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          style={{
            boxShadow: `0 0 0 2px ${chain.color}40`,
          }}
        />
      )}

      {/* Header */}
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${chain.color}15` }}
        >
          {/* Chain logo with fallback */}
          <img
            src={chain.logo}
            alt={chain.name}
            className="h-6 w-6"
            onError={(e) => {
              // Fallback to colored circle
              const target = e.target as HTMLImageElement
              target.style.display = 'none'
              target.parentElement!.innerHTML = `<div class="h-6 w-6 rounded-full" style="background:${chain.color}"></div>`
            }}
          />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground">{chain.name}</h3>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: chain.color }}
            />
            <span className="text-xs text-muted-foreground">Active</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-4">
        <div className="text-3xl font-bold tracking-tight text-foreground">
          <AnimatedCounter value={totalTransactions} />
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">Total transactions</p>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-dark-border">
        <div className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5" style={{ color: chain.color }} />
          <span className="text-xs font-medium" style={{ color: chain.color }}>
            {last24hTransactions} last 24h
          </span>
        </div>
        <span className="text-xs text-muted-foreground" title={lastActivityTimestamp ?? undefined}>
          {relativeTime}
        </span>
      </div>

      {/* Error state overlay */}
      {stats.error && (
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50 backdrop-blur-sm">
          <div className="px-4 text-center">
            <p className="text-sm font-medium text-red-400">Failed to load</p>
            <p className="mt-1 text-xs text-gray-400">{stats.error}</p>
          </div>
        </div>
      )}
    </motion.div>
  )
}
