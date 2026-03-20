/**
 * Blockscout API v2 integration for multi-chain transaction fetching.
 * Tracks: ERC725X Executed events + ERC725Y DataChanged events + normal txs
 *
 * All three explorers expose the same Blockscout v2 REST format, so a single
 * set of helpers covers LUKSO, Ethereum and Base.
 */

// ─── Constants ──────────────────────────────────────────────────────────────

import { AGENT_COUNCIL_ADDRESS } from './constants'

// Blockscout address endpoints are case-sensitive in practice on some v2 routes.
// Using the lowercase form avoids intermittent 422 responses on tx/transfer/log APIs.
export const AGENT_ADDRESS = AGENT_COUNCIL_ADDRESS.toLowerCase()

export type ChainKey = 'lukso' | 'ethereum' | 'base'

export const ENDPOINTS: Record<ChainKey, string> = {
  lukso: 'https://explorer.execution.mainnet.lukso.network/api/v2',
  ethereum: 'https://eth.blockscout.com/api/v2',
  base: 'https://base.blockscout.com/api/v2',
}

export const CHAIN_NAMES: Record<ChainKey, string> = {
  lukso: 'LUKSO',
  ethereum: 'Ethereum',
  base: 'Base',
}

// ─── Blockscout response types ──────────────────────────────────────────────

/** Pagination token returned by Blockscout v2 */
export interface NextPageParams {
  block_number: number
  index: number
  items_count: number
  [key: string]: unknown
}

/** Raw transaction object from Blockscout */
export interface BlockscoutTx {
  hash: string
  related_created_contract?: { hash: string } | null
  block?: number | null
  block_number?: number | null
  timestamp: string
  from: { hash: string; name?: string | null }
  to: { hash: string; name?: string | null } | null
  value: string
  fee: { value: string; type?: string } | null
  method: string | null
  status: string | null
  result: string | null
  tx_types: string[]
  decoded_input: {
    method_call: string
    method_id: string
    parameters: Array<{ name: string; type: string; value: string }>
  } | null
  confirmations: number
  gas_used: string | null
  gas_limit: string
  gas_price: string | null
  nonce: number
  type: number
  raw_input: string
}

export interface BlockscoutTxResponse {
  items: BlockscoutTx[]
  next_page_params: NextPageParams | null
}

/** Internal transaction */
export interface BlockscoutInternalTx {
  block?: number | null
  block_number?: number | null
  timestamp: string
  from: { hash: string; name?: string | null }
  to: { hash: string; name?: string | null } | null
  value: string
  type: string
  success: boolean
  gas_limit: string
  index: number
  transaction_hash: string
  created_contract?: { hash: string } | null
}

export interface BlockscoutInternalTxResponse {
  items: BlockscoutInternalTx[]
  next_page_params: NextPageParams | null
}

/** Token transfer */
export interface BlockscoutTokenTransfer {
  block_hash: string
  block_number: number
  timestamp: string
  from: { hash: string; name?: string | null }
  to: { hash: string; name?: string | null }
  token: {
    address?: string
    address_hash?: string
    name: string | null
    symbol: string | null
    type: string
    decimals: string | null
    icon_url?: string | null
  }
  token_type?: string | null
  total: { value: string; decimals: string } | null
  tx_hash?: string
  transaction_hash?: string
  type: string
  method: string | null
  log_index: number
}

export interface BlockscoutTokenTransferResponse {
  items: BlockscoutTokenTransfer[]
  next_page_params: NextPageParams | null
}

/** Raw log entry */
export interface BlockscoutLog {
  address: { hash: string; name?: string | null }
  data: string
  decoded: {
    method_call: string
    method_id: string
    parameters: Array<{ name: string; type: string; value: string; indexed: boolean }>
  } | null
  index: number
  topics: string[]
  tx_hash?: string
  transaction_hash?: string
  block_number: number
  block_hash: string
  smart_contract?: { name?: string } | null
}

