/**
 * Envio LSP4 token metadata fetcher for LUKSO.
 *
 * Queries the Envio indexer's Asset table for on-chain LSP4 metadata
 * (name, symbol, icon) — much more complete than Blockscout for LUKSO tokens.
 *
 * Uses a simple in-memory cache with TTL to avoid hammering the indexer.
 */

const ENVIO_ENDPOINT = 'https://envio.lukso-mainnet.universal.tech/v1/graphql'
const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes
const FETCH_TIMEOUT_MS = 8_000

// ─── Types ──────────────────────────────────────────────────────────────────

export interface EnvioTokenMeta {
  name: string | null
  symbol: string | null
  iconUrl: string | null
  tokenType: number | null
}

interface CacheEntry {
  data: EnvioTokenMeta | null
  fetchedAt: number
}

// ─── Cache ──────────────────────────────────────────────────────────────────

const tokenMetaCache = new Map<string, CacheEntry>()

function getCached(address: string): EnvioTokenMeta | null | undefined {
  const entry = tokenMetaCache.get(address)
  if (!entry) return undefined          // not cached
  if (Date.now() - entry.fetchedAt > CACHE_TTL_MS) {
    tokenMetaCache.delete(address)
    return undefined                     // expired
  }
  return entry.data                      // null = "queried but nothing found"
}

function setCache(address: string, data: EnvioTokenMeta | null): void {
  tokenMetaCache.set(address, { data, fetchedAt: Date.now() })
}

// ─── IPFS helper ────────────────────────────────────────────────────────────

/**
 * Resolve an IPFS URI to an HTTP gateway URL.
 * Passes through non-IPFS URLs unchanged.
 */
export function resolveIpfsUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith('ipfs://')) {
    const cid = url.slice(7)
    return `https://api.universalprofile.cloud/ipfs/${cid}`
  }
  return url
}

// ─── GraphQL query ──────────────────────────────────────────────────────────

const ASSET_METADATA_QUERY = `
  query AssetMetadata($ids: [String!]!) {
    Asset(where: { id: { _in: $ids } }) {
      id
      lsp4TokenName
      lsp4TokenSymbol
      lsp4TokenType
      icons(limit: 1) {
        url
      }
    }
  }
`

interface EnvioAssetResult {
  id: string
  lsp4TokenName: string | null
  lsp4TokenSymbol: string | null
  lsp4TokenType: number | null
  icons: Array<{ url: string }> | null
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Fetch LSP4 metadata for one token contract from Envio.
 * Returns null if the token isn't indexed or Envio is unreachable.
 */
export async function fetchEnvioTokenMeta(contractAddress: string): Promise<EnvioTokenMeta | null> {
  const results = await fetchEnvioTokenMetaBatch([contractAddress])
  return results.get(contractAddress.toLowerCase()) ?? null
}

/**
 * Batch-fetch LSP4 metadata for multiple token contracts.
 * Returns a Map keyed by lowercase contract address.
 * Uncached addresses are fetched in one GraphQL query.
 */
export async function fetchEnvioTokenMetaBatch(
  contractAddresses: string[],
): Promise<Map<string, EnvioTokenMeta | null>> {
  const result = new Map<string, EnvioTokenMeta | null>()
  const toFetch: string[] = []

  // Check cache first
  for (const addr of contractAddresses) {
    const lower = addr.toLowerCase()
    const cached = getCached(lower)
    if (cached !== undefined) {
      result.set(lower, cached)
    } else {
      toFetch.push(lower)
    }
  }

  if (toFetch.length === 0) return result

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

    const res = await fetch(ENVIO_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: ASSET_METADATA_QUERY,
        variables: { ids: toFetch },
      }),
      signal: controller.signal,
    })

    clearTimeout(timer)

    if (!res.ok) {
      // Cache misses as null so we don't retry immediately
      for (const addr of toFetch) setCache(addr, null)
      return result
    }

    const json = await res.json() as { data?: { Asset?: EnvioAssetResult[] } }
    const assets = json.data?.Asset ?? []

    // Index results by id
    const assetMap = new Map<string, EnvioAssetResult>()
    for (const asset of assets) {
      assetMap.set(asset.id.toLowerCase(), asset)
    }

    // Populate results and cache
    for (const addr of toFetch) {
      const asset = assetMap.get(addr)
      if (asset) {
        const meta: EnvioTokenMeta = {
          name: asset.lsp4TokenName || null,
          symbol: asset.lsp4TokenSymbol || null,
          iconUrl: resolveIpfsUrl(asset.icons?.[0]?.url) ?? null,
          tokenType: asset.lsp4TokenType ?? null,
        }
        setCache(addr, meta)
        result.set(addr, meta)
      } else {
        setCache(addr, null)
        result.set(addr, null)
      }
    }
  } catch {
    // Network error — cache misses as null (short-circuit retries)
    for (const addr of toFetch) setCache(addr, null)
  }

  return result
}
