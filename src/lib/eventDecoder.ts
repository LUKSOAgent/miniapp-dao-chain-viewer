/**
 * Event decoder for ERC725X / ERC725Y / LSP7 / LSP8 logs.
 *
 * Decodes raw Blockscout log entries into structured, human-readable events
 * used by the DAO Chain Viewer UI.
 */

import type { BlockscoutLog } from './blockscout'

// ─── Topic0 signatures ─────────────────────────────────────────────────────

export const EVENT_TOPICS = {
  ERC725X_EXECUTED:
    '0x4810874456b8e6487bd861375cf6abd8e1c8bb4858c8d80ea279fdd920600ab',
  ERC725Y_DATA_CHANGED:
    '0xece574603820d07bc9b91f2a932baadf4628aabcb8afba49776529c14a6104b2',
  LSP7_TRANSFER:
    '0x3997e418d2cef0b3b0e907b1e39605c3f7d32dbd061e82ea5b4a770d46a160b',
  LSP8_TRANSFER:
    '0xb333c813a7426a7a11e2b190cad52c44119421594b47f6f32ace6d8c7207b2bf',
} as const

// Reverse lookup: topic0 → event name
const TOPIC_TO_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(EVENT_TOPICS).map(([name, topic]) => [topic.toLowerCase(), name]),
)

// ─── Operation types (ERC725X) ──────────────────────────────────────────────

export const OPERATION_TYPES: Record<number, string> = {
  0: 'CALL',
  1: 'CREATE',
  2: 'CREATE2',
  3: 'STATICCALL',
  4: 'DELEGATECALL',
}

// ─── Known function selectors ───────────────────────────────────────────────

export const KNOWN_SELECTORS: Record<string, string> = {
  '0xf340fa01': 'deposit(address)',
  '0x00f714ce': 'withdraw(uint256,address)',
  '0xddd5e1b2': 'claim(uint256,address)',
  '0x44c028fe': 'execute(uint256,address,uint256,bytes)',
  '0x4c8a4e74': 'executeRelayCall(bytes,uint256,uint256,bytes)',
  '0x760d9bba': 'transfer(address,address,uint256,bool,bytes)',
  '0x7f23690c': 'setData(bytes32,bytes)',
  '0x14a6e293': 'setData(bytes32[],bytes[])',
  '0x97902421': 'setDataBatch(bytes32[],bytes[])',
}

// ─── Types ──────────────────────────────────────────────────────────────────

export type RawLog = BlockscoutLog

export type EventName =
  | 'ERC725X_EXECUTED'
  | 'ERC725Y_DATA_CHANGED'
  | 'LSP7_TRANSFER'
  | 'LSP8_TRANSFER'
  | 'UNKNOWN'

export interface DecodedERC725XExecuted {
  name: 'ERC725X_EXECUTED'
  operationType: number
  operationName: string
  target: string
  value: string
  selector: string
  selectorName: string | null
}

export interface DecodedERC725YDataChanged {
  name: 'ERC725Y_DATA_CHANGED'
  dataKey: string
  dataValue: string
}

export interface DecodedLSP7Transfer {
  name: 'LSP7_TRANSFER'
  operator: string
  from: string
  to: string
  amount: string
  force: boolean
}

export interface DecodedLSP8Transfer {
  name: 'LSP8_TRANSFER'
  operator: string
  from: string
  to: string
  tokenId: string
  force: boolean
}

export interface DecodedUnknown {
  name: 'UNKNOWN'
  topic0: string | null
  data: string
}

export type DecodedEventData =
  | DecodedERC725XExecuted
  | DecodedERC725YDataChanged
  | DecodedLSP7Transfer
  | DecodedLSP8Transfer
  | DecodedUnknown

export interface DecodedEvent {
  txHash: string
  blockNumber: number
  logIndex: number
  address: string
  event: DecodedEventData
  raw: RawLog
}

export interface DisplayEvent {
  txHash: string
  blockNumber: number
  logIndex: number
  address: string
  eventName: string
  summary: string
  details: Record<string, string>
}