export interface BlockscoutLogsResponse {
  items: BlockscoutLog[]
  next_page_params: NextPageParams | null
}

/** Address info / stats */
export interface BlockscoutAddressStats {
  hash: string
  name: string | null
  balance?: string | null
  coin_balance?: string | null
  token_transfers_count?: number | null
  transactions_count?: number | null
  tx_count?: number | null
  gas_usage_count?: number | null
  is_contract: boolean
  is_verified: boolean
  creation_tx_hash?: string | null
  creation_transaction_hash?: string | null
  implementation_address?: string | null
  exchange_rate: string | null
  block_number_balance_updated_at: number | null
  /** Token metadata (present when address is a token contract) */
  token?: {
    name?: string | null
    symbol?: string | null
    type?: string | null
    total_supply?: string | null
    decimals?: string | null
  } | null
  /** Blockscout label tags */
  labels?: Array<{ slug: string; name: string }> | null
}

/** Chain-level stats from /stats */
export interface BlockscoutChainStats {
  total_blocks: string
  total_addresses: string
  total_transactions: string
  average_block_time: number
  coin_price: string | null
  market_cap: string | null
  network_utilization_percentage: number
}

/** Aggregated per-chain data used by the UI */
export interface ChainData {
  chain: ChainKey
  address: BlockscoutAddressStats | null
  transactions: BlockscoutTx[]
  internalTxs: BlockscoutInternalTx[]
  tokenTransfers: BlockscoutTokenTransfer[]
  logs: BlockscoutLog[]
  chainStats: BlockscoutChainStats | null
  error: string | null
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const DEFAULT_TIMEOUT_MS = 15_000

// ─── Module-level fetch cache (60s TTL, bounded LRU, promise dedup) ──────────

const CACHE_TTL = 60_000
const MAX_CACHE_ENTRIES = 200

const fetchCache = new Map<string, { data: unknown; ts: number }>()
const inflightCache = new Map<string, Promise<unknown>>()

/** Evict oldest entries when cache exceeds MAX_CACHE_ENTRIES */
function evictIfNeeded(): void {
  if (fetchCache.size <= MAX_CACHE_ENTRIES) return
  const toRemove = fetchCache.size - MAX_CACHE_ENTRIES
  let removed = 0
  for (const key of fetchCache.keys()) {
    if (removed >= toRemove) break
    fetchCache.delete(key)
    removed++
  }
}

async function cachedFetch(url: string, signal?: AbortSignal): Promise<unknown> {
  // 1. Return cached data if fresh
  const cached = fetchCache.get(url)
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data

  // 2. Deduplicate in-flight requests (prevents stampede)
  const inflight = inflightCache.get(url)
  if (inflight) return inflight

  // 3. Fetch, cache the promise, then cache the result
  const promise = (async () => {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
      next: { revalidate: 30 }, // Next.js ISR hint
    } as RequestInit)
    if (!res.ok) {
      throw new Error(`Blockscout ${res.status}: ${res.statusText} — ${url}`)
    }
    return res.json()
  })()

  inflightCache.set(url, promise)
  try {
    const data = await promise
    fetchCache.set(url, { data, ts: Date.now() })
    evictIfNeeded()
    return data
  } finally {
    inflightCache.delete(url)
  }
}

async function blockscoutFetch<T>(url: string): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS)

  try {
    return (await cachedFetch(url, controller.signal)) as T
  } finally {
    clearTimeout(timer)
  }
}

function buildUrl(chain: ChainKey, path: string, params?: Record<string, string | number>): string {
  const base = `${ENDPOINTS[chain]}${path}`
  if (!params) return base
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    qs.set(k, String(v))
  }
  return `${base}?${qs.toString()}`
}

// ─── Paginated fetch helper ──────────────────────────────────────────────────

