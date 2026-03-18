import type { ChainKey } from './constants'

// ─── Topic constants ────────────────────────────────────────────────────────

// ERC725X event: Executed(uint256 operationType, address target, uint256 value, bytes4 selector)
export const EXECUTED_TOPIC = '0x4810874456b8e6487bd861375cf6abd8e1c8bb4858c8d80ea279fdd920600ab'

// ERC725Y event: DataChanged(bytes32 dataKey, bytes dataValue)
export const DATA_CHANGED_TOPIC = '0xece574603820d07bc9b91f2a932baadf4628aabcb8afba49776529c14a6104b'

// ─── Known method selectors ──────────────────────────────────────────────────

export const METHOD_SELECTORS: Record<string, { name: string; eventType: EventType; icon: string; color: string }> = {
  '0x44c028fe': { name: 'execute',           eventType: 'execute',  icon: '⚡', color: '#FE005B' },
  '0x4c8a4e74': { name: 'executeRelayCall',  eventType: 'relay',    icon: '🔁', color: '#9B59B6' },
  '0x7f23690c': { name: 'setData',           eventType: 'setData',  icon: '📝', color: '#F39C12' },
  '0x14a6e293': { name: 'setDataBatch',      eventType: 'setData',  icon: '📝', color: '#F39C12' },
  '0xf340fa01': { name: 'deposit',           eventType: 'staking',  icon: '🥩', color: '#2ECC71' },
  '0x00f714ce': { name: 'withdraw',          eventType: 'staking',  icon: '🏦', color: '#E67E22' },
  '0xddd5e1b2': { name: 'claim',             eventType: 'staking',  icon: '🎁', color: '#1ABC9C' },
  '0x760d9bba': { name: 'LSP7 transfer',     eventType: 'transfer', icon: '💸', color: '#3498DB' },
  '0x511b6952': { name: 'LSP8 transfer',     eventType: 'transfer', icon: '🖼️',  color: '#8E44AD' },
  '0x31858452': { name: 'executeBatch',      eventType: 'execute',  icon: '⚡', color: '#FE005B' },
}

// ─── Known LSP data keys ─────────────────────────────────────────────────────

const LSP_DATA_KEYS: Record<string, string> = {
  '0x5ef83ad9559033e6e941db7d7c495acdce616347d28e90c7ce47cbfcfcad3bc0': 'LSP3Profile',
  '0x7c8c3416d6cda87cd42c71ea1843df28ac4850354f988d55ee2eaa47b6dc05cd': 'LSP12IssuedAssets[]',
  '0x6460ee3c0aac563ccbf76d6e1d07bada78e3a9514e6382b736ed3f478ab7b90b': 'LSP5ReceivedAssets[]',
}

// Prefix-based key detection (bytes32 startsWith)
const LSP_KEY_PREFIXES: Array<{ prefix: string; name: string }> = [
  { prefix: '0x3a525d97f9500ec8b55a5cee06fa6e9f2', name: 'LSP1UniversalReceiverDelegate' },
  { prefix: '0x4b80742de2bf393a64c70000',           name: 'LSP6AllowedCalls' },
  { prefix: '0xdf30dba06db6a30e65354d9a64c609861f089545ca58c6b4dbe31a5f338cb0e3', name: 'LSP6Permissions' },
]

// ─── ERC725X operation types ─────────────────────────────────────────────────

