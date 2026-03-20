/**
 * URL hash state encoding/decoding for shareable view URLs.
 * Format: #address=0x...&tab=lukso&filter=erc725x
 *
 * Uses window.location.hash — no server round-trip, iframe-safe.
 * Does NOT conflict with ?address= and ?theme= query params.
 * Hash state takes priority over query params when present.
 */

export interface HashState {
  address?: string
  tab?: string
  filter?: string
}

/**
 * Encode a state object into a URL hash string (without the leading #).
 */
export function encodeHashState(state: HashState): string {
  const parts: string[] = []
  if (state.address) parts.push(`address=${encodeURIComponent(state.address)}`)
  if (state.tab) parts.push(`tab=${encodeURIComponent(state.tab)}`)
  if (state.filter) parts.push(`filter=${encodeURIComponent(state.filter)}`)
  return parts.join('&')
}

/**
 * Decode a URL hash string (with or without leading #) into a state object.
 * Returns empty object if hash is empty or malformed.
 */
export function decodeHashState(hash: string): HashState {
  const stripped = hash.startsWith('#') ? hash.slice(1) : hash
  if (!stripped) return {}

  const state: HashState = {}
  try {
    const params = new URLSearchParams(stripped)
    const address = params.get('address')
    const tab = params.get('tab')
    const filter = params.get('filter')
    if (address) state.address = decodeURIComponent(address)
    if (tab) state.tab = decodeURIComponent(tab)
    if (filter) state.filter = decodeURIComponent(filter)
  } catch {
    // Malformed hash — return empty state
  }
  return state
}

/**
 * Read current hash state from window.location.hash.
 * Safe to call on server (returns empty object).
 */
export function readHashState(): HashState {
  if (typeof window === 'undefined') return {}
  return decodeHashState(window.location.hash)
}

/**
 * Write state to window.location.hash without triggering a navigation/reload.
 * Passing an empty state clears the hash.
 */
export function writeHashState(state: HashState): void {
  if (typeof window === 'undefined') return
  const encoded = encodeHashState(state)
  // Use replaceState to avoid polluting browser history
  const url = encoded
    ? `${window.location.pathname}${window.location.search}#${encoded}`
    : `${window.location.pathname}${window.location.search}`
  window.history.replaceState(null, '', url)
}
