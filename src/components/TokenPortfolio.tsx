'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Coins, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '../lib/utils'
import { SkeletonRow } from './SkeletonCard'
import { CHAINS } from '../lib/constants'
import { ChainIcon } from './ChainIcon'
import { useTokenPrices } from '../hooks/useTokenPrices'
import type { TokenEntry } from '../hooks/useTokenPortfolio'
import type { TokenPrices } from '../lib/priceService'



// ── USD helpers ──────────────────────────────────────────────────────────────

/** Convert a raw token balance to a float given its decimals */
function tokenBalanceToFloat(balance: string, decimals: number): number {
  if (!balance || balance === '0') return 0
  try {
    const bigVal = BigInt(balance)
    if (bigVal === 0n) return 0
    const d = Math.max(0, Math.min(decimals, 18))
    if (d === 0) return Number(bigVal)
    const divisor = 10n ** BigInt(d)
    const whole = Number(bigVal / divisor)
    const frac = Number(bigVal % divisor) / Number(divisor)
    return whole + frac
  } catch {
    return 0
  }
}

/** Get USD price for a token if known */
function getTokenUsdPrice(token: TokenEntry, prices: TokenPrices | null): number | null {
  if (!prices) return null
  const sym = token.symbol.toUpperCase()
  if (sym === 'LYX' || sym === 'SLYX') return prices.LYX
  if (sym === 'ETH' || sym === 'WETH') return prices.ETH
  return null
}

/** Format a USD value nicely */
function formatUsd(usd: number): string {
  if (usd < 0.01) return '< $0.01'
  if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(2)}M`
  if (usd >= 10_000) return `$${Math.round(usd).toLocaleString()}`
  return `$${usd.toFixed(2)}`
}

interface TokenPortfolioProps {
  tokens: TokenEntry[]
  isLoading: boolean
  /** If true, render in collapsible/compact mode (for widget) */
  compact?: boolean
}

function ChainBadge({ chain }: { chain: 'lukso' | 'ethereum' | 'base' }) {
  const c = CHAINS[chain]
  return (
    <span
      className="inline-flex items-center rounded p-0.5"
      style={{ backgroundColor: c.bgColor, border: `1px solid ${c.color}33` }}
      title={c.name}
      aria-label={c.name}
    >
      <ChainIcon chainKey={chain} size={14} />
    </span>
  )
}

function TokenAvatar({ token }: { token: TokenEntry }) {
  if (token.iconUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={token.iconUrl}
        alt={token.symbol}
        className="h-7 w-7 rounded-full object-cover ring-1 ring-white/10 flex-shrink-0"
        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
      />
    )
  }
  // Fallback: coloured initial
  const hue = Math.abs(token.symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 360
  return (
    <div
      className="h-7 w-7 rounded-full flex items-center justify-center text-[9px] font-bold text-white ring-1 ring-white/10 flex-shrink-0"
      style={{ background: `hsl(${hue}, 60%, 45%)` }}
    >
      {token.symbol.slice(0, 2).toUpperCase()}
    </div>
  )
}

function TokenRow({ token, usdValue }: { token: TokenEntry; usdValue: number | null }) {
  return (
    <div className="flex items-center gap-2.5 px-3 py-2 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors rounded-lg">
      <TokenAvatar token={token} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold truncate text-foreground">{token.symbol}</span>
          <ChainBadge chain={token.chain} />
        </div>
        <p className="text-[10px] text-muted-foreground truncate">{token.name}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-mono font-semibold tabular-nums text-foreground">
          {token.formatted}
        </p>
        {usdValue !== null && usdValue > 0 && (
          <p className="text-[10px] font-mono text-muted-foreground/60 tabular-nums">
            ≈ {formatUsd(usdValue)}
          </p>
        )}
      </div>
    </div>
  )
}

function EmptyState({ isLoading }: { isLoading: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-6 text-center">
      <Coins className="h-8 w-8 text-muted-foreground/30 mb-2" />
      <p className="text-xs text-muted-foreground">
        {isLoading ? 'Loading token balances…' : 'No token holdings found'}
      </p>
    </div>
  )
}

export function TokenPortfolio({ tokens, isLoading, compact = false }: TokenPortfolioProps) {
  const [collapsed, setCollapsed] = useState(compact)
  const { prices } = useTokenPrices()

  // Compute USD values for each token
  const tokenUsdValues = useMemo(() => {
    return tokens.map((token) => {
      const price = getTokenUsdPrice(token, prices)
      if (price === null) return null
      return tokenBalanceToFloat(token.balance, token.decimals) * price
    })
  }, [tokens, prices])

  // Total portfolio value (sum of all tokens with known USD prices)
  const totalUsd = useMemo(() => {
    let sum = 0
    let hasAny = false
    for (const v of tokenUsdValues) {
      if (v !== null && v > 0) {
        sum += v
        hasAny = true
      }
    }
    return hasAny ? sum : null
  }, [tokenUsdValues])

  const header = (
    <button
      onClick={() => setCollapsed((v) => !v)}
      className={cn(
        'flex w-full items-center justify-between gap-2',
        compact ? 'px-3 py-2' : 'px-3 py-2.5'
      )}
    >
      <div className="flex items-center gap-2">
        <Coins className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold text-foreground">Token Portfolio</span>
        {tokens.length > 0 && (
          <span className="inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-lukso/10 px-1.5 text-[10px] font-bold text-lukso">
            {tokens.length}
          </span>
        )}
        {totalUsd !== null && (
          <span className="ml-auto text-sm font-semibold text-foreground tabular-nums">
            {formatUsd(totalUsd)}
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
              {tokens.length === 0 && isLoading ? (
                <div className="p-3 space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <SkeletonRow key={i} />
                  ))}
                </div>
              ) : tokens.length === 0 ? (
                <EmptyState isLoading={false} />
              ) : (
                <div className="divide-y divide-gray-50 dark:divide-dark-border/50">
                  {tokens.map((t, i) => (
                    <TokenRow key={`${t.chain}-${t.address}-${i}`} token={t} usdValue={tokenUsdValues[i]} />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
