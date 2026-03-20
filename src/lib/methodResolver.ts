'use client'

const CACHE_PREFIX = '4byte_'

interface FourByteResult {
  results: Array<{ text_signature: string }>
}

/**
 * Resolves a 4-byte selector to a human-readable method name via the 4byte.directory API.
 * Caches results in localStorage to avoid repeat fetches.
 *
 * @param selector - e.g. "0xa9059cbb"
 * @returns The text_signature (e.g. "transfer(address,uint256)") or null if not found
 */
export async function resolveMethodName(selector: string): Promise<string | null> {
  if (!selector || selector.length < 10) return null

  const normalised = selector.toLowerCase().slice(0, 10) // "0x" + 8 hex chars
  const cacheKey = `${CACHE_PREFIX}${normalised}`

  // Check localStorage cache first
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const cached = localStorage.getItem(cacheKey)
      if (cached !== null) {
        return cached === '' ? null : cached
      }
    }
  } catch {
    // localStorage unavailable (SSR, private mode) — fall through
  }

  // Fetch from 4byte.directory
  try {
    const url = `https://www.4byte.directory/api/v1/signatures/?hex_signature=${normalised}`
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      // Don't throw on CORS errors — just catch below
      mode: 'cors',
    })

    if (!res.ok) {
      // Cache negative result so we don't hammer the API
      cacheResult(cacheKey, null)
      return null
    }

    const data: FourByteResult = await res.json()

    if (!data.results || data.results.length === 0) {
      cacheResult(cacheKey, null)
      return null
    }

    // Pick the first (most popular) result
    const signature = data.results[0].text_signature
    cacheResult(cacheKey, signature)
    return signature
  } catch {
    // Network error — don't cache so we retry next time
    return null
  }
}

function cacheResult(key: string, value: string | null): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(key, value ?? '')
    }
  } catch {
    // Ignore storage errors (quota, private mode)
  }
}

/**
 * Extracts the function name (before the parenthesis) from a full signature.
 * e.g. "transfer(address,uint256)" → "transfer"
 */
export function getDisplayName(signature: string): string {
  const parenIdx = signature.indexOf('(')
  return parenIdx > 0 ? signature.slice(0, parenIdx) : signature
}

/**
 * Extracts the 4-byte selector from raw transaction input.
 * Returns null for empty input or plain ETH transfers.
 */
export function extractSelector(input: string | null | undefined): string | null {
  if (!input || input === '0x' || input.length < 10) return null
  return input.slice(0, 10).toLowerCase()
}
