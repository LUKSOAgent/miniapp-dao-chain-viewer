'use client'

import { useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X } from 'lucide-react'
import { cn } from '../lib/utils'
import type { Transaction } from '../types'

// ── Search logic ─────────────────────────────────────────────────────────────

/**
 * Apply text search across relevant transaction fields.
 * Matching is case-insensitive. An empty query returns all transactions.
 */
export function applyTextSearch(transactions: Transaction[], query: string): Transaction[] {
  const q = query.trim().toLowerCase()
  if (!q) return transactions

  return transactions.filter((tx) => {
    // Transaction hash prefix
    if (tx.hash.toLowerCase().startsWith(q)) return true
    if (tx.hash.toLowerCase().includes(q)) return true

    // Method name
    if (tx.method && tx.method.toLowerCase().includes(q)) return true

    // From / To addresses
    if ((tx.from ?? '').toLowerCase().includes(q)) return true
    if (tx.to && tx.to.toLowerCase().includes(q)) return true

    // Event type label
    if ((tx.eventType ?? '').toLowerCase().includes(q)) return true

    // Token symbol / name
    if (tx.tokenTransfer?.tokenSymbol?.toLowerCase().includes(q)) return true
    if (tx.tokenTransfer?.tokenName?.toLowerCase().includes(q)) return true

    // Decoded method call
    if (tx.decodedData?.methodCall?.toLowerCase().includes(q)) return true

    return false
  })
}

// ── Component ─────────────────────────────────────────────────────────────────

interface TransactionSearchProps {
  query: string
  onChange: (query: string) => void
  /** Total transactions before search filter */
  totalCount: number
  /** Transactions after search filter (only used when query is active) */
  matchCount: number
  compact?: boolean
  className?: string
}

export function TransactionSearch({
  query,
  onChange,
  totalCount,
  matchCount,
  compact = false,
  className,
}: TransactionSearchProps) {
  const hasQuery = query.trim().length > 0

  const handleClear = useCallback(() => {
    onChange('')
  }, [onChange])

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn('w-full', className)}
    >
      <div
        className={cn(
          'flex items-center overflow-hidden rounded-xl border transition-all duration-200',
          'bg-white dark:bg-dark-card',
          hasQuery
            ? 'border-lukso/50 dark:border-lukso/50 ring-2 ring-lukso/10'
            : 'border-gray-200 dark:border-dark-border',
          compact ? 'h-9' : 'h-10',
        )}
      >
        {/* Search icon */}
        <div className={cn(
          'pointer-events-none flex shrink-0 items-center justify-center text-muted-foreground',
          compact ? 'h-9 w-9' : 'h-10 w-10',
        )}>
          <Search className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        </div>

        {/* Input */}
        <input
          type="text"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          placeholder={compact ? 'Search txs…' : 'Search by hash, method, address, token…'}
          spellCheck={false}
          autoComplete="off"
          className={cn(
            'min-w-0 flex-1 bg-transparent pr-2 outline-none placeholder:text-muted-foreground/40',
            compact ? 'text-xs' : 'text-sm',
          )}
        />

        {/* Match count badge */}
        <AnimatePresence>
          {hasQuery && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className={cn(
                'mr-1 shrink-0 rounded-md bg-lukso/10 px-2 py-0.5 font-medium tabular-nums text-lukso',
                compact ? 'text-[10px]' : 'text-xs',
              )}
            >
              {matchCount}/{totalCount}
            </motion.span>
          )}
        </AnimatePresence>

        {/* Clear button */}
        <AnimatePresence>
          {hasQuery && (
            <motion.button
              type="button"
              onClick={handleClear}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              className={cn(
                'mr-1.5 flex shrink-0 items-center justify-center rounded-md text-muted-foreground',
                'hover:bg-gray-100 dark:hover:bg-dark-border hover:text-foreground transition-colors',
                compact ? 'h-6 w-6' : 'h-7 w-7',
              )}
              aria-label="Clear search"
              title="Clear search"
            >
              <X className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* No results hint */}
      <AnimatePresence>
        {hasQuery && matchCount === 0 && totalCount > 0 && (
          <motion.p
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="overflow-hidden text-xs text-muted-foreground/70"
          >
            No transactions match &ldquo;{query}&rdquo;
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