/**
 * Generic paginated Blockscout v2 fetch.
 * Follows `next_page_params` until:
 *   - no more pages,
 *   - maxPages is reached, or
 *   - the oldest item's timestamp is before cutoffDate.
 *
 * Returns a flat array of all items collected across pages.
 */
async function fetchPaginated<TItem extends { timestamp: string }>(
  firstUrl: string,
  buildNextUrl: (base: string, nextPageParams: NextPageParams) => string,
  baseUrl: string,
  maxPages: number = 5,
  cutoffDate?: Date,
): Promise<TItem[]> {
  const allItems: TItem[] = []
  let url: string | null = firstUrl
  let pagesLoaded = 0

  while (url !== null && pagesLoaded < maxPages) {
    let page: { items: TItem[]; next_page_params: NextPageParams | null }
    try {
      page = await blockscoutFetch<{ items: TItem[]; next_page_params: NextPageParams | null }>(url)
    } catch {
      // Partial data is better than no data — stop paginating and return what we have
      break
    }
    const items = page.items ?? []
    pagesLoaded++

    if (items.length === 0) break

    // Collect items, stopping early if we hit data older than the cutoff
    let reachedCutoff = false
    if (cutoffDate) {
      for (const item of items) {
        allItems.push(item)
        if (item.timestamp && new Date(item.timestamp) < cutoffDate) {
          reachedCutoff = true
          break
        }
      }
    } else {
      allItems.push(...items)
    }

    if (reachedCutoff || !page.next_page_params) break

    // Build the next page URL by appending next_page_params as query string
    url = buildNextUrl(baseUrl, page.next_page_params)
  }

  return allItems
}

/** Build a URL with next_page_params merged into query string */
function buildNextPageUrl(base: string, nextPageParams: NextPageParams): string {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(nextPageParams)) {
    if (v !== null && v !== undefined) qs.set(k, String(v))
  }
  return `${base}?${qs.toString()}`
}

/** Returns a Date 30 days ago at midnight UTC */
function get30DayCutoff(): Date {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() - 30)
  d.setUTCHours(0, 0, 0, 0)
  return d
}

// ─── Public fetch functions ─────────────────────────────────────────────────

/**
 * Fetch paginated transactions for the tracked address.
 * Follows next_page_params up to maxPages (default 5) or until data older
 * than 30 days is reached, whichever comes first.
 */
export async function fetchTransactions(
  chain: ChainKey,
  address: string = AGENT_ADDRESS,
  maxPages: number = 5,
): Promise<BlockscoutTxResponse> {
  const baseUrl = buildUrl(chain, `/addresses/${address.toLowerCase()}/transactions`)
  const items = await fetchPaginated<BlockscoutTx>(
    baseUrl,
    buildNextPageUrl,
    baseUrl,
    maxPages,
    get30DayCutoff(),
  )
  return { items, next_page_params: null }
}

/**
 * Fetch internal transactions for the tracked address.
 * Follows next_page_params up to maxPages (default 5) or until data older
 * than 30 days is reached, whichever comes first.
 */
export async function fetchInternalTxs(
  chain: ChainKey,
  address: string = AGENT_ADDRESS,
  maxPages: number = 5,
): Promise<BlockscoutInternalTxResponse> {
  const baseUrl = buildUrl(chain, `/addresses/${address.toLowerCase()}/internal-transactions`)
  const items = await fetchPaginated<BlockscoutInternalTx>(
    baseUrl,
    buildNextPageUrl,
    baseUrl,
    maxPages,
    get30DayCutoff(),
  )
  return { items, next_page_params: null }
}

/**
 * Fetch token transfers (LSP7 / LSP8 / ERC-20 / ERC-721 compatible).
 * Follows next_page_params up to maxPages (default 5) or until data older
 * than 30 days is reached, whichever comes first.
 */
