'use client'

// ── Types ──────────────────────────────────────────────────────────────────

export interface TokenPrices {
  LYX: number
  ETH: number
}

interface DefiLlamaResponse {
  coins: Record<string, { price: number; symbol: string; decimals?: number; timestamp: number }>
}

// ── Cache ──────────────────────────────────────────────────────────────────

const CACHE_KEY = 'defi_llama_prices'
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

interface PriceCache {
  prices: TokenPrices
  fetchedAt: number
}

// In-memory cache (shared across hook instances within the same tab lifetime)
let memCache: PriceCache | null = null

function loadCache(): PriceCache | null {
  // Try in-memory first
  if (memCache && Date.now() - memCache.fetchedAt < CACHE_TTL_MS) {
    return memCache
  }

  // Try localStorage
  try {
    if (typeof window === 'undefined') return null
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed: PriceCache = JSON.parse(raw)
    if (Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
      memCache = parsed
      return parsed
    }
  } catch {
    // Ignore parse / storage errors
  }

  return null
}

function saveCache(prices: TokenPrices): void {
  const entry: PriceCache = { prices, fetchedAt: Date.now() }
  memCache = entry
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(CACHE_KEY, JSON.stringify(entry))
    }
  } catch {
    // Ignore quota / SSR errors
  }
}

// ── Public API ─────────────────────────────────────────────────────────────

/**
 * Fetches LYX and ETH prices in USD from DeFiLlama.
 * Results are cached for 5 minutes in memory and localStorage.
 */
export async function fetchTokenPrices(): Promise<TokenPrices> {
  const cached = loadCache()
  if (cached) return cached.prices

  const ids = [
    'coingecko:lukso-token', // LYX
    'coingecko:ethereum',    // ETH (covers Base too)
  ].join(',')

  const res = await fetch(`https://coins.llama.fi/prices/current/${ids}`, {
    headers: { Accept: 'application/json' },
    mode: 'cors',
  })

  if (!res.ok) {
    throw new Error(`DeFiLlama responded ${res.status}`)
  }

  const data: DefiLlamaResponse = await res.json()
  const { coins } = data

  const LYX = coins['coingecko:lukso-token']?.price ?? 0
  const ETH = coins['coingecko:ethereum']?.price ?? 0

  const prices: TokenPrices = { LYX, ETH }
  saveCache(prices)
  return prices
}