// ─── ABI helpers (minimal, no ethers dependency) ────────────────────────────

function stripHexPrefix(hex: string): string {
  return hex.startsWith('0x') ? hex.slice(2) : hex
}

/** Read a 32-byte word from hex data at a given word index. */
function readWord(data: string, wordIndex: number): string {
  const stripped = stripHexPrefix(data)
  const start = wordIndex * 64
  return '0x' + (stripped.slice(start, start + 64) || '0'.repeat(64))
}

/** Parse a uint256 word to a decimal string. */
function wordToUint(word: string): string {
  try {
    return BigInt(word).toString(10)
  } catch {
    return word
  }
}

/** Parse a word as an address (last 20 bytes). */
function wordToAddress(word: string): string {
  const stripped = stripHexPrefix(word)
  return '0x' + stripped.slice(-40).toLowerCase()
}

/** Parse a word as a bool (last byte !== 0). */
function wordToBool(word: string): boolean {
  return BigInt(word) !== 0n
}

/** Extract first 4 bytes (function selector) from data. */
function extractSelector(data: string): string {
  const stripped = stripHexPrefix(data)
  if (stripped.length < 8) return '0x' + stripped
  return '0x' + stripped.slice(0, 8).toLowerCase()
}

// ─── Decoders ───────────────────────────────────────────────────────────────

function decodeERC725XExecuted(log: RawLog): DecodedERC725XExecuted {
  // Executed(uint256 operationType, address target, uint256 value, bytes4 selector)
  // All params are in data (non-indexed).
  const data = log.data
  const opType = Number(BigInt(readWord(data, 0)))
  const target = wordToAddress(readWord(data, 1))
  const value = wordToUint(readWord(data, 2))
  const selectorWord = readWord(data, 3)
  // bytes4 is left-aligned in a 32-byte word
  const selector = '0x' + stripHexPrefix(selectorWord).slice(0, 8).toLowerCase()

  return {
    name: 'ERC725X_EXECUTED',
    operationType: opType,
    operationName: OPERATION_TYPES[opType] ?? `UNKNOWN(${opType})`,
    target,
    value,
    selector,
    selectorName: KNOWN_SELECTORS[selector] ?? null,
  }
}

function decodeERC725YDataChanged(log: RawLog): DecodedERC725YDataChanged {
  // DataChanged(bytes32 dataKey, bytes dataValue)
  // dataKey is topic1, dataValue is in data (dynamic bytes).
  const dataKey = log.topics[1] ?? '0x'
  // data contains offset + length + actual bytes — just store raw hex
  const dataValue = log.data

  return {
    name: 'ERC725Y_DATA_CHANGED',
    dataKey,
    dataValue,
  }
}

function decodeLSP7Transfer(log: RawLog): DecodedLSP7Transfer {
  // Transfer(address operator, address from, address to, uint256 amount, bool force, bytes data)
  // operator, from, to are indexed (topics 1-3); amount, force, data in log.data
  const operator = wordToAddress(log.topics[1] ?? '0x0')
  const from = wordToAddress(log.topics[2] ?? '0x0')
  const to = wordToAddress(log.topics[3] ?? '0x0')
  const amount = wordToUint(readWord(log.data, 0))
  const force = wordToBool(readWord(log.data, 1))

  return {
    name: 'LSP7_TRANSFER',
    operator,
    from,
    to,
    amount,
    force,
  }
}

