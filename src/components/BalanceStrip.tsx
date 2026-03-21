'use client'

import { motion } from 'framer-motion'
import { Wallet } from 'lucide-react'
import { CHAINS } from '../lib/constants'
import { ChainIcon } from './ChainIcon'
import type { ChainKey } from '../types'
import { useTokenPrices } from '../hooks/useTokenPrices'

function formatBalance(weiValue: string | null | undefined): string | null {
  // Return null to signal "no data" — caller decides how to display it
  if (weiValue == null) return null
  if (weiValue === '0') return '0'

  let num: bigint
  try {
    num = BigInt(weiValue)
  } catch {
    return null
  }

  if (num === 0n) return '0'

  const whole = num / 10n ** 18n
  const frac = num % 10n ** 18n
  const fracStr = frac.toString().padStart(18, '0').slice(0, 4).replace(/0+$/, '')

  if (whole === 0n && fracStr === '') return '0'
  if (whole === 0n) return `0.${fracStr}`
  if (fracStr === '') return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fracStr}`
}

/** Shorter balance for tight spaces — drops fractional part for large numbers */
function formatBalanceCompact(weiValue: string | null | undefined): string | null {
  if (weiValue == null) return null
  if (weiValue === '0') return '0'

  let num: bigint
  try {
    num = BigInt(weiValue)
  } catch {
    return null
  }

  if (num === 0n) return '0'

  const whole = num / 10n ** 18n
  const frac = num % 10n ** 18n

  // For large balances (1000+), just show whole number
  if (whole >= 1000n) return whole.toLocaleString()

  const fracStr = frac.toString().padStart(18, '0').slice(0, 2).replace(/0+$/, '')

  if (whole === 0n && fracStr === '') return '0'
  if (whole === 0n) return `0.${frac.toString().padStart(18, '0').slice(0, 4).replace(/0+$/, '')}`
  if (fracStr === '') return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fracStr}`
}

/** Convert wei string to float for USD math */
function weiToFloat(weiValue: string): number {
  try {
    const num = BigInt(weiValue)
    if (num === 0n) return 0
    const whole = Number(num / 10n ** 18n)
    const frac = Number(num % 10n ** 18n) / 1e18
    return whole + frac
  } catch {
    return 0
  }
}

function formatUsd(usd: number): string {
  if (usd === 0) return ''
  if (usd < 0.01) return '< $0.01'
  if (usd >= 1000) return `$${Math.round(usd).toLocaleString()}`
  return `$${usd.toFixed(2)}`
}

interface BalanceStripProps {
  balances: Record<ChainKey, string | null | undefined>
  isLoading?: boolean
  compact?: boolean
}

export function BalanceStrip({ balances, isLoading, compact }: BalanceStripProps) {
  const hasAnyBalance = Object.values(balances).some((b) => b != null)
  const { prices } = useTokenPrices()

  if (!hasAnyBalance && !isLoading) return null

  // ── Compact (xs / 375px) — vertical rows, one chain per line ─────────────
  if (compact) {
    return (
      <motion.div
        className="rounded-lg border border-gray-200 bg-white dark:border-dark-border dark:bg-dark-card/50 overflow-hidden"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="divide-y divide-gray-100 dark:divide-dark-border/50">
          {(['lukso', 'ethereum', 'base'] as const).map((key) => {
            const chain = CHAINS[key]
            const raw = balances[key]
            const formatted = formatBalanceCompact(raw)

            let usdStr = ''
            if (prices && raw && raw !== '0') {
              const nativeSymbol = chain.nativeSymbol
              const price = nativeSymbol === 'LYX' ? prices.LYX : prices.ETH
              const usd = weiToFloat(raw) * price
              usdStr = formatUsd(usd)
            }

            return (
              <div
                key={key}
                className="flex items-center gap-2 px-3 py-2"
              >
                <ChainIcon chainKey={key} size={16} className="shrink-0" />
                <span className="text-xs font-medium text-muted-foreground shrink-0">
                  {chain.nativeSymbol}
                </span>
                <div className="flex-1 min-w-0" />
                {isLoading && formatted === null ? (
                  <span className="text-xs text-muted-foreground/50">…</span>
                ) : formatted === null ? (
                  <span className="font-mono text-xs font-semibold text-muted-foreground/50">—</span>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {formatted}
                    </span>
                    {usdStr && (
                      <span className="text-[10px] text-muted-foreground/60">
                        ({usdStr})
                      </span>
                    )}
                  </div>
                )}
              </div>
            )
          })}

          {/* Total portfolio value */}
          {(() => {
            const chains = ['lukso', 'ethereum', 'base'] as const
            let totalUsd = 0
            let hasUsd = false
            for (const key of chains) {
              const raw = balances[key]
              if (prices && raw && raw !== '0') {
                const chain = CHAINS[key]
                const price = chain.nativeSymbol === 'LYX' ? prices.LYX : prices.ETH
                const usd = weiToFloat(raw) * price
                if (usd > 0) { totalUsd += usd; hasUsd = true }
              }
            }
            if (!hasUsd) return null
            return (
              <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50 dark:bg-white/5">
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">Total</span>
                <span className="font-mono text-xs font-semibold text-foreground">≈ {formatUsd(totalUsd)}</span>
              </div>
            )
          })()}
        </div>
      </motion.div>
    )
  }

  // ── Default (sm+) — inline pill layout ───────────────────────────────────
  return (
    <motion.div
      className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-dark-border dark:bg-dark-card/50"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Wallet className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />

      <div className="flex flex-wrap items-center gap-1.5 text-xs min-w-0">
        {(['lukso', 'ethereum', 'base'] as const).map((key) => {
          const chain = CHAINS[key]
          const raw = balances[key]
          const formatted = formatBalance(raw)

          let usdStr = ''
          if (prices && raw && raw !== '0') {
            const nativeSymbol = chain.nativeSymbol
            const price = nativeSymbol === 'LYX' ? prices.LYX : prices.ETH
            const usd = weiToFloat(raw) * price
            usdStr = formatUsd(usd)
          }

          return (
            <span
              key={key}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-gray-100 dark:bg-white/10 px-2 py-0.5"
            >
              <ChainIcon chainKey={key} size={14} className="shrink-0" />
              {isLoading && formatted === null ? (
                <span className="text-muted-foreground/50">…</span>
              ) : formatted === null ? (
                <span className="font-mono font-semibold text-muted-foreground/50">—</span>
              ) : (
                <>
                  <span className="font-mono font-semibold text-foreground">
                    {formatted} {chain.nativeSymbol}
                  </span>
                  {usdStr && (
                    <span className="text-muted-foreground/60">
                      ({usdStr})
                    </span>
                  )}
                </>
              )}
            </span>
          )
        })}
        {/* Total portfolio value */}
        {(() => {
          const chains = ['lukso', 'ethereum', 'base'] as const
          let totalUsd = 0
          let hasUsd = false
          for (const key of chains) {
            const raw = balances[key]
            if (prices && raw && raw !== '0') {
              const chain = CHAINS[key]
              const price = chain.nativeSymbol === 'LYX' ? prices.LYX : prices.ETH
              const usd = weiToFloat(raw) * price
              if (usd > 0) { totalUsd += usd; hasUsd = true }
            }
          }
          if (!hasUsd) return null
          return (
            <span className="ml-1 text-xs font-semibold text-muted-foreground whitespace-nowrap">
              Total ≈ {formatUsd(totalUsd)}
            </span>
          )
        })()}
      </div>
    </motion.div>
  )
}
