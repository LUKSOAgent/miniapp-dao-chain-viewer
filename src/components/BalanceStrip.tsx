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

  return (
    <motion.div
      className="rounded-lg border border-gray-200 bg-white dark:border-dark-border dark:bg-dark-card/50 overflow-hidden"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Vertical layout: each chain on its own row — works at any width */}
      <div className="divide-y divide-gray-100 dark:divide-dark-border/50">
        {(['lukso', 'ethereum', 'base'] as const).map((key) => {
          const chain = CHAINS[key]
          const raw = balances[key]
          const formatted = formatBalance(raw)
          const formattedShort = formatBalanceCompact(raw)

          // Calculate USD value if prices available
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
                    {compact ? formattedShort : formatted}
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
      </div>
    </motion.div>
  )
}