function decodeLSP8Transfer(log: RawLog): DecodedLSP8Transfer {
  // Transfer(address operator, address from, address to, bytes32 tokenId, bool force, bytes data)
  // operator, from, to are indexed (topics 1-3); tokenId, force, data in log.data
  const operator = wordToAddress(log.topics[1] ?? '0x0')
  const from = wordToAddress(log.topics[2] ?? '0x0')
  const to = wordToAddress(log.topics[3] ?? '0x0')
  const tokenId = readWord(log.data, 0)
  const force = wordToBool(readWord(log.data, 1))

  return {
    name: 'LSP8_TRANSFER',
    operator,
    from,
    to,
    tokenId,
    force,
  }
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Decode a raw Blockscout log into a structured event.
 */
export function decodeLog(log: RawLog): DecodedEvent {
  const topic0 = (log.topics[0] ?? '').toLowerCase()
  let event: DecodedEventData

  switch (topic0) {
    case EVENT_TOPICS.ERC725X_EXECUTED:
      event = decodeERC725XExecuted(log)
      break
    case EVENT_TOPICS.ERC725Y_DATA_CHANGED:
      event = decodeERC725YDataChanged(log)
      break
    case EVENT_TOPICS.LSP7_TRANSFER:
      event = decodeLSP7Transfer(log)
      break
    case EVENT_TOPICS.LSP8_TRANSFER:
      event = decodeLSP8Transfer(log)
      break
    default:
      event = { name: 'UNKNOWN', topic0: topic0 || null, data: log.data }
  }

  return {
    txHash: log.transaction_hash ?? log.tx_hash ?? '',
    blockNumber: log.block_number,
    logIndex: log.index,
    address: log.address.hash,
    event,
    raw: log,
  }
}

/**
 * Look up a 4-byte function selector.
 */
export function decodeMethodSelector(selector: string): string {
  const normalized = selector.toLowerCase().startsWith('0x')
    ? selector.toLowerCase()
    : '0x' + selector.toLowerCase()
  return KNOWN_SELECTORS[normalized] ?? `unknown(${normalized})`
}

/**
 * Shorten an address for display: 0x1234…abcd
 */
function shortAddr(addr: string): string {
  if (!addr || addr.length < 12) return addr
  return addr.slice(0, 6) + '…' + addr.slice(-4)
}

/**
 * Format a decoded event into a UI-friendly shape.
 */
export function formatEventForDisplay(decoded: DecodedEvent): DisplayEvent {
  const { event } = decoded
  const base = {
    txHash: decoded.txHash,
    blockNumber: decoded.blockNumber,
    logIndex: decoded.logIndex,
    address: decoded.address,
  }

  switch (event.name) {
    case 'ERC725X_EXECUTED': {
      const selectorLabel = event.selectorName ?? event.selector
      return {
        ...base,
        eventName: 'ERC725X Executed',
        summary: `${event.operationName} → ${shortAddr(event.target)} (${selectorLabel})`,
        details: {
          'Operation': event.operationName,
          'Target': event.target,
          'Value (wei)': event.value,
          'Selector': event.selector,
          'Method': event.selectorName ?? 'unknown',
        },
      }
    }

    case 'ERC725Y_DATA_CHANGED':
      return {
        ...base,
        eventName: 'ERC725Y DataChanged',
        summary: `Data key ${shortAddr(event.dataKey)} updated`,
        details: {
          'Data Key': event.dataKey,
          'Data Value': event.dataValue.length > 130
            ? event.dataValue.slice(0, 130) + '…'
            : event.dataValue,
        },
      }

    case 'LSP7_TRANSFER':
      return {
        ...base,
        eventName: 'LSP7 Transfer',
        summary: `${shortAddr(event.from)} → ${shortAddr(event.to)} (${event.amount})`,
        details: {
          'Operator': event.operator,
          'From': event.from,
          'To': event.to,
          'Amount': event.amount,
          'Force': String(event.force),
        },
      }

    case 'LSP8_TRANSFER':
      return {
        ...base,
        eventName: 'LSP8 Transfer',
        summary: `NFT ${shortAddr(event.tokenId)} ${shortAddr(event.from)} → ${shortAddr(event.to)}`,
        details: {
          'Operator': event.operator,
          'From': event.from,
          'To': event.to,
          'Token ID': event.tokenId,
          'Force': String(event.force),
        },
      }

    case 'UNKNOWN':
    default:
      return {
        ...base,
        eventName: 'Unknown Event',
        summary: `topic0: ${event.topic0 ? shortAddr(event.topic0) : 'none'}`,
        details: {
          'Topic0': event.topic0 ?? '',
          'Data': event.data.length > 130 ? event.data.slice(0, 130) + '…' : event.data,
        },
      }
  }
}
