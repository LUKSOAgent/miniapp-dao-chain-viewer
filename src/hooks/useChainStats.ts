'use client'

/**
 * React hook: derives aggregate statistics from chain transaction data.
 *
 * Returns shapes directly consumable by Recharts (e.g. timeline data,
 * pie-chart breakdowns, bar-chart comparisons).
 */

import { useMemo } from 'react'
import type { AllChainsData, ChainKey, BlockscoutTx, BlockscoutLog } from '../lib/blockscout'
import { decodeLog, type EventName } from '../lib/eventDecoder'

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ChainTxSummary {
  chain: ChainKey
  chainLabel: string
  totalTransactions: number
  last24hTransactions: number
  totalTokenTransfers: number
  balance: string | null
}

export interface EventTypeCount {
  name: string
  count: number
}

export interface TimelineBucket {
  /** ISO hour string: "2026-03-18T14:00:00.000Z" */
  hour: string
  /** Human-readable label: "Mar 18 14:00" */
  label: string
  lukso: number
  ethereum: number
  base: number
  total: number
}

export interface ChainStatsReturn {
  /** Per-chain summary cards */
  chainSummaries: ChainTxSummary[]
  /** Transactions in last 24h across all chains */
  totalLast24h: number
  /** Grand total transaction count across all chains */
  grandTotal: number
  /** Event type distribution (for pie chart) */
  eventTypeCounts: EventTypeCount[]
  /** Most common event type name */
  mostCommonEvent: string | null
  /** Hourly activity timeline for last 7 days (for area/bar chart) */
  timeline: TimelineBucket[]
}

// ─── Constants ──────────────────────────────────────────────────────────────

const CHAIN_LABELS: Record<ChainKey, string> = {
  lukso: 'LUKSO',
  ethereum: 'Ethereum',
  base: 'Base',
}

const MS_24H = 24 * 60 * 60 * 1000
const MS_7D = 7 * 24 * 60 * 60 * 1000

// ─── Helpers ────────────────────────────────────────────────────────────────

function countRecent(txs: { timestamp: string | null }[], sinceMs: number): number {
  const cutoff = Date.now() - sinceMs
  return txs.filter((tx) => tx.timestamp && new Date(tx.timestamp).getTime() >= cutoff).length
}

function bucketKey(date: Date): string {
  const d = new Date(date)
  d.setMinutes(0, 0, 0)
  return d.toISOString()
}

function formatHourLabel(iso: string): string {
  const d = new Date(iso)
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
  const day = d.getUTCDate()
  const hour = String(d.getUTCHours()).padStart(2, '0')
  return `${month} ${day} ${hour}:00`
}

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useChainStats(data: AllChainsData | null): ChainStatsReturn {
  return useMemo(() => {
    const empty: ChainStatsReturn = {
      chainSummaries: [],
      totalLast24h: 0,
      grandTotal: 0,
      eventTypeCounts: [],
      mostCommonEvent: null,
      timeline: [],
    }

    if (!data) return empty

    const chains: ChainKey[] = ['lukso', 'ethereum', 'base']

    // ── Per-chain summaries ─────────────────────────────────────────────
    const chainSummaries: ChainTxSummary[] = chains.map((chain) => {
      const cd = data[chain]
      return {
        chain,
        chainLabel: CHAIN_LABELS[chain],
        totalTransactions: cd.address?.transactions_count ?? cd.transactions.length,
        last24hTransactions: countRecent(cd.transactions, MS_24H),
        totalTokenTransfers: cd.address?.token_transfers_count ?? cd.tokenTransfers.length,
        balance: cd.address?.balance ?? null,
      }
    })

    const totalLast24h = chainSummaries.reduce((s, c) => s + c.last24hTransactions, 0)
    const grandTotal = chainSummaries.reduce((s, c) => s + c.totalTransactions, 0)

    // ── Event type distribution ─────────────────────────────────────────
    const eventCounts = new Map<string, number>()
    for (const chain of chains) {
      for (const log of data[chain].logs) {
        try {
          const decoded = decodeLog(log)
          const name = decoded.event.name
          eventCounts.set(name, (eventCounts.get(name) ?? 0) + 1)
        } catch {
          eventCounts.set('DECODE_ERROR', (eventCounts.get('DECODE_ERROR') ?? 0) + 1)
        }
      }
    }

    const eventTypeCounts: EventTypeCount[] = Array.from(eventCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)

    const mostCommonEvent = eventTypeCounts.length > 0 ? eventTypeCounts[0].name : null

    // ── Activity timeline (hourly, last 7 days) ────────────────────────
    const now = Date.now()
    const cutoff7d = now - MS_7D

    // Initialize all hourly buckets for the last 7 days
    const bucketMap = new Map<string, { lukso: number; ethereum: number; base: number }>()
    for (let t = cutoff7d; t <= now; t += 3600_000) {
      const key = bucketKey(new Date(t))
      if (!bucketMap.has(key)) {
        bucketMap.set(key, { lukso: 0, ethereum: 0, base: 0 })
      }
    }

    // Fill buckets from transaction timestamps
    for (const chain of chains) {
      for (const tx of data[chain].transactions) {
        if (!tx.timestamp) continue
        const ts = new Date(tx.timestamp).getTime()
        if (ts < cutoff7d) continue
        const key = bucketKey(new Date(ts))
        const bucket = bucketMap.get(key)
        if (bucket) {
          bucket[chain]++
        }
      }
    }

    const timeline: TimelineBucket[] = Array.from(bucketMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([hour, counts]) => ({
        hour,
        label: formatHourLabel(hour),
        lukso: counts.lukso,
        ethereum: counts.ethereum,
        base: counts.base,
        total: counts.lukso + counts.ethereum + counts.base,
      }))

    return {
      chainSummaries,
      totalLast24h,
      grandTotal,
      eventTypeCounts,
      mostCommonEvent,
      timeline,
    }
  }, [data])
}

export default useChainStats
