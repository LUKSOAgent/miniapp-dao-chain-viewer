'use client'

import { motion } from 'framer-motion'
import { Activity, TrendingUp, Zap } from 'lucide-react'
import { CHAINS } from '../lib/constants'
import type { ChainKey } from '../lib/constants'
import type { ChainTxSummary } from '../hooks/useChainStats'
import type { DailyActivity } from '../types'
import { Sparkline } from './Sparkline'
import { SkeletonCard } from './SkeletonCard'

interface NetworkStatsProps {
  chainSummaries: ChainTxSummary[]
  totalLast24h: number
  grandTotal: number
  isLoading?: boolean
  dailyActivity?: DailyActivity[]
}

function formatBalance(balanceWei: string | null, chain: ChainKey): string {
  if (!balanceWei) return '—'
  try {
    const wei = BigInt(balanceWei)
    const whole = wei / BigInt(10 ** 18)
    const frac = wei % BigInt(10 ** 18)
    const fracStr = frac.toString().padStart(18, '0').slice(0, 2)
    const symbols: Record<ChainKey, string> = { lukso: 'LYX', ethereum: 'ETH', base: 'ETH' }
    return `${whole.toLocaleString()}.${fracStr} ${symbols[chain]}`
  } catch {
    return '—'
  }
}

export function NetworkStats({
  chainSummaries,
  totalLast24h,
  grandTotal,
  isLoading = false,
  dailyActivity = [],
}: NetworkStatsProps) {
  if (isLoading) {
    return <SkeletonCard rows={2} className="rounded-xl" />
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-xl border border-gray-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] overflow-hidden"
    >
      {/* Top bar with total stats */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 dark:border-[#1E1E2E]">
        <div className="flex items-center gap-2">
          <Zap className="h-3.5 w-3.5 text-[#FE005B]" />
          <span className="text-xs font-semibold text-gray-900 dark:text-white">Network Overview</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Activity className="h-3 w-3 text-emerald-500" />
            <span className="text-xs text-gray-500 dark:text-white/40">
              <span className="font-semibold text-emerald-500">{totalLast24h}</span> txns 24h
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-3 w-3 text-gray-400 dark:text-white/30" />
            <span className="text-xs text-gray-500 dark:text-white/40">
              <span className="font-semibold text-gray-900 dark:text-white">{grandTotal.toLocaleString()}</span> total
            </span>
          </div>
        </div>
      </div>

      {/* Per-chain stats strip — overflow hidden to prevent sparkline bleed */}
      <div className="flex divide-x divide-gray-100 dark:divide-[#1E1E2E] overflow-hidden">
        {chainSummaries.map((summary, i) => {
          const chain = CHAINS[summary.chain]
          return (
            <motion.div
              key={summary.chain}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: i * 0.1 }}
              className="flex-1 min-w-0 overflow-hidden px-3 py-3 group hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors"
            >
              {/* Chain name with colored dot */}
              <div className="flex items-center gap-1.5 mb-1.5">
                <span
                  className="inline-block h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: chain.color }}
                />
                <span className="text-[11px] font-semibold text-gray-500 dark:text-white/40 uppercase tracking-wide truncate">
                  {chain.name}
                </span>
              </div>

              {/* Stats grid */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1 overflow-hidden">
                  <span className="text-[10px] text-gray-400 dark:text-white/25 shrink-0">Transactions</span>
                  {/* Sparkline + count — constrained to not overflow */}
                  <div className="flex items-center gap-1 min-w-0 overflow-hidden">
                    {dailyActivity.length >= 2 && (
                      <div className="shrink-0 overflow-hidden" style={{ width: 60, height: 20 }}>
                        <Sparkline
                          data={dailyActivity}
                          chain={summary.chain}
                          color={chain.color}
                          width={60}
                          height={20}
                          className="opacity-80"
                        />
                      </div>
                    )}
                    <span
                      className="text-sm font-bold tabular-nums shrink-0"
                      style={{ color: chain.color }}
                    >
                      {summary.totalTransactions.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-[10px] text-gray-400 dark:text-white/25 shrink-0">24h</span>
                  <span className="text-xs font-medium text-gray-600 dark:text-white/60 tabular-nums">
                    {summary.last24hTransactions}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-[10px] text-gray-400 dark:text-white/25 shrink-0">Transfers</span>
                  <span className="text-xs font-medium text-gray-600 dark:text-white/60 tabular-nums">
                    {summary.totalTokenTransfers.toLocaleString()}
                  </span>
                </div>
                {summary.balance && (
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-[10px] text-gray-400 dark:text-white/25 shrink-0">Balance</span>
                    <span className="text-[11px] font-mono font-medium text-gray-600 dark:text-white/60 truncate max-w-[90px]">
                      {formatBalance(summary.balance, summary.chain)}
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom accent line on hover */}
              <div
                className="mt-2 h-0.5 w-0 group-hover:w-full transition-all duration-500 rounded-full"
                style={{ backgroundColor: chain.color }}
              />
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}
