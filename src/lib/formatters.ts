import type { ChainKey } from './constants'

/**
 * Truncate an address to a short form, e.g. 0x1234...5678
 */
export function truncateAddress(address: string, start = 6, end = 4): string {
  if (!address) return ''
  if (address.length <= start + end + 2) return address
  return `${address.slice(0, start + 2)}...${address.slice(-end)}`
}

/**
 * Format a timestamp to a relative time string ("2 mins ago", "3 hours ago")
 * Accepts ISO string, Unix seconds (number or string), or ms timestamp
 */
export function formatRelativeTime(timestamp: string | number): string {
  if (!timestamp) return 'Unknown'

  let ms: number

  if (typeof timestamp === 'number') {
    // Assume Unix seconds if < 1e12, else ms
    ms = timestamp < 1e12 ? timestamp * 1000 : timestamp
  } else {
    const numeric = Number(timestamp)
    if (!isNaN(numeric)) {
      ms = numeric < 1e12 ? numeric * 1000 : numeric
    } else {
      ms = new Date(timestamp).getTime()
    }
  }

  if (isNaN(ms)) return 'Unknown'

  const diffSec = Math.floor((Date.now() - ms) / 1000)

  if (diffSec < 0) return 'Just now'
  if (diffSec < 60) return `${diffSec}s ago`
  if (diffSec < 3600) {
    const m = Math.floor(diffSec / 60)
    return `${m} min${m !== 1 ? 's' : ''} ago`
  }
  if (diffSec < 86400) {
    const h = Math.floor(diffSec / 3600)
    return `${h} hour${h !== 1 ? 's' : ''} ago`
  }
  if (diffSec < 86400 * 30) {
    const d = Math.floor(diffSec / 86400)
    return `${d} day${d !== 1 ? 's' : ''} ago`
  }
  if (diffSec < 86400 * 365) {
    const mo = Math.floor(diffSec / (86400 * 30))
    return `${mo} month${mo !== 1 ? 's' : ''} ago`
  }
  const y = Math.floor(diffSec / (86400 * 365))
  return `${y} year${y !== 1 ? 's' : ''} ago`
}

/**
 * Format timestamp to a full human-readable date for tooltips
 * e.g. "18 Mar 2026, 15:12 UTC"
 */
export function formatFullDate(timestamp: string | number): string {
  if (!timestamp) return 'Unknown'

  let ms: number
  const numeric = Number(timestamp)
  if (!isNaN(numeric)) {
    ms = numeric < 1e12 ? numeric * 1000 : numeric
  } else {
    ms = new Date(timestamp as string).getTime()
  }

  if (isNaN(ms)) return 'Unknown'

  const d = new Date(ms)
  return d.toUTCString().replace('GMT', 'UTC')
}

/**
 * Format a wei value to a human-readable amount with symbol
 * e.g. formatValue("1000000000000000000", "LYX") → "1.0000 LYX"
 */
export function formatValue(wei: string | bigint, symbol: string): string {
  if (wei === undefined || wei === null || wei === '') return `0 ${symbol}`

  try {
    const value = typeof wei === 'bigint' ? wei : BigInt(wei)
    if (value === 0n) return `0 ${symbol}`

    const divisor = 10n ** 18n
    const whole = value / divisor
    const remainder = value % divisor

    if (remainder === 0n) {
      return `${whole.toString()} ${symbol}`
    }

    // Show up to 6 decimal places
    const remStr = remainder.toString().padStart(18, '0')
    const decimals = remStr.replace(/0+$/, '').slice(0, 6)
    return `${whole}.${decimals} ${symbol}`
  } catch {
    return `? ${symbol}`
  }
}

/**
 * Format a gas value (as string number) in a human-readable way
 * e.g. "1500000" → "1.5M" or "21000" → "21K"
 */
export function formatGas(gas: string | number): string {
  if (!gas) return '0'

  const n = Number(gas)
  if (isNaN(n)) return String(gas)

  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toString()
}

/**
 * Get the native currency symbol for a given chain
 */
export function getNativeCurrency(chain: ChainKey): string {
  switch (chain) {
    case 'lukso':
      return 'LYX'
    case 'ethereum':
      return 'ETH'
    case 'base':
      return 'ETH'
    default:
      return 'ETH'
  }
}
