import { decodeFunctionData, parseAbi, type Hex } from 'viem'
import type { BlockscoutLog } from './blockscout'
import { EVENT_TOPICS, KNOWN_SELECTORS, OPERATION_TYPES } from './eventDecoder'
import type { ExecutionWrapperMetadata, UnwrappedExecution } from '../types'

const EXECUTION_ABI = parseAbi([
  'function execute(uint256 operationType, address target, uint256 value, bytes data)',
  'function executeBatch(uint256[] operationTypes, address[] targets, uint256[] values, bytes[] datas)',
  'function executeRelayCall(bytes signature, uint256 nonce, uint256 validityTimestamps, bytes payload)',
])

function normalizeHex(value: string | null | undefined): Hex | null {
  if (!value) return null
  return (value.startsWith('0x') ? value.toLowerCase() : `0x${value.toLowerCase()}`) as Hex
}

function extractSelector(data: string | null | undefined): string | null {
  const hex = normalizeHex(data)
  if (!hex || hex === '0x' || hex.length < 10) return null
  return hex.slice(0, 10)
}

function resolveSelectorName(selector: string | null): string | null {
  if (!selector) return null
  return KNOWN_SELECTORS[selector.toLowerCase()] ?? null
}

function toDecimalString(value: bigint | number | string): string {
  if (typeof value === 'bigint') return value.toString(10)
  return String(value)
}

function decodeExecutedEventFallback(log: BlockscoutLog): UnwrappedExecution | null {
  const topic0 = log.topics[0]?.toLowerCase()
  if (topic0 !== EVENT_TOPICS.ERC725X_EXECUTED.toLowerCase()) return null

  const data = normalizeHex(log.data) ?? '0x'
  const readWord = (wordIndex: number) => {
    const stripped = data.slice(2)
    const start = wordIndex * 64
    return `0x${(stripped.slice(start, start + 64) || '').padEnd(64, '0')}`
  }
  const wordToAddress = (word: string) => `0x${word.slice(-40).toLowerCase()}`
  const wordToUint = (word: string) => BigInt(word).toString(10)

  const operationType = Number(BigInt(readWord(0)))
  const target = wordToAddress(readWord(1))
  const value = wordToUint(readWord(2))
  const selector = `0x${readWord(3).slice(2, 10).toLowerCase()}`

  return {
    source: 'event',
    target,
    value,
    selector,
    selectorName: resolveSelectorName(selector),
    callData: selector,
    operationType,
    operationName: OPERATION_TYPES[operationType] ?? null,
    wrapper: null,
    wrappers: [],
    batchIndex: null,
    batchCount: null,
  }
}

function buildWrapper(name: string, selector: string, args: Record<string, unknown>, depth: number): ExecutionWrapperMetadata {
  return { name, selector, args, depth }
}

function unwrapRecursive(input: string, wrappers: ExecutionWrapperMetadata[] = []): UnwrappedExecution | null {
  const calldata = normalizeHex(input)
  if (!calldata || calldata === '0x' || calldata.length < 10) return null

  try {
    const decoded = decodeFunctionData({ abi: EXECUTION_ABI, data: calldata })

    if (decoded.functionName === 'execute') {
      const [operationType, target, value, data] = decoded.args
      const innerCallData = normalizeHex(data as string) ?? '0x'
      const wrapper = buildWrapper(
        'execute',
        extractSelector(calldata) ?? '0x44c028fe',
        {
          operationType: Number(operationType as bigint),
          target: String(target),
          value: toDecimalString(value as bigint),
        },
        wrappers.length,
      )

      const nested = unwrapRecursive(innerCallData, [...wrappers, wrapper])
      if (nested) return nested

      const selector = extractSelector(innerCallData)
      return {
        source: 'calldata',
        target: String(target).toLowerCase(),
        value: toDecimalString(value as bigint),
        selector,
        selectorName: resolveSelectorName(selector),
        callData: innerCallData,
        operationType: Number(operationType as bigint),
        operationName: OPERATION_TYPES[Number(operationType as bigint)] ?? null,
        wrapper,
        wrappers: [...wrappers, wrapper],
        batchIndex: null,
        batchCount: null,
      }
    }

    if (decoded.functionName === 'executeBatch') {
      const [operationTypes, targets, values, datas] = decoded.args as [bigint[], string[], bigint[], string[]]
      const batchCount = Math.min(operationTypes.length, targets.length, values.length, datas.length)
      if (batchCount === 0) return null

      const firstCallData = normalizeHex(datas[0]) ?? '0x'
      const wrapper = buildWrapper(
        'executeBatch',
        extractSelector(calldata) ?? '0x31858452',
        { batchCount },
        wrappers.length,
      )

      const nested = unwrapRecursive(firstCallData, [...wrappers, wrapper])
      if (nested) {
        return {
          ...nested,
          batchIndex: nested.batchIndex ?? 0,
          batchCount,
        }
      }

      const selector = extractSelector(firstCallData)
      return {
        source: 'calldata',
        target: String(targets[0]).toLowerCase(),
        value: toDecimalString(values[0]),
        selector,
        selectorName: resolveSelectorName(selector),
        callData: firstCallData,
        operationType: Number(operationTypes[0]),
        operationName: OPERATION_TYPES[Number(operationTypes[0])] ?? null,
        wrapper,
        wrappers: [...wrappers, wrapper],
        batchIndex: 0,
        batchCount,
      }
    }

    if (decoded.functionName === 'executeRelayCall') {
      const [, nonce, validityTimestamps, payload] = decoded.args as [string, bigint, bigint, string]
      const wrapper = buildWrapper(
        'executeRelayCall',
        extractSelector(calldata) ?? '0x4c8a4e74',
        {
          nonce: toDecimalString(nonce),
          validityTimestamps: toDecimalString(validityTimestamps),
        },
        wrappers.length,
      )

      const nested = unwrapRecursive(payload, [...wrappers, wrapper])
      if (nested) return nested

      const selector = extractSelector(payload)
      return {
        source: 'calldata',
        target: null,
        value: null,
        selector,
        selectorName: resolveSelectorName(selector),
        callData: normalizeHex(payload) ?? '0x',
        operationType: null,
        operationName: null,
        wrapper,
        wrappers: [...wrappers, wrapper],
        batchIndex: null,
        batchCount: null,
      }
    }
  } catch {
    return null
  }

  return null
}

export function unwrapExecution(input: string | null | undefined, logs: BlockscoutLog[] = []): UnwrappedExecution | null {
  const decoded = input ? unwrapRecursive(input) : null
  if (decoded) {
    const executedLog = logs.find((log) => log.topics[0]?.toLowerCase() === EVENT_TOPICS.ERC725X_EXECUTED.toLowerCase())
    const fallback = executedLog ? decodeExecutedEventFallback(executedLog) : null
    if (!fallback) return decoded

    return {
      ...decoded,
      target: decoded.target ?? fallback.target,
      value: decoded.value ?? fallback.value,
      selector: decoded.selector ?? fallback.selector,
      selectorName: decoded.selectorName ?? fallback.selectorName,
      operationType: decoded.operationType ?? fallback.operationType,
      operationName: decoded.operationName ?? fallback.operationName,
    }
  }

  for (const log of logs) {
    const fallback = decodeExecutedEventFallback(log)
    if (fallback) return fallback
  }

  return null
}
