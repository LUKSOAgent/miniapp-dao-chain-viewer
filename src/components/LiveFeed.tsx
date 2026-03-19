'use client'

import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Radio, ExternalLink, ArrowUpRight } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey, Transaction, EventType } from '../types'

// ── Event type config ───────────────────────────────────────────────────────

const EVENT_COLORS: Record<EventType, { bg: string; text: string; border: string; label: string }> = {
  'erc725x-executed': {
    bg: 'bg-orange-500/10',
    text: 'text-orange-500 dark:text-orange-400',
    border: 'border-orange-500/20',
    label: 'Execute',
  },
  'erc725y-data-changed': {
    bg: 'bg-blue-500/10',
    text: 'text-blue-500 dark:text-blue-400',
    border: 'border-blue-500/20',
    label: 'DataChanged',
  },
  'lsp7-transfer': {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-500 dark:text-emerald-400',
    border: 'border-emerald-500/20',
    label: 'LSP7',
  },
  'lsp8-transfer': {
    bg: 'bg-purple-500/10',
    text: 'text-purple-500 dark:text-purple-400',
    border: 'border-purple-500/20',
    label: 'LSP8',
  },
  'contract-creation': {
    bg: 'bg-pink-500/10',
    text: 'text-pink-500 dark:text-pink-400',
    border: 'border-pink-500/20',
    label: 'Deploy',
  },
  unknown: {
    bg: 'bg-gray-500/10',
    text: 'text-gray-500 dark:text-gray-400',
    border: 'border-gray-500/20',
    label: 'TX',
  },
}

// ── Chain indicator dot ─────────────────────────────────────────────────────

function ChainDot({ chainKey }: { chainKey: ChainKey }) {
  const chain = CHAINS[chainKey]
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="relative flex h-8 w-8 items-center justify-center rounded-lg"
        style={{ backgroundColor: `${chain.color}15` }}
      >
        <div
          className="h-3 w-3 rounded-full"
          style={{
            backgroundColor: chain.color,
            boxShadow: `0 0 8px ${chain.color}60`,
          }}
        />
      </div>
      <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
        {chain.name.slice(0, 3)}
      </span>
    </div>
  )
}

// ── Feed item ───────────────────────────────────────────────────────────────

interface FeedItemProps {
  tx: Transaction
  chainKey: ChainKey
  index: number
}

function FeedItem({ tx, chainKey, index }: FeedItemProps) {
  const chain = CHAINS[chainKey]
  const eventConfig = EVENT_COLORS[tx.eventType]
  const txUrl = `${chain.explorerUrl}/tx/${tx.hash}`
  const relativeTime = tx.timestamp
    ? formatDistanceToNow(new Date(tx.timestamp), { addSuffix: true })
    : 'pending'

  const methodDisplay = tx.method
    ? tx.method.length > 20
      ? tx.method.slice(0, 20) + '…'
      : tx.method
    : eventConfig.label

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      transition={{
        duration: 0.4,
        delay: index * 0.05,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
    >
      <a
        href={txUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all duration-300',
          'border-gray-100 bg-white/60 hover:bg-white hover:shadow-md',
          'dark:border-white/5 dark:bg-white/[0.02] dark:hover:bg-white/[0.05] dark:hover:shadow-lg dark:hover:shadow-black/20'
        )}
        style={{
          borderLeftWidth: '3px',
          borderLeftColor: chain.color,
        }}
      >
        {/* Chain indicator */}
        <ChainDot chainKey={chainKey} />

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {/* Method badge */}
            <span
              className={cn(
                'inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                eventConfig.bg,
                eventConfig.text,
                eventConfig.border
              )}
            >
              {eventConfig.label}
            </span>
            {tx.method && tx.method !== eventConfig.label && (
              <span className="truncate text-xs text-muted-foreground">
                {methodDisplay}
              </span>
            )}
          </div>
          {/* Hash */}
          <div className="mt-1 flex items-center gap-1.5">
            <span className="font-mono text-[11px] text-muted-foreground">
              {tx.hash.slice(0, 10)}…{tx.hash.slice(-6)}
            </span>
            <ArrowUpRight className="h-3 w-3 text-muted-foreground/40 transition-all group-hover:text-foreground/60 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>

        {/* Timestamp */}
        <div className="flex flex-shrink-0 flex-col items-end gap-0.5">
          <span className="text-[10px] text-muted-foreground">{relativeTime}</span>
          {tx.status === 'ok' && (
            <span className="text-[9px] font-medium text-emerald-500">✓ Success</span>
          )}
          {tx.status === 'error' && (
            <span className="text-[9px] font-medium text-red-500">✗ Failed</span>
          )}
        </div>
      </a>
    </motion.div>
  )
}

// ── Main LiveFeed component ─────────────────────────────────────────────────

interface LiveFeedProps {
  transactions: Record<ChainKey, Transaction[]>
  isLoading?: boolean
}

export function LiveFeed({ transactions, isLoading }: LiveFeedProps) {
  // Merge all chains, sort by timestamp, take latest 5
  const latestTxs = useMemo(() => {
    const allTxs: Array<{ tx: Transaction; chainKey: ChainKey }> = []

    for (const chainKey of Object.keys(transactions) as ChainKey[]) {
      for (const tx of transactions[chainKey]) {
        allTxs.push({ tx, chainKey })
      }
    }

    allTxs.sort(
      (a, b) => new Date(b.tx.timestamp ?? 0).getTime() - new Date(a.tx.timestamp ?? 0).getTime()
    )

    return allTxs.slice(0, 5)
  }, [transactions])

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card overflow-hidden rounded-2xl p-5"
      >
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Live Feed</h3>
        </div>
        <div className="mt-4 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="relative overflow-hidden rounded-xl bg-gray-100 p-4 dark:bg-dark-border/50">
              <div className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              <div className="h-4 w-3/4 rounded bg-gray-200 dark:bg-dark-border" />
              <div className="mt-2 h-3 w-1/2 rounded bg-gray-200 dark:bg-dark-border" />
            </div>
          ))}
        </div>
      </motion.div>
    )
  }

  if (latestTxs.length === 0) {
    return null
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.15 }}
      className="glass-card overflow-hidden rounded-2xl p-5"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Radio className="h-4 w-4 text-lukso" />
            {/* Animated ping */}
            <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lukso opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-lukso" />
            </span>
          </div>
          <h3 className="text-sm font-semibold text-foreground">Live Feed</h3>
          <span className="rounded-full bg-lukso/10 px-2 py-0.5 text-[10px] font-bold text-lukso">
            Latest {latestTxs.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          Streaming
        </div>
      </div>

      {/* Feed items */}
      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {latestTxs.map(({ tx, chainKey }, index) => (
            <FeedItem
              key={tx.hash}
              tx={tx}
              chainKey={chainKey}
              index={index}
            />
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
