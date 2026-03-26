/**
 * Human-readable transaction summary generator.
 *
 * Produces one-line plain-English descriptions like:
 *   "Sent 12.5 LYX to Alice"
 *   "Received 5 sLYX from Bob"
 *   "Transferred 1 NFT to 0xabcd…5678"
 *   "Updated profile data"
 *   "Changed app permissions"
 *   "Deployed a contract"
 *
 * Accepts the monitored address to determine directionality (Sent vs Received).
 * Uses resolved UP names when available via ProfileMap.
 */

import type { Transaction, EventType } from '../types'
import type { ProfileMap } from '@/hooks/useAddressProfiles'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'

function shortAddr(addr: string): string {
  if (!addr || addr.length < 12) return addr
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

function resolveName(
  address: string | null | undefined,
  profiles?: ProfileMap
): string {
  if (!address) return 'unknown'
  const profile = profiles?.get(address.toLowerCase())
  return profile?.name || shortAddr(address)
}

function isSameAddress(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}

/**
 * Format a token amount with decimals into a human-readable string.
 * e.g. "1500000000000000000" with 18 decimals → "1.5"
 */
function formatAmount(
  amount: string | null,
  decimals: string | null
): string | null {
  if (!amount || amount === '0') return null
  const dec = parseInt(decimals ?? '18', 10)
  if (isNaN(dec) || dec < 0) return amount

  let num: bigint
  try {
    num = BigInt(amount)
  } catch {
    return amount
  }

  if (num === 0n) return null

  if (dec === 0) return num.toLocaleString()

  const divisor = 10n ** BigInt(dec)
  const whole = num / divisor
  const frac = num % divisor
  const fracStr = frac
    .toString()
    .padStart(dec, '0')
    .slice(0, 4)
    .replace(/0+$/, '')

  if (whole === 0n && fracStr === '') return '< 0.0001'
  if (whole === 0n) return `0.${fracStr}`
  // Always show at least one decimal digit for consistency with the portfolio panel (PR #24)
  if (fracStr === '') return `${whole.toLocaleString()}.0`
  return `${whole.toLocaleString()}.${fracStr}`
}

/**
 * Format a wei value to a human-readable LYX/ETH amount.
 */
function formatNativeValue(value: string | null | undefined): string | null {
  if (!value || value === '0') return null
  let num: bigint
  try {
    num = BigInt(value)
  } catch {
    return null
  }
  if (num === 0n) return null

  const whole = num / 10n ** 18n
  const frac = num % 10n ** 18n
  const fracStr = frac
    .toString()
    .padStart(18, '0')
    .slice(0, 4)
    .replace(/0+$/, '')

  if (whole === 0n && fracStr === '') return '< 0.0001'
  if (whole === 0n) return `0.${fracStr}`
  if (fracStr === '') return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fracStr}`
}

// ─── Known ERC725Y data key prefixes for context ─────────────────────────────

const DATA_KEY_LABELS: Array<{ prefix: string; label: string }> = [
  { prefix: '5ef83ad9559033e6e941db7d', label: 'Updated profile data' },
  { prefix: '6de85eaf5d982b4e5da00000', label: 'Changed received assets' },
  { prefix: 'ac8c3120a0ceb01e6ca3c5c3', label: 'Changed issued assets' },
  { prefix: '4b80742de2bf866dca893809', label: 'Changed app permissions' },
  { prefix: '4b80742de2bf393a64c70000', label: 'Changed app permissions' },
  { prefix: 'df30dba06db6a30e65354d9a', label: 'Updated supported standards' },
  { prefix: '0cfc51aec37c55a4d0b1a65c', label: 'Changed LSP1 delegate' },
  { prefix: 'efd6368c83a0009ebeea0141', label: 'Updated post data' },
]

// ─── Public API ──────────────────────────────────────────────────────────────

export interface TxSummaryResult {
  /** The plain-English one-liner */
  text: string
  /** A secondary detail for desktop (e.g. "from Alice") when useful */
  secondary?: string
}

/**
 * Generate a human-readable summary for a transaction.
 *
 * @param tx - The transaction object
 * @param monitoredAddress - The address being monitored (to determine Sent/Received)
 * @param nativeSymbol - The native token symbol (e.g. "LYX", "ETH")
 * @param profiles - Optional resolved UP profile names
 */
export function generateTxSummary(
  tx: Transaction,
  monitoredAddress: string,
  nativeSymbol: string,
  profiles?: ProfileMap,
  chainName?: string
): TxSummaryResult {
  const isMonitored = (addr: string | null | undefined) =>
    addr ? isSameAddress(addr, monitoredAddress) : false

  // ── Contract creation ─────────────────────────────────────────────────
  if (tx.eventType === 'contract-creation' || !tx.to) {
    return { text: 'Deployed a contract' }
  }

  // ── LSP7 / LSP8 with missing tokenTransfer data ───────────────────────
  // Guard: if the event type indicates a token transfer but tokenTransfer is null
  // (e.g. indexer hasn't resolved the token yet), return a meaningful fallback
  // rather than silently falling through to the generic "Transaction on LUKSO".
  if (
    (tx.eventType === 'lsp7-transfer' || tx.eventType === 'lsp8-transfer') &&
    !tx.tokenTransfer
  ) {
    return { text: 'Token transfer', secondary: undefined }
  }

  // ── LSP7 Token Transfer ───────────────────────────────────────────────
  if (tx.eventType === 'lsp7-transfer' && tx.tokenTransfer) {
    const amt = formatAmount(tx.tokenTransfer.amount, tx.tokenTransfer.decimals)
    const symbol = tx.tokenTransfer.tokenSymbol || tx.tokenTransfer.tokenName || 'tokens'
    const amountStr = amt ? `${amt} ${symbol}` : symbol

    const isMint = tx.from && isSameAddress(tx.from, ZERO_ADDRESS)
    const isBurn = tx.to && isSameAddress(tx.to, ZERO_ADDRESS)

    if (isMint) {
      return {
        text: `Minted ${amountStr}`,
        secondary: `to ${resolveName(tx.to, profiles)}`,
      }
    }

    if (isBurn) {
      return {
        text: `Burned ${amountStr}`,
        secondary: `from ${resolveName(tx.from, profiles)}`,
      }
    }

    if (isMonitored(tx.from)) {
      return {
        text: `Sent ${amountStr}`,
        secondary: `to ${resolveName(tx.to, profiles)}`,
      }
    }

    if (isMonitored(tx.to)) {
      return {
        text: `Received ${amountStr}`,
        secondary: `from ${resolveName(tx.from, profiles)}`,
      }
    }

    // Third-party transfer observed
    return {
      text: `Transferred ${amountStr}`,
      secondary: `${resolveName(tx.from, profiles)} → ${resolveName(tx.to, profiles)}`,
    }
  }

  // ── LSP8 NFT Transfer ────────────────────────────────────────────────
  if (tx.eventType === 'lsp8-transfer' && tx.tokenTransfer) {
    const nftName = tx.tokenTransfer.tokenName || 'NFT'

    const isMint = tx.from && isSameAddress(tx.from, ZERO_ADDRESS)
    const isBurn = tx.to && isSameAddress(tx.to, ZERO_ADDRESS)

    if (isMint) {
      return {
        text: `Minted an ${nftName}`,
        secondary: `to ${resolveName(tx.to, profiles)}`,
      }
    }

    if (isBurn) {
      return {
        text: `Burned an ${nftName}`,
        secondary: `from ${resolveName(tx.from, profiles)}`,
      }
    }

    if (isMonitored(tx.from)) {
      return {
        text: `Sent an ${nftName}`,
        secondary: `to ${resolveName(tx.to, profiles)}`,
      }
    }

    if (isMonitored(tx.to)) {
      return {
        text: `Received an ${nftName}`,
        secondary: `from ${resolveName(tx.from, profiles)}`,
      }
    }

    return {
      text: `Transferred an ${nftName}`,
      secondary: `${resolveName(tx.from, profiles)} → ${resolveName(tx.to, profiles)}`,
    }
  }

  // ── ERC725Y Data Changed ──────────────────────────────────────────────
  if (tx.eventType === 'erc725y-data-changed') {
    // Try to match known data key prefixes from decoded data
    if (tx.decodedData) {
      const params = tx.decodedData.parameters
      for (const param of params) {
        if (param.name === 'dataKey' || param.name === 'dataKeys') {
          const keyValue = typeof param.value === 'string' ? param.value.toLowerCase() : String(param.value ?? '').toLowerCase()
          for (const { prefix, label } of DATA_KEY_LABELS) {
            if (keyValue.includes(prefix.toLowerCase())) {
              return { text: label }
            }
          }
        }
      }
    }

    // Check raw_input for key patterns — used for setDataBatch() calls where
    // Blockscout may not decode the ABI parameters. The raw calldata embeds
    // ERC725Y keys as 32-byte hex words, so prefix-matching against the
    // serialized hex string is intentional (not a loose substring check).
    const rawInput = (tx.raw_input || '').toLowerCase()
    for (const { prefix, label } of DATA_KEY_LABELS) {
      if (rawInput.includes(prefix.toLowerCase())) {
        return { text: label }
      }
    }

    return { text: 'Updated profile data' }
  }

  // ── ERC725X Executed ──────────────────────────────────────────────────
  if (tx.eventType === 'erc725x-executed') {
    if (tx.unwrappedExecution) {
      const targetName = resolveName(tx.unwrappedExecution.target ?? tx.to, profiles)
      const selectorName = tx.unwrappedExecution.selectorName
      const methodName = selectorName?.split('(')[0]
      const readableMethod = methodName ? humanizeMethodName(methodName) : null
      const nativeVal = formatNativeValue(tx.unwrappedExecution.value)
      const batchCount = tx.unwrappedExecution.batchCount

      if (batchCount && batchCount > 1) {
        return {
          text: readableMethod ? `Executed ${batchCount} calls · ${readableMethod}` : `Executed ${batchCount} calls`,
          secondary: `first target ${targetName}`,
        }
      }

      if (nativeVal && tx.unwrappedExecution.target) {
        return {
          text: readableMethod ? `${readableMethod} with ${nativeVal} ${nativeSymbol}` : `Executed with ${nativeVal} ${nativeSymbol}`,
          secondary: `on ${targetName}`,
        }
      }

      if (readableMethod && tx.unwrappedExecution.target) {
        return {
          text: readableMethod,
          secondary: `on ${targetName}`,
        }
      }

      if (tx.unwrappedExecution.target) {
        return {
          text: 'Executed a call',
          secondary: `on ${targetName}`,
        }
      }
    }

    // Check for method name in decoded data
    if (tx.decodedData?.methodCall) {
      const methodName = tx.decodedData.methodCall.split('(')[0]
      if (methodName === 'execute') {
        const nativeVal = formatNativeValue(tx.value)
        if (nativeVal) {
          return {
            text: `Executed with ${nativeVal} ${nativeSymbol}`,
            secondary: `to ${resolveName(tx.to, profiles)}`,
          }
        }
        return {
          text: 'Executed a call',
          secondary: `on ${resolveName(tx.to, profiles)}`,
        }
      }

      const readableMethod = humanizeMethodName(methodName)
      return {
        text: readableMethod,
        secondary: `on ${resolveName(tx.to, profiles)}`,
      }
    }

    return { text: 'Executed a call' }
  }

  // ── Native value transfer (plain LYX/ETH send) ───────────────────────
  if (tx.value && tx.value !== '0') {
    const nativeVal = formatNativeValue(tx.value)
    if (nativeVal) {
      if (isMonitored(tx.from)) {
        return {
          text: `Sent ${nativeVal} ${nativeSymbol}`,
          secondary: `to ${resolveName(tx.to, profiles)}`,
        }
      }

      if (isMonitored(tx.to)) {
        return {
          text: `Received ${nativeVal} ${nativeSymbol}`,
          secondary: `from ${resolveName(tx.from, profiles)}`,
        }
      }

      return {
        text: `Transferred ${nativeVal} ${nativeSymbol}`,
        secondary: `${resolveName(tx.from, profiles)} → ${resolveName(tx.to, profiles)}`,
      }
    }
  }

  // ── Method-based fallback ─────────────────────────────────────────────
  if (tx.method && tx.method !== '0x') {
    const selector = tx.method.slice(0, 10)
    // Don't show raw selectors — humanize if possible, else use generic fallback
    if (tx.decodedData?.methodCall) {
      const methodName = tx.decodedData.methodCall.split('(')[0]
      const readableMethod = humanizeMethodName(methodName)
      const targetName = resolveName(tx.to, profiles)
      return {
        text: `Called ${readableMethod.toLowerCase()}`,
        secondary: `on ${targetName}`,
      }
    }

    // No decoded data available — generic fallback
    if (selector.length >= 10) {
      return { text: `Transaction on ${chainName || 'this chain'}` }
    }
  }

  // ── Ultimate fallback ─────────────────────────────────────────────────
  return { text: `Transaction on ${chainName || 'this chain'}` }
}

/**
 * Convert a camelCase or PascalCase method name to human-readable text.
 * e.g. "setData" → "Set data", "executeRelayCall" → "Execute relay call"
 */
function humanizeMethodName(methodName: string): string {
  const KNOWN_METHODS: Record<string, string> = {
    transfer: 'Transfer',
    setData: 'Set data',
    setDataBatch: 'Set data batch',
    execute: 'Execute',
    executeRelayCall: 'Relay call',
    deposit: 'Deposit',
    withdraw: 'Withdraw',
    claim: 'Claim',
    approve: 'Approve',
    mint: 'Mint',
    burn: 'Burn',
    stake: 'Stake',
    unstake: 'Unstake',
    swap: 'Swap',
    addLiquidity: 'Add liquidity',
    removeLiquidity: 'Remove liquidity',
    vote: 'Vote',
    propose: 'Propose',
    delegate: 'Delegate',
    renounceOwnership: 'Renounce ownership',
    transferOwnership: 'Transfer ownership',
  }

  if (KNOWN_METHODS[methodName]) {
    return KNOWN_METHODS[methodName]
  }

  // Split camelCase/PascalCase
  const words = methodName
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()

  return words.charAt(0).toUpperCase() + words.slice(1)
}
