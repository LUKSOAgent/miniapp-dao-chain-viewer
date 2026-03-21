'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Filter, X } from 'lucide-react'
import { cn } from '../lib/utils'
import type { EventType, Transaction } from '../types'

// ── Filter definitions ───────────────────────────────────────────────────────

export interface TxFilter {
  eventTypes: EventType[] | 'all'
  onlySuccess: boolean
}

export const DEFAULT_FILTER: TxFilter = {
  eventTypes: 'all',
  onlySuccess: false,
}

interface FilterOption {
  key: EventType | 'all'
  label: string
  shortLabel: string
  color: string
  dotColor: string
}

const FILTER_OPTIONS: FilterOption[] = [
  { key: 'all',                 label: 'All',         shortLabel: 'All',      color: 'text-foreground',   dotColor: '#888' },
  { key: 'lsp7-transfer',      label: 'Tokens',      shortLabel: 'Tokens',   color: 'text-emerald-500',  dotColor: '#10b981' },
  { key: 'lsp8-transfer',      label: 'NFTs',        shortLabel: 'NFTs',     color: 'text-green-400',    dotColor: '#4ade80' },
  { key: 'erc725x-executed',   label: 'Actions',     shortLabel: 'Actions',  color: 'text-orange-400',   dotColor: '#fb923c' },
  { key: 'erc725y-data-changed', label: 'Updates',     shortLabel: 'Updates',  color: 'text-blue-400',     dotColor: '#60a5fa' },
  { key: 'contract-creation',  label: 'Contracts',   shortLabel: 'New',      color: 'text-pink-400',     dotColor: '#f472b6' },
  { key: 'unknown',            label: 'Other',       shortLabel: 'Other',    color: 'text-gray-400',     dotColor: '#9ca3af' },
]

// ── Count helper ─────────────────────────────────────────────────────────────

function countByType(transactions: Transaction[], type: EventType | 'all'): number {
  if (type === 'all') return transactions.length
  return transactions.filter((tx) => tx.eventType === type).length
}

// ── Apply filter ─────────────────────────────────────────────────────────────

export function applyFilter(transactions: Transaction[], filter: TxFilter): Transaction[] {
  let result = transactions

  if (filter.eventTypes !== 'all') {
    result = result.filter((tx) => (filter.eventTypes as EventType[]).includes(tx.eventType))
  }

  if (filter.onlySuccess) {
    result = result.filter((tx) => tx.status === 'ok')
  }

  return result
}

// ── FilterBar component ──────────────────────────────────────────────────────

interface FilterBarProps {
  filter: TxFilter
  onChange: (filter: TxFilter) => void
  transactions: Transaction[]
  compact?: boolean
}

export function FilterBar({ filter, onChange, transactions, compact = false }: FilterBarProps) {
  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const opt of FILTER_OPTIONS) {
      map[opt.key] = countByType(transactions, opt.key)
    }
    return map
  }, [transactions])

  const activeType: EventType | 'all' =
    filter.eventTypes === 'all' ? 'all' : filter.eventTypes[0] ?? 'all'

  const isFiltered = filter.eventTypes !== 'all' || filter.onlySuccess

  const handleTypeClick = (key: EventType | 'all') => {
    if (key === 'all') {
      onChange({ ...filter, eventTypes: 'all' })
    } else {
      // If same type clicked twice, reset to all
      const current = filter.eventTypes
      if (!Array.isArray(current) || current[0] !== key) {
        onChange({ ...filter, eventTypes: [key] })
      } else {
        onChange({ ...filter, eventTypes: 'all' })
      }
    }
  }

  const handleSuccessToggle = () => {
    onChange({ ...filter, onlySuccess: !filter.onlySuccess })
  }

  const handleReset = () => {
    onChange(DEFAULT_FILTER)
  }

  // Only show options that have at least 1 tx (+ always show "All")
  const visibleOptions = FILTER_OPTIONS.filter(
    (opt) => opt.key === 'all' || counts[opt.key] > 0
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card',
        compact ? 'px-2 py-2' : 'px-3 py-2.5'
      )}
    >
      <div className={cn('flex items-center gap-2 flex-row', compact ? 'gap-1.5 flex-nowrap' : 'flex-wrap')}>

        {/* Label */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Filter className="h-3.5 w-3.5 text-muted-foreground" />
          {!compact && <span className="text-xs font-medium text-muted-foreground">Filter</span>}
        </div>

        {/* Type buttons */}
        <div className={cn('flex items-center gap-1', compact ? 'overflow-x-auto no-scrollbar flex-1 min-w-0 flex-nowrap' : 'flex-wrap')}>
          {visibleOptions.map((opt) => {
            const isActive = activeType === opt.key
            const count = counts[opt.key]

            return (
              <button
                key={opt.key}
                onClick={() => handleTypeClick(opt.key)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border font-medium transition-all',
                  compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]',
                  'hover:border-gray-300 dark:hover:border-dark-border',
                  isActive
                    ? 'border-current bg-current/10 shadow-sm'
                    : 'border-gray-200 dark:border-dark-border/50 bg-transparent text-muted-foreground hover:text-foreground',
                  isActive && opt.color,
                )}
              >
                {isActive && (
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: opt.dotColor }}
                  />
                )}
                <span>{compact ? opt.shortLabel : opt.label}</span>
                {count > 0 && (
                  <span className={cn(
                    'rounded-sm px-1 py-0 text-[9px] font-bold tabular-nums',
                    isActive
                      ? 'bg-current/20'
                      : 'bg-gray-100 dark:bg-white/10 text-muted-foreground'
                  )}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Success-only toggle — hidden on compact/mobile (dev concern) */}
        {!compact && (
          <button
            onClick={handleSuccessToggle}
            className={cn(
              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-all',
              filter.onlySuccess
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
                : 'border-gray-200 dark:border-dark-border/50 text-muted-foreground hover:text-foreground hover:border-gray-300 dark:hover:border-dark-border'
            )}
          >
            {filter.onlySuccess && (
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            )}
            ✓ Success only
          </button>
        )}

        {/* Reset button — only if filtering */}
        {isFiltered && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={handleReset}
            className="ml-auto inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/5 px-2 py-0.5 text-[11px] font-medium text-red-500 transition-all hover:bg-red-500/10"
          >
            <X className="h-3 w-3" />
            {!compact && 'Clear'}
          </motion.button>
        )}
      </div>
    </motion.div>
  )
}
