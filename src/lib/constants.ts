// ── Tracked Address ──────────────────────────────────────────────────────────

export const AGENT_COUNCIL_ADDRESS = '0x888033b1492161B5F867573d675d178FA56854Ae'

// ── Chain Definitions ────────────────────────────────────────────────────────

export const CHAINS = {
  lukso: {
    /** EVM chain ID: LUKSO Mainnet */
    id: 42,
    name: 'LUKSO',
    /** Brand colour — #FE005B */
    color: '#FE005B',
    bgColor: 'rgba(254, 0, 91, 0.1)',
    blockscoutBase: 'https://explorer.execution.mainnet.lukso.network/api/v2',
    explorerUrl: 'https://explorer.execution.mainnet.lukso.network',
    logo: '/chains/lukso.svg',
    /** Native token symbol */
    nativeSymbol: 'LYX',
    shortLabel: 'LYX',
  },
  ethereum: {
    /** EVM chain ID: Ethereum Mainnet */
    id: 1,
    name: 'Ethereum',
    /** Brand colour — #627EEA */
    color: '#627EEA',
    bgColor: 'rgba(98, 126, 234, 0.1)',
    blockscoutBase: 'https://eth.blockscout.com/api/v2',
    explorerUrl: 'https://eth.blockscout.com',
    logo: '/chains/ethereum.svg',
    nativeSymbol: 'ETH',
    shortLabel: 'ETH',
  },
  base: {
    /** EVM chain ID: Base Mainnet */
    id: 8453,
    name: 'Base',
    /** Brand colour — #0052FF */
    color: '#0052FF',
    bgColor: 'rgba(0, 82, 255, 0.1)',
    blockscoutBase: 'https://base.blockscout.com/api/v2',
    explorerUrl: 'https://base.blockscout.com',
    logo: '/chains/base.svg',
    nativeSymbol: 'ETH',
    shortLabel: 'BASE',
  },
} as const

export type ChainKey = keyof typeof CHAINS

// ── Chain helpers ────────────────────────────────────────────────────────────

export const CHAIN_KEYS = Object.keys(CHAINS) as ChainKey[]

/** Build a Blockscout explorer link for a transaction hash on the given chain */
export function txExplorerUrl(chain: ChainKey, txHash: string): string {
  return `${CHAINS[chain].explorerUrl}/tx/${txHash}`
}

/** Build a Blockscout explorer link for an address on the given chain */
export function addressExplorerUrl(chain: ChainKey, address: string): string {
  return `${CHAINS[chain].explorerUrl}/address/${address}`
}

// ── API constants ────────────────────────────────────────────────────────────

/** Default page size when fetching from Blockscout.
 *  NOTE: Blockscout v2 does NOT accept a `limit` query param on /transactions
 *  or /token-transfers endpoints — it returns a 400 "Unexpected field: limit".
 *  Use the default pagination (50 items) or cursor via next_page_params. */
export const BLOCKSCOUT_DEFAULT_PAGE_SIZE = 50

/** Auto-refresh interval in milliseconds */
export const REFRESH_INTERVAL_MS = 60_000

// ── UI constants ─────────────────────────────────────────────────────────────

/** Short address display: "0x1234…abcd" */
export function shortAddress(address: string, prefixLen = 6, suffixLen = 4): string {
  if (address.length <= prefixLen + suffixLen + 1) return address
  return `${address.slice(0, prefixLen)}…${address.slice(-suffixLen)}`
}
