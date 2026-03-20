'use client'

import { useEffect, useRef, useState } from 'react'
import type { ChainKey } from '../lib/constants'
import { fetchTokenBalances, type BlockscoutTokenBalance } from '../lib/blockscout'
import { fetchEnvioTokenMetaBatch } from '../lib/envioTokenMetadata'

export interface TokenEntry {
  chain: ChainKey
  name: string
  symbol: string
  balance: string           // raw value (needs decimal formatting)
  decimals: number
  tokenType: string
  address: string
  iconUrl: string | null
  /** Formatted balance string, e.g. "1,234.56" */
  formatted: string
}

function formatTokenBalance(value: string, decimals: number): string {
  try {
    if (!value || value === '0') return '0'
    const d = Math.max(0, Math.min(decimals, 18))
    const bigVal = BigInt(value)
    if (bigVal === 0n) return '0'

    // Zero-decimal tokens: return raw integer
    if (d === 0) return bigVal.toLocaleString()

    const divisor = 10n ** BigInt(d)
    const whole = bigVal / divisor
    const frac = bigVal % divisor

    // Very small amounts that round to zero in display
    if (whole === 0n && frac !== 0n) {
      const fracStr = frac.toString().padStart(d, '0').slice(0, 4).replace(/0+$/, '')
      if (fracStr === '') return '< 0.0001'
      return `0.${fracStr}`
    }

    const fracStr = frac.toString().padStart(d, '0').slice(0, 4).replace(/0+$/, '')
    // Always show at least one decimal for fungible tokens so "1" reads as "1.0" not raw wei
    if (fracStr === '') return `${whole.toLocaleString()}.0`
    return `${whole.toLocaleString()}.${fracStr}`
  } catch {
    return value
  }
}

function normalizeEntry(chain: ChainKey, item: BlockscoutTokenBalance): TokenEntry | null {
  const { token, value } = item
  // Skip NFT instances (ERC-721 / LSP8) that have no fungible balance
  const tokenType = (token.type ?? '').toUpperCase()
  if (!value || value === '0') return null

  const decimals = token.decimals ? parseInt(token.decimals, 10) : 0
  const address = (token.address_hash ?? token.address ?? '').toLowerCase()

  return {
    chain,
    name: token.name ?? 'Unknown',
    symbol: token.symbol ?? '???',
    balance: value,
    decimals,
    tokenType,
    address,
    iconUrl: token.icon_url ?? null,
    formatted: formatTokenBalance(value, decimals),
  }
}

/**
 * Enrich LUKSO token entries with LSP4 metadata from Envio.
 * Replaces Blockscout name/symbol/icon with Envio data when available.
 */
async function enrichWithEnvioMetadata(tokens: TokenEntry[]): Promise<TokenEntry[]> {
  const luksoTokens = tokens.filter((t) => t.chain === 'lukso' && t.address)
  if (luksoTokens.length === 0) return tokens

  const addresses = luksoTokens.map((t) => t.address)
  const metaMap = await fetchEnvioTokenMetaBatch(addresses)

  return tokens.map((token) => {
    if (token.chain !== 'lukso') return token

    const meta = metaMap.get(token.address.toLowerCase())
    if (!meta) return token

    return {
      ...token,
      name: meta.name || token.name,
      symbol: meta.symbol || token.symbol,
      iconUrl: meta.iconUrl || token.iconUrl,
    }
  })
}

export interface UseTokenPortfolioReturn {
  tokens: TokenEntry[]
  isLoading: boolean
  error: string | null
  refresh: () => void
}

export function useTokenPortfolio(trackedAddress?: string): UseTokenPortfolioReturn {
  const [tokens, setTokens] = useState<TokenEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const fetchAll = async (address: string) => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl

    setIsLoading(true)
    setError(null)

    try {
      const chains: ChainKey[] = ['lukso', 'ethereum', 'base']
      const results = await Promise.allSettled(
        chains.map((chain) => fetchTokenBalances(chain, address))
      )

      if (ctrl.signal.aborted) return

      const all: TokenEntry[] = []
      for (let i = 0; i < chains.length; i++) {
        const settled = results[i]
        if (settled.status === 'fulfilled') {
          for (const item of settled.value) {
            const entry = normalizeEntry(chains[i], item)
            if (entry) all.push(entry)
          }
        }
      }

      // Enrich LUKSO tokens with Envio LSP4 metadata
      const enriched = await enrichWithEnvioMetadata(all)

      if (ctrl.signal.aborted) return

      // Sort: alphabetically by symbol, then chain
      enriched.sort((a, b) => {
        const sym = a.symbol.localeCompare(b.symbol)
        if (sym !== 0) return sym
        return a.chain.localeCompare(b.chain)
      })

      setTokens(enriched)
    } catch (err) {
      if (!ctrl.signal.aborted) {
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      if (!ctrl.signal.aborted) {
        setIsLoading(false)
      }
    }
  }

  useEffect(() => {
    if (!trackedAddress) return
    fetchAll(trackedAddress)
    const interval = setInterval(() => fetchAll(trackedAddress), 60_000)
    return () => {
      clearInterval(interval)
      abortRef.current?.abort()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackedAddress])

  return {
    tokens,
    isLoading,
    error,
    refresh: () => { if (trackedAddress) fetchAll(trackedAddress) },
  }
}
