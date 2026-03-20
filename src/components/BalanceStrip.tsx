'use client'

import { motion } from 'framer-motion'
import { Wallet } from 'lucide-react'
import { CHAINS } from '../lib/constants'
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
  return `$${usd.toFixed(2)}`
}

interface BalanceStripProps {
  balances: Record<ChainKey, string | null | undefined>
  isLoading?: boolean
}

export function BalanceStrip({ balances, isLoading }: BalanceStripProps) {
  const hasAnyBalance = Object.values(balances).some((b) => b != null)
  const { prices } = useTokenPrices()

  if (!hasAnyBalance && !isLoading) return null

  return (
    <motion.div
      className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-dark-border dark:bg-dark-card/50"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Wallet className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />

      <div className="flex flex-wrap items-center gap-1 text-xs min-w-0">
        {(['lukso', 'ethereum', 'base'] as const).map((key, i) => {
          const chain = CHAINS[key]
          const raw = balances[key]
          const formatted = formatBalance(raw)

          // Calculate USD value if prices available
          let usdStr = ''
          if (prices && raw && raw !== '0') {
            const nativeSymbol = chain.nativeSymbol
            const price = nativeSymbol === 'LYX' ? prices.LYX : prices.ETH
            const usd = weiToFloat(raw) * price
            usdStr = formatUsd(usd)
          }

          return (
            <span key={key} className="flex items-center gap-1 whitespace-nowrap">
              {i > 0 && (
                <span className="text-muted-foreground/40 mx-1">|</span>
              )}
              <span
                className="inline-block h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: chain.color }}
              />
              <span className="font-medium text-muted-foreground">
                <span className="hidden sm:inline">{chain.name}:</span>
                <span className="sm:hidden">{chain.name.slice(0, 1)}:</span>
              </span>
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
      </div>
    </motion.div>
  )
}