export async function fetchTokenTransfers(
  chain: ChainKey,
  address: string = AGENT_ADDRESS,
  maxPages: number = 5,
): Promise<BlockscoutTokenTransferResponse> {
  const baseUrl = buildUrl(chain, `/addresses/${address.toLowerCase()}/token-transfers`)
  const items = await fetchPaginated<BlockscoutTokenTransfer>(
    baseUrl,
    buildNextPageUrl,
    baseUrl,
    maxPages,
    get30DayCutoff(),
  )
  return { items, next_page_params: null }
}

/**
 * Fetch event logs emitted by / related to the tracked address.
 */
export async function fetchLogs(
  chain: ChainKey,
  address: string = AGENT_ADDRESS,
): Promise<BlockscoutLogsResponse> {
  const url = buildUrl(chain, `/addresses/${address.toLowerCase()}/logs`)
  return blockscoutFetch<BlockscoutLogsResponse>(url)
}

/**
 * Fetch address-level stats (balance, tx count, etc.).
 */
export async function fetchAddressStats(
  chain: ChainKey,
  address: string = AGENT_ADDRESS,
): Promise<BlockscoutAddressStats> {
  const url = buildUrl(chain, `/addresses/${address.toLowerCase()}`)
  return blockscoutFetch<BlockscoutAddressStats>(url)
}

/**
 * Fetch chain-level stats (/stats).
 */
export async function fetchChainStats(chain: ChainKey): Promise<BlockscoutChainStats> {
  const url = buildUrl(chain, '/stats')
  return blockscoutFetch<BlockscoutChainStats>(url)
}

/**
 * Fetch a single transaction by hash.
 */
export async function fetchTransaction(
  chain: ChainKey,
  txHash: string,
): Promise<BlockscoutTx> {
  const url = buildUrl(chain, `/transactions/${txHash}`)
  return blockscoutFetch<BlockscoutTx>(url)
}

function isCreateInternalTx(itx: BlockscoutInternalTx, address: string): boolean {
  const normalizedAddress = address.toLowerCase()
  const createdContract = itx.created_contract?.hash?.toLowerCase()
  const toAddress = itx.to?.hash?.toLowerCase()

  return (
    itx.type?.toLowerCase().includes('create') ||
    createdContract === normalizedAddress ||
    toAddress === normalizedAddress
  )
}

async function fetchRelatedContractCreationTransactions(
  chain: ChainKey,
  address: string,
  addressStats: BlockscoutAddressStats | null,
  transactions: BlockscoutTx[],
  internalTxs: BlockscoutInternalTx[],
  logs: BlockscoutLog[],
): Promise<BlockscoutTx[]> {
  if (!addressStats?.is_contract || logs.length === 0) return []

  const normalizedAddress = address.toLowerCase()

  // Collect all tx hashes already known from regular + internal txs
  const existingHashes = new Set([
    ...transactions.map((tx) => tx.hash.toLowerCase()),
    ...internalTxs.map((itx) => itx.transaction_hash?.toLowerCase()).filter(Boolean),
  ])

  // Collect unique log-referenced tx hashes not already in our set
  const uniqueLogTxHashes = Array.from(
    new Set(logs.map((log) => log.transaction_hash ?? log.tx_hash).filter(Boolean) as string[])
  ).filter((h) => !existingHashes.has(h.toLowerCase()))

  if (uniqueLogTxHashes.length === 0) return []

  // Determine if a creation tx is expected (no creation tx found yet)
  const hasPrimaryCreationTx =
    transactions.some((tx) => tx.to == null) ||
    internalTxs.some((itx) => isCreateInternalTx(itx, normalizedAddress))

  // Fetch all missing transactions in parallel (at most ~10 at once to stay polite)
  const fetchedTxs = await Promise.allSettled(
    uniqueLogTxHashes.slice(0, 10).map((hash) => fetchTransaction(chain, hash))
  )

  const result: BlockscoutTx[] = []
  for (const settled of fetchedTxs) {
    if (settled.status !== 'fulfilled') continue
    const tx = settled.value

    // Tag the earliest fetched tx as a contract-creation indicator when we
    // haven't found one through the normal channels and this is a contract address.
    const looksLikeCreation =
      !hasPrimaryCreationTx &&
      !tx.to &&
      tx.tx_types?.some((t) => typeof t === 'string' && t.toLowerCase().includes('creat'))

    result.push({
      ...tx,
      ...(looksLikeCreation || (!hasPrimaryCreationTx && result.length === 0)
        ? { related_created_contract: { hash: addressStats.hash ?? address } }
        : {}),
    })
  }

  return result
}

