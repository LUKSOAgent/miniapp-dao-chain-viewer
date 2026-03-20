'use client'

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, ChevronDown, ChevronUp } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { cn } from '../lib/utils'
import { SkeletonRow } from './SkeletonCard'
import { CHAINS } from '../lib/constants'
import type { ChainKey } from '../lib/constants'
import type { Transaction } from '../types'
import { useAddressProfiles } from '../hooks/useAddressProfiles'
import { AddressWithProfile } from './AddressWithProfile'

export interface CounterpartyInfo {
  address: string
  count: number
  lastSeen: string | null
  chains: Set<ChainKey>
}

interface CounterpartyPanelProps {
  transactions: Record<ChainKey, Transaction[]>
  trackedAddress: string
  /** If true, render in collapsible/compact mode (for widget) */
  compact?: boolean
}

/** Derive top-N counterparties from existing transaction data (no extra API calls). */
function deriveCounterparties(
  transactions: Record<ChainKey, Transaction[]>,
  trackedAddress: string,
  limit = 5
): CounterpartyInfo[] {
  const map = new Map<string, CounterpartyInfo>()
  const normalizedSelf = trackedAddress.toLowerCase()

  for (const chain of ['lukso', 'ethereum', 'base'] as ChainKey[]) {
    for (const tx of transactions[chain]) {
      const candidates = [tx.from, tx.to].filter(Boolean) as string[]
      for (const addr of candidates) {
        const lower = addr.toLowerCase()
        if (lower === normalizedSelf) continue
        // Skip zero address
        if (lower === '0x0000000000000000000000000000000000000000') continue

        const existing = map.get(lower)
        if (existing) {
          existing.count++
          existing.chains.add(chain)
          // Keep track of the most recent interaction
          if (tx.timestamp && (!existing.lastSeen || tx.timestamp > existing.lastSeen)) {
            existing.lastSeen = tx.timestamp
          }
        } else {
          map.set(lower, {
            address: lower,
            count: 1,
            lastSeen: tx.timestamp ?? null,
            chains: new Set([chain]),
          })
        }
      }
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

const CHAIN_ORDER: ChainKey[] = ['lukso', 'ethereum', 'base']

function ChainDots({ chains }: { chains: Set<ChainKey> }) {
  const activeChains = CHAIN_ORDER.filter((k) => chains.has(k))
  return (
    <span className="inline-flex items-center gap-0.5">
      {activeChains.map((key) => (
        <span
          key={key}
          className="inline-flex items-center rounded px-1 py-px text-[8px] font-bold leading-none text-white"
          style={{ backgroundColor: CHAINS[key].color }}
          title={CHAINS[key].name}
        >
          {CHAINS[key].name.slice(0, 3).toUpperCase()}
        </span>
      ))}
    </span>
  )
}

function ChainLegend() {
  return (
    <div className="flex items-center justify-center gap-3 border-t border-gray-100 px-3 py-1.5 dark:border-dark-border/50">
      {CHAIN_ORDER.map((key) => (
        <span key={key} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: CHAINS[key].color }}
          />
          {CHAINS[key].name}
        </span>
      ))}
    </div>
  )
}

function CounterpartyRow({ info, profile }: { info: CounterpartyInfo; profile?: import('../lib/agentCouncil').UPProfile | null }) {
  const explorerBase = CHAINS.lukso.explorerUrl
  const relTime = info.lastSeen
    ? formatDistanceToNow(new Date(info.lastSeen), { addSuffix: true })
    : null

  return (
    <div className="flex items-center gap-2.5 px-3 py-2 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors rounded-lg">
      <div className="flex-1 min-w-0">
        <AddressWithProfile
          address={info.address}
          profile={profile}
          explorerBase={explorerBase}
          className="text-foreground"
        />
        {relTime && (
          <p className="text-[10px] text-muted-foreground mt-0.5">{relTime}</p>
        )}
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <span className="inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded-full bg-gray-100 dark:bg-dark-border px-1.5 text-[10px] font-bold text-foreground tabular-nums">
          {info.count}
        </span>
        <ChainDots chains={info.chains} />
      </div>
    </div>
  )
}

function EmptyState({ isLoading }: { isLoading: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-6 text-center">
      <Users className="h-8 w-8 text-muted-foreground/30 mb-2" />
      <p className="text-xs text-muted-foreground">
        {isLoading ? 'Analysing transactions…' : 'No counterparties found'}
      </p>
    </div>
  )
}

export function CounterpartyPanel({
  transactions,
  trackedAddress,
  compact = false,
}: CounterpartyPanelProps) {
  const [collapsed, setCollapsed] = useState(compact)

  const counterparties = useMemo(
    () => deriveCounterparties(transactions, trackedAddress),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transactions, trackedAddress]
  )

  const addresses = useMemo(
    () => counterparties.map((c) => c.address),
    [counterparties]
  )

  const profiles = useAddressProfiles(addresses)

  const totalTxCount = Object.values(transactions).reduce((s, arr) => s + arr.length, 0)
  const isLoading = totalTxCount === 0

  const header = (
    <button
      onClick={() => setCollapsed((v) => !v)}
      className={cn(
        'flex w-full items-center justify-between gap-2',
        compact ? 'px-3 py-2' : 'px-3 py-2.5'
      )}
    >
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold text-foreground">Top Counterparties</span>
        {counterparties.length > 0 && (
          <span className="inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900/20 px-1.5 text-[10px] font-bold text-purple-600 dark:text-purple-400">
            {counterparties.length}
          </span>
        )}
      </div>
      {compact && (
        collapsed
          ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          : <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
      )}
    </button>
  )

  return (
    <div className="rounded-xl border border-gray-200 bg-white dark:border-dark-border dark:bg-dark-card overflow-hidden">
      {header}

      <AnimatePresence initial={false}>
        {(!compact || !collapsed) && (
          <motion.div
            key="content"
            initial={compact ? { height: 0, opacity: 0 } : false}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className={cn('border-t border-gray-100 dark:border-dark-border', compact ? 'max-h-52 overflow-y-auto' : 'max-h-72 overflow-y-auto')}>
              {counterparties.length === 0 && isLoading ? (
                <div className="p-3 space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <SkeletonRow key={i} />
                  ))}
                </div>
              ) : counterparties.length === 0 ? (
                <EmptyState isLoading={false} />
              ) : (
                <div className="divide-y divide-gray-50 dark:divide-dark-border/50">
                  {counterparties.map((info) => (
                    <CounterpartyRow
                      key={info.address}
                      info={info}
                      profile={profiles.get(info.address)}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <ChainLegend />
    </div>
  )
}