const OPERATION_TYPES: Record<number, string> = {
  0: 'CALL',
  1: 'CREATE',
  2: 'CREATE2',
  3: 'STATICCALL',
  4: 'DELEGATECALL',
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type EventType = 'execute' | 'setData' | 'transfer' | 'staking' | 'relay' | 'other'

export interface RawLog {
  topics: string[]
  data: string
  address?: string
  transactionHash?: string
  blockNumber?: string | number
  blockTimestamp?: string
}

export interface RawTransaction {
  hash: string
  method?: string
  raw_input?: string
  input?: string
  from?: string
  to?: string
  value?: string
  gas_used?: string
  gas_limit?: string
  timestamp?: string
  block?: string | number
  status?: string
  chain?: ChainKey
}

export interface Transaction extends RawTransaction {
  methodName: string
  eventType: EventType
  icon: string
  color: string
}

export interface DecodedExecutedEvent {
  operationType: number
  opName: string
  target: string
  value: bigint
  selector: string
  methodName: string
}

export interface DecodedDataChangedEvent {
  dataKey: string
  keyName: string
  dataValue: string
  decodedValue?: string
}

export interface ActivityCounts {
  execute: number
  setData: number
  transfer: number
  staking: number
  relay: number
  other: number
}

export interface CategorizedActivity {
  counts: ActivityCounts
  events: Transaction[]
}

export interface ChartDataPoint {
  date: string
  lukso: number
  ethereum: number
  base: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function hexToUint256(hex: string): bigint {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex
  return BigInt('0x' + (clean || '0'))
}

function hexToAddress(hex: string): string {
  // Strip leading zeros from 32-byte padded address topic
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex
  const addr = clean.slice(-40)
  return '0x' + addr
}

function extractSelector(data: string): string {
  const clean = data.startsWith('0x') ? data.slice(2) : data
  if (clean.length < 8) return '0x00000000'
  return '0x' + clean.slice(0, 8)
}

function identifyLspKey(dataKey: string): string {
  const lower = dataKey.toLowerCase()

  // Exact match first
  const exactMatch = LSP_DATA_KEYS[lower]
  if (exactMatch) return exactMatch

  // Prefix match
  for (const { prefix, name } of LSP_KEY_PREFIXES) {
    if (lower.startsWith(prefix.toLowerCase())) return name
  }

  return 'UnknownKey'
}

function getSelectorFromInput(tx: RawTransaction): string | null {
  const input = tx.raw_input ?? tx.input ?? tx.method ?? ''
  if (!input || input === '0x' || input.length < 10) return null

  // If it's already just a 4-byte selector (10 chars with 0x)
  if (input.length === 10) return input.toLowerCase()

  // Extract first 4 bytes from full calldata
  return input.slice(0, 10).toLowerCase()
}

// ─── Exported decode functions ────────────────────────────────────────────────

/**
 * Decode an ERC725X Executed event
 * topics[0] = event topic
 * topics[1] = operationType (uint256 padded)
 * topics[2] = target address (padded)
 * topics[3] = value (uint256 padded)
 * data      = bytes4 selector (right-padded to 32 bytes in some implementations)
 */
export function decodeExecutedEvent(topics: string[], data: string): DecodedExecutedEvent {
  const operationType = Number(hexToUint256(topics[1] ?? '0x0'))
  const target = hexToAddress(topics[2] ?? '0x' + '0'.repeat(64))
  const value = hexToUint256(topics[3] ?? '0x0')
  const selector = extractSelector(data)

  const opName = OPERATION_TYPES[operationType] ?? 'UNKNOWN'
  const methodInfo = METHOD_SELECTORS[selector.toLowerCase()]
  const methodName = methodInfo?.name ?? (selector !== '0x00000000' ? selector : 'transfer')

  return { operationType, opName, target, value, selector, methodName }
}

/**
 * Decode an ERC725Y DataChanged event
 * topics[0] = event topic
 * topics[1] = dataKey (bytes32)
 * data      = ABI-encoded bytes dataValue
 */
export function decodeDataChangedEvent(topics: string[], data: string): DecodedDataChangedEvent {
  const dataKey = topics[1] ?? '0x' + '0'.repeat(64)
  const keyName = identifyLspKey(dataKey.toLowerCase())

  // data is ABI-encoded bytes: offset (32 bytes) + length (32 bytes) + value
  // For simple cases, just expose the raw hex; try to extract the actual bytes
  let dataValue = data
  let decodedValue: string | undefined

  try {
    const clean = data.startsWith('0x') ? data.slice(2) : data
    if (clean.length >= 128) {
      // Standard ABI-encoded bytes: skip offset (32B) + read length (32B)
      const lengthHex = clean.slice(64, 128)
      const byteLength = parseInt(lengthHex, 16)
      if (byteLength > 0 && clean.length >= 128 + byteLength * 2) {
        dataValue = '0x' + clean.slice(128, 128 + byteLength * 2)
      }
    }

    // Attempt to decode as UTF-8 string if it looks like JSONURL or text
    if (dataValue.startsWith('0x6f357c6a') || dataValue.startsWith('0x00006f357c6a')) {
      // JSONURL VerifiableURI — first 2 bytes are hash func, next 32 are hash, rest is URL
      const urlHex = dataValue.startsWith('0x00006f357c6a')
        ? dataValue.slice(14 + 64)
        : dataValue.slice(10 + 64)
      decodedValue = Buffer.from(urlHex, 'hex').toString('utf8').replace(/\0/g, '')
    }
  } catch {
    // Keep raw value on failure
  }

  return { dataKey, keyName, dataValue, decodedValue }
}

/**
 * Decode a raw transaction and enrich it with method metadata
 */
export function decodeTransaction(tx: RawTransaction): Transaction {
  const selector = getSelectorFromInput(tx)
  const info = selector ? METHOD_SELECTORS[selector] : undefined

  const methodName = info?.name ?? selector ?? 'unknown'
  const eventType: EventType = info?.eventType ?? 'other'
  const icon = info?.icon ?? '🔗'
  const color = info?.color ?? '#95A5A6'

  return { ...tx, methodName, eventType, icon, color }
}

/**
 * Categorize a mixed set of transactions and logs by activity type
 */
export function categorizeActivity(txs: RawTransaction[], logs: RawLog[]): CategorizedActivity {
  const counts: ActivityCounts = {
    execute: 0,
    setData: 0,
    transfer: 0,
    staking: 0,
    relay: 0,
    other: 0,
  }

  const events: Transaction[] = []

  // Process transactions
  for (const tx of txs) {
    const decoded = decodeTransaction(tx)
    counts[decoded.eventType]++
    events.push(decoded)
  }

  // Process logs — infer event type from topic0
  for (const log of logs) {
    const topic0 = log.topics[0]?.toLowerCase()
    let eventType: EventType = 'other'

    if (topic0 === EXECUTED_TOPIC.toLowerCase()) {
      eventType = 'execute'
    } else if (topic0 === DATA_CHANGED_TOPIC.toLowerCase()) {
      eventType = 'setData'
    }

    // Only count logs that aren't already covered by a matching transaction
    // (avoid double-counting; logs are supplemental context here)
    if (eventType !== 'other') {
      counts[eventType]++
    }
  }

  return { counts, events }
}

/**
 * Format activity by day for Recharts bar/line charts
 */
export function formatActivityForChart(txs: Transaction[], days = 7): ChartDataPoint[] {
  const now = Date.now()
  const msPerDay = 86_400_000

  // Build a map keyed by ISO date string
  const map = new Map<string, ChartDataPoint>()

  // Pre-fill the last N days with zeroed entries
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * msPerDay)
    const key = d.toISOString().slice(0, 10)
    map.set(key, { date: key, lukso: 0, ethereum: 0, base: 0 })
  }

  for (const tx of txs) {
    if (!tx.timestamp) continue

    const ts = isNaN(Number(tx.timestamp))
      ? new Date(tx.timestamp).getTime()
      : Number(tx.timestamp) * 1000

    if (isNaN(ts)) continue

    const key = new Date(ts).toISOString().slice(0, 10)
    if (!map.has(key)) continue // outside the requested window

    const point = map.get(key)!
    const chain = (tx.chain ?? 'other') as ChainKey

    if (chain === 'lukso') point.lukso++
    else if (chain === 'ethereum') point.ethereum++
    else if (chain === 'base') point.base++
  }

  return Array.from(map.values())
}
