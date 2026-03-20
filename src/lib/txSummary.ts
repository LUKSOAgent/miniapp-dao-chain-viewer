import type { Transaction, EventType } from '../types'
import type { ProfileMap } from '../hooks/useAddressProfiles'
import { extractSelector, getDisplayName } from './methodResolver'

/**
 * Truncate an address to 0x1234…abcd format
 */
function shortAddr(addr: string): string {
  if (!addr) return 'unknown'
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

/**
 * Resolve an address to a profile name or truncated address
 */
function resolveName(addr: string | null | undefined, profiles?: ProfileMap): string {
  if (!addr) return 'unknown'
  const profile = profiles?.get(addr.toLowerCase())
  return profile?.name || shortAddr(addr)
}

/**
 * Format a token amount from raw bigint string + decimals
 */
function fmtTokenAmount(amount: string | null, decimals: string | null): string | null {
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
  const fracStr = frac.toString().padStart(dec, '0').slice(0, 4).replace(/0+$/, '')

  if (whole === 0n && fracStr === '') return '< 0.0001'
  if (whole === 0n) return `0.${fracStr}`
  if (fracStr === '') return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fracStr}`
}

/**
 * Format a wei value to human-readable native token amount
 */
function fmtWei(value: string): string | null {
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
  const fracStr = frac.toString().padStart(18, '0').slice(0, 4).replace(/0+$/, '')

  if (whole === 0n && fracStr === '') return '< 0.0001'
  if (whole === 0n) return `0.${fracStr}`
  if (fracStr === '') return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fracStr}`
}

export interface TxSummary {
  /** Human-readable action line, e.g. "Sent 12.5 LYX" */
  action: string
  /** Counterparty display name or address, e.g. "johndoe.up" */
  counterparty: string | null
  /** Direction arrow: '→' for sent/outgoing, '←' for received/incoming */
  directionArrow: '→' | '←' | null
  /** Whether the tracked address is the sender */
  isSent: boolean
}

/**
 * Generate a human-readable one-line summary for a transaction.
 *
 * @param tx - The transaction object
 * @param addressProfiles - Map of address → profile info for name resolution
 * @param trackedAddress - The address being tracked (to determine sent vs received)
 * @param methodLabels - Map of 4-byte selectors → full signatures
 * @param nativeSymbol - The native token symbol for this chain (e.g. "LYX", "ETH")
 */
export function getTransactionSummary(
  tx: Transaction,
  addressProfiles?: ProfileMap,
  trackedAddress?: string,
  methodLabels?: Map<string, string>,
  nativeSymbol: string = 'LYX'
): TxSummary {
  const isSent = trackedAddress
    ? tx.from.toLowerCase() === trackedAddress.toLowerCase()
    : true

  const counterpartyAddr = isSent ? tx.to : tx.from
  const counterparty = counterpartyAddr ? resolveName(counterpartyAddr, addressProfiles) : null
  const directionArrow = counterpartyAddr ? (isSent ? '→' as const : '←' as const) : null

  // Token transfers
  if (tx.tokenTransfer) {
    const amt = fmtTokenAmount(tx.tokenTransfer.amount, tx.tokenTransfer.decimals)
    const symbol = tx.tokenTransfer.tokenSymbol ?? tx.tokenTransfer.tokenName ?? 'tokens'
    if (amt) {
      const verb = isSent ? 'Sent' : 'Received'
      return { action: `${verb} ${amt} ${symbol}`, counterparty, directionArrow, isSent }
    }
    const verb = isSent ? 'Sent' : 'Received'
    return { action: `${verb} ${symbol}`, counterparty, directionArrow, isSent }
  }

  // ERC725Y DataChanged
  if (tx.eventType === 'erc725y-data-changed') {
    return { action: 'Updated profile data', counterparty, directionArrow, isSent }
  }

  // Contract creation
  if (tx.eventType === 'contract-creation' || !tx.to) {
    return { action: 'Deployed new contract', counterparty: null, directionArrow: null, isSent }
  }

  // ERC725X Executed — try to use method label
  if (tx.eventType === 'erc725x-executed') {
    const selector = extractSelector(tx.raw_input) ?? extractSelector(tx.method)
    if (selector && methodLabels) {
      const fullSig = methodLabels.get(selector)
      if (fullSig) {
        const name = getDisplayName(fullSig)
        return { action: `Called ${name}`, counterparty, directionArrow, isSent }
      }
    }
    return { action: 'Executed action', counterparty, directionArrow, isSent }
  }

  // Regular transactions
  const nativeAmt = fmtWei(tx.value)
  if (nativeAmt) {
    const verb = isSent ? 'Sent' : 'Received'
    return { action: `${verb} ${nativeAmt} ${nativeSymbol}`, counterparty, directionArrow, isSent }
  }

  // Regular with no value — just an interaction
  return { action: `Interacted with contract`, counterparty, directionArrow, isSent }
}