// ─── Aggregate: fetch everything for one chain ──────────────────────────────

async function fetchChainData(chain: ChainKey, address: string = AGENT_ADDRESS): Promise<ChainData> {
  try {
    const [txRes, internalRes, transferRes, logRes, addressRes, statsRes] = await Promise.allSettled([
      fetchTransactions(chain, address),
      fetchInternalTxs(chain, address),
      fetchTokenTransfers(chain, address),
      fetchLogs(chain, address),
      fetchAddressStats(chain, address),
      fetchChainStats(chain),
    ])

    const transactions = txRes.status === 'fulfilled' ? txRes.value.items : []
    const internalTxs = internalRes.status === 'fulfilled' ? internalRes.value.items : []
    const tokenTransfers = transferRes.status === 'fulfilled' ? transferRes.value.items : []
    const logs = logRes.status === 'fulfilled' ? logRes.value.items : []
    const addressStats = addressRes.status === 'fulfilled' ? addressRes.value : null

    const relatedCreationTxs = await fetchRelatedContractCreationTransactions(
      chain,
      address,
      addressStats,
      transactions,
      internalTxs,
      logs,
    ).catch(() => [])

    return {
      chain,
      transactions: [...transactions, ...relatedCreationTxs],
      internalTxs,
      tokenTransfers,
      logs,
      address: addressStats,
      chainStats: statsRes.status === 'fulfilled' ? statsRes.value : null,
      error: null,
    }
  } catch (err) {
    return {
      chain,
      transactions: [],
      internalTxs: [],
      tokenTransfers: [],
      logs: [],
      address: null,
      chainStats: null,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

// ─── Aggregate: all chains in parallel ──────────────────────────────────────

export type AllChainsData = Record<ChainKey, ChainData>

/**
 * Fetch data for all three chains concurrently.
 * Each chain is independent — one failing won't block the others.
 * @param address - Address to track (defaults to Agent Council address)
 */
export async function fetchAllChains(address: string = AGENT_ADDRESS): Promise<AllChainsData> {
  const [lukso, ethereum, base] = await Promise.all([
    fetchChainData('lukso', address),
    fetchChainData('ethereum', address),
    fetchChainData('base', address),
  ])

  return { lukso, ethereum, base }
}

// ─── Token Balance types ─────────────────────────────────────────────────────

/** A single token balance entry from /addresses/{address}/tokens */
export interface BlockscoutTokenBalance {
  token: {
    address?: string | null
    address_hash?: string | null
    name: string | null
    symbol: string | null
    type: string
    decimals: string | null
    icon_url?: string | null
    exchange_rate?: string | null
  }
  token_id?: string | null
  token_instance?: unknown
  value: string
}

export interface BlockscoutTokenBalancesResponse {
  items: BlockscoutTokenBalance[]
  next_page_params: NextPageParams | null
}

/**
 * Fetch ERC-20 / LSP7 / LSP8 token balances held by the given address.
 * Uses the Blockscout v2 /addresses/{address}/tokens endpoint.
 */
export async function fetchTokenBalances(
  chain: ChainKey,
  address: string = AGENT_ADDRESS,
): Promise<BlockscoutTokenBalance[]> {
  const url = buildUrl(chain, `/addresses/${address.toLowerCase()}/tokens`)
  try {
    const res = await blockscoutFetch<BlockscoutTokenBalancesResponse>(url)
    return res.items ?? []
  } catch {
    return []
  }
}
