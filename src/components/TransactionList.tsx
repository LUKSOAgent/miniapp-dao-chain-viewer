'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ExternalLink, ArrowRight, Loader2, Inbox } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey, Transaction } from '../types'
import { EventBadge } from './EventBadge'
import { AddressChip } from './AddressChip'

// ── Helpers ──────────────────────────────────────────────────────────────────

function truncateHash(hash: string): string {
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`
}

function formatValue(value: string): string {
  if (!value || value === '0') return '0'
  // Convert from wei to ETH/LYX (18 decimals)
  const num = BigInt(value)
  const whole = num / 10n ** 18n
  const frac = num % 10n ** 18n
  const fracStr = frac.toString().padStart(18, '0').slice(0, 4)
  if (whole === 0n && frac === 0n) return '0'
  if (whole === 0n) return `0.${fracStr}`
  return `${whole.toLocaleString()}.${fracStr}`
}

// ── Page size ────────────────────────────────────────────────────────────────
const PAGE_SIZE = 20

// ── Transaction Row ─────────────────────────────────────────────────────────

interface TxRowProps {
  tx: Transaction
  chainKey: ChainKey
  index: number
}

function TransactionRow({ tx, chainKey, index }: TxRowProps) {
  const [expanded, setExpanded] = useState(false)
  const chain = CHAINS[chainKey]
  const txUrl = `${chain.explorerUrl}/tx/${tx.hash}`

  const relativeTime = formatDistanceToNow(new Date(tx.timestamp), { addSuffix: true })
  const fullDate = format(new Date(tx.timestamp), 'yyyy-MM-dd HH:mm:ss')
  const displayValue = formatValue(tx.value)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.3) }}
    >
      {/* Main row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          'group flex w-full items-center gap-2 rounded-lg border px-3 py-3 text-left transition-all sm:gap-3 sm:px-4',
          'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50',
          'dark:border-dark-border/50 dark:bg-dark-card/50 dark:hover:border-dark-border dark:hover:bg-dark-card',
          expanded && 'border-gray-200 bg-gray-50 dark:border-dark-border dark:bg-dark-card'
        )}
      >
        {/* Event icon */}
        <EventBadge eventType={tx.eventType} iconOnly />

        {/* Tx hash */}
        <div className="min-w-0 flex-shrink-0">
          <a
            href={txUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="font-mono text-xs text-foreground/70 transition-colors hover:text-foreground"
          >
            {truncateHash(tx.hash)}
            <ExternalLink className="ml-1 inline h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" />
          </a>
        </div>

        {/* From → To (hidden on mobile) */}
        <div className="hidden min-w-0 flex-1 items-center gap-1 lg:flex">
          <AddressChip
            address={tx.from}
            explorerUrl={chain.explorerUrl}
            showCopy={false}
            showLink={false}
          />
          <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />
          {tx.to ? (
            <AddressChip
              address={tx.to}
              explorerUrl={chain.explorerUrl}
              showCopy={false}
              showLink={false}
            />
          ) : (
            <span className="text-xs italic text-muted-foreground">Contract Create</span>
          )}
        </div>

        {/* Method / Event badge */}
        <div className="hidden flex-shrink-0 sm:block">
          <EventBadge eventType={tx.eventType} />
        </div>

        {/* Value */}
        {displayValue !== '0' && (
          <span className="hidden flex-shrink-0 font-mono text-xs text-foreground/70 md:block">
            {displayValue}
          </span>
        )}

        {/* Timestamp */}
        <span
          className="flex-shrink-0 text-right text-xs text-muted-foreground"
          title={fullDate}
        >
          {relativeTime}
        </span>

        {/* Expand chevron */}
        <ChevronDown
          className={cn(
            'h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform',
            expanded && 'rotate-180'
          )}
        />
      </button>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mx-2 mb-2 rounded-b-lg border border-t-0 border-gray-100 bg-gray-50/50 p-4 dark:border-dark-border/50 dark:bg-dark-bg/50">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                {/* Full hash */}
                <div>
                  <span className="font-medium text-muted-foreground">Transaction Hash</span>
                  <p className="mt-0.5 break-all font-mono text-foreground">{tx.hash}</p>
                </div>

                {/* Block */}
                <div>
                  <span className="font-medium text-muted-foreground">Block</span>
                  <p className="mt-0.5 font-mono text-foreground">
                    {tx.blockNumber?.toLocaleString() ?? '—'}
                  </p>
                </div>

                {/* From */}
                <div>
                  <span className="font-medium text-muted-foreground">From</span>
                  <div className="mt-0.5">
                    <AddressChip address={tx.from} explorerUrl={chain.explorerUrl} />
                  </div>
                </div>

                {/* To */}
                <div>
                  <span className="font-medium text-muted-foreground">To</span>
                  <div className="mt-0.5">
                    {tx.to ? (
                      <AddressChip address={tx.to} explorerUrl={chain.explorerUrl} />
                    ) : (
                      <span className="italic text-muted-foreground">Contract Creation</span>
                    )}
                  </div>
                </div>

                {/* Value */}
                <div>
                  <span className="font-medium text-muted-foreground">Value</span>
                  <p className="mt-0.5 font-mono text-foreground">{displayValue}</p>
                </div>

                {/* Status */}
                <div>
                  <span className="font-medium text-muted-foreground">Status</span>
                  <p className="mt-0.5">
                    {tx.status === 'ok' ? (
                      <span className="text-emerald-500">✓ Success</span>
                    ) : tx.status === 'error' ? (
                      <span className="text-red-500">✗ Failed</span>
                    ) : (
                      <span className="text-muted-foreground">{tx.status ?? '—'}</span>
                    )}
                  </p>
                </div>

                {/* Timestamp */}
                <div>
                  <span className="font-medium text-muted-foreground">Timestamp</span>
                  <p className="mt-0.5 text-foreground">{fullDate}</p>
                </div>

                {/* Method */}
                {tx.method && (
                  <div>
                    <span className="font-medium text-muted-foreground">Method</span>
                    <p className="mt-0.5 font-mono text-foreground">{tx.method}</p>
                  </div>
                )}

                {/* Token transfer info */}
                {tx.tokenTransfer && (
                  <div className="sm:col-span-2">
                    <span className="font-medium text-muted-foreground">Token Transfer</span>
                    <p className="mt-0.5 text-foreground">
                      {tx.tokenTransfer.tokenName ?? 'Unknown Token'}{' '}
                      ({tx.tokenTransfer.tokenSymbol ?? '???'}) —{' '}
                      {tx.tokenTransfer.tokenType}
                    </p>
                  </div>
                )}

                {/* Decoded parameters */}
                {tx.decodedData && (
                  <div className="sm:col-span-2">
                    <span className="font-medium text-muted-foreground">Decoded Call</span>
                    <p className="mt-0.5 font-mono text-foreground">
                      {tx.decodedData.methodCall}
                    </p>
                    {tx.decodedData.parameters.length > 0 && (
                      <div className="mt-2 space-y-1 rounded border border-gray-200 bg-white p-2 dark:border-dark-border dark:bg-dark-card">
                        {tx.decodedData.parameters.map((p, i) => (
                          <div key={i} className="flex gap-2">
                            <span className="font-medium text-muted-foreground">
                              {p.name}
                            </span>
                            <span className="text-foreground/60">({p.type})</span>
                            <span className="break-all font-mono text-foreground">
                              {p.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Explorer link */}
              <div className="mt-3 border-t border-gray-200 pt-3 dark:border-dark-border">
                <a
                  href={txUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:opacity-80"
                  style={{ color: chain.color }}
                >
                  View on {chain.name} Explorer
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── Transaction List ────────────────────────────────────────────────────────

interface TransactionListProps {
  transactions: Transaction[]
  chainKey: ChainKey
  isLoading?: boolean
}

export function TransactionList({ transactions, chainKey, isLoading }: TransactionListProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const chain = CHAINS[chainKey]

  const visibleTxs = useMemo(
    () => transactions.slice(0, visibleCount),
    [transactions, visibleCount]
  )

  const hasMore = visibleCount < transactions.length

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">
          Loading {chain.name} transactions…
        </p>
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Inbox className="h-12 w-12 text-muted-foreground/40" />
        <p className="mt-3 text-sm font-medium text-muted-foreground">
          No transactions found
        </p>
        <p className="mt-1 text-xs text-muted-foreground/60">
          The Agent Council hasn&apos;t transacted on {chain.name} yet
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-muted-foreground">
          Showing {visibleTxs.length} of {transactions.length} transactions
        </p>
      </div>

      {/* Transaction rows */}
      <div className="space-y-1.5">
        <AnimatePresence mode="popLayout">
          {visibleTxs.map((tx, i) => (
            <TransactionRow key={tx.hash} tx={tx} chainKey={chainKey} index={i} />
          ))}
        </AnimatePresence>
      </div>

      {/* Load more */}
      {hasMore && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-center pt-4"
        >
          <button
            onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
            className={cn(
              'rounded-lg border px-6 py-2.5 text-sm font-medium transition-all',
              'border-gray-200 bg-white text-foreground hover:bg-gray-50',
              'dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border'
            )}
            style={{
              boxShadow: `0 0 15px ${chain.color}10`,
            }}
          >
            Load More ({transactions.length - visibleCount} remaining)
          </button>
        </motion.div>
      )}
    </div>
  )
}
