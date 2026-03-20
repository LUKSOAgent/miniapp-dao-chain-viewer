'use client'

import { useState, useMemo, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronDown,
  ExternalLink,
  ArrowRight,
  Loader2,
  Copy,
  Check,
  Zap,
  Database,
  Gem,
  Circle,
  FileCode,
  Filter,
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey, Transaction, EventType } from '../types'
import { EventBadge } from './EventBadge'
import { SkeletonRow } from './SkeletonCard'
import { AddressChip } from './AddressChip'
import { DecodePanel } from './DecodePanel'
import { useAddressProfiles, ProfileMap } from '@/hooks/useAddressProfiles'
import { useAddressReputation, ReputationMap } from '@/hooks/useAddressReputation'
import { AddressWithProfile } from './AddressWithProfile'
import { FilterBar, TxFilter, DEFAULT_FILTER, applyFilter } from './FilterBar'
import { TransactionSearch, applyTextSearch } from './TransactionSearch'
import { useMethodLabels } from '../hooks/useMethodLabels'
import { useTokenPrices } from '../hooks/useTokenPrices'
import { extractSelector, getDisplayName } from '../lib/methodResolver'
import { getTransactionSummary } from '../lib/txSummary'

// ── Helpers ──────────────────────────────────────────────────────────────────

function truncateHash(hash: string): string {
  if (!hash) return 'Unknown tx'
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`
}

function formatValue(value: string): string {
  if (!value || value === '0') return '0'

  let num: bigint
  try {
    num = BigInt(value)
  } catch {
    return value
  }
  const whole = num / 10n ** 18n
  const frac = num % 10n ** 18n
  const fracStr = frac.toString().padStart(18, '0').slice(0, 4)
  if (whole === 0n && frac === 0n) return '0'
  if (whole === 0n) return `0.${fracStr}`
  return `${whole.toLocaleString()}.${fracStr}`
}

/** Convert a wei string to a floating-point number for USD math */
function weiToFloat(value: string): number {
  if (!value || value === '0') return 0
  try {
    const num = BigInt(value)
    if (num === 0n) return 0
    const whole = Number(num / 10n ** 18n)
    const frac = Number(num % 10n ** 18n) / 1e18
    return whole + frac
  } catch {
    return 0
  }
}

/** Format USD value with 2 decimal places */
function formatUsd(usd: number): string {
  if (usd < 0.01) return '< $0.01'
  return `$${usd.toFixed(2)}`
}

function formatTokenAmount(amount: string | null, decimals: string | null): string | null {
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

  // Zero-decimal tokens: return raw integer directly
  if (dec === 0) return num.toLocaleString()

  const divisor = 10n ** BigInt(dec)
  const whole = num / divisor
  const frac = num % divisor
  const fracStr = frac.toString().padStart(dec, '0').slice(0, 4).replace(/0+$/, '')

  // Non-zero amount but rounds to nothing displayable — show minimum indicator
  if (whole === 0n && fracStr === '') return '< 0.0001'
  if (whole === 0n) return `0.${fracStr}`
  if (whole === 0n) return `0.${fracStr}`
  if (fracStr === '') return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fracStr}`
}

// ── Group config ─────────────────────────────────────────────────────────────

interface TxGroup {
  key: string
  label: string
  subtitle: string
  icon: typeof Zap
  color: string
  gradient: string
  eventTypes: EventType[]
}

const TX_GROUPS: TxGroup[] = [
  {
    key: 'executed',
    label: 'Actions',
    subtitle: 'Smart contract calls',
    icon: Zap,
    color: 'text-orange-400',
    gradient: 'from-orange-500/10 to-amber-500/5',
    eventTypes: ['erc725x-executed'],
  },
  {
    key: 'data-changed',
    label: 'Profile Updates',
    subtitle: 'Settings & data changes',
    icon: Database,
    color: 'text-blue-400',
    gradient: 'from-blue-500/10 to-cyan-500/5',
    eventTypes: ['erc725y-data-changed'],
  },
  {
    key: 'transfers',
    label: 'Token Transfers',
    subtitle: 'Token sends & receives',
    icon: ArrowRight,
    color: 'text-emerald-400',
    gradient: 'from-emerald-500/10 to-green-500/5',
    eventTypes: ['lsp7-transfer', 'lsp8-transfer'],
  },
  {
    key: 'contract-creation',
    label: 'New Contracts',
    subtitle: 'Deployed smart contracts',
    icon: FileCode,
    color: 'text-pink-400',
    gradient: 'from-pink-500/10 to-rose-500/5',
    eventTypes: ['contract-creation'],
  },
  {
    key: 'regular',
    label: 'Transfers',
    subtitle: 'Native token sends',
    icon: Circle,
    color: 'text-gray-400',
    gradient: 'from-gray-500/10 to-gray-400/5',
    eventTypes: ['unknown'],
  },
]

// ── Animated Empty State SVG ────────────────────────────────────────────────

function EmptyStateSVG() {
  return (
    <svg
      width="160"
      height="140"
      viewBox="0 0 160 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto"
    >
      {/* Document / inbox */}
      <motion.rect
        x="40" y="30" width="80" height="90" rx="8"
        fill="currentColor"
        className="text-gray-100 dark:text-dark-border/50"
        initial={{ y: 35 }}
        animate={{ y: 30 }}
        transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
      />
      <motion.rect
        x="52" y="50" width="56" height="4" rx="2"
        fill="currentColor"
        className="text-gray-200 dark:text-dark-border"
        initial={{ opacity: 0.4 }}
        animate={{ opacity: 0.8 }}
        transition={{ duration: 1.5, repeat: Infinity, repeatType: 'reverse', delay: 0 }}
      />
      <motion.rect
        x="52" y="62" width="40" height="4" rx="2"
        fill="currentColor"
        className="text-gray-200 dark:text-dark-border"
        initial={{ opacity: 0.4 }}
        animate={{ opacity: 0.8 }}
        transition={{ duration: 1.5, repeat: Infinity, repeatType: 'reverse', delay: 0.3 }}
      />
      <motion.rect
        x="52" y="74" width="48" height="4" rx="2"
        fill="currentColor"
        className="text-gray-200 dark:text-dark-border"
        initial={{ opacity: 0.4 }}
        animate={{ opacity: 0.8 }}
        transition={{ duration: 1.5, repeat: Infinity, repeatType: 'reverse', delay: 0.6 }}
      />
      {/* Floating circle */}
      <motion.circle
        cx="112" cy="38" r="12"
        fill="currentColor"
        className="text-gray-200 dark:text-dark-border/60"
        initial={{ y: 0, scale: 0.9 }}
        animate={{ y: -6, scale: 1.1 }}
        transition={{ duration: 2.5, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
      />
      <motion.path
        d="M108 38L111 41L117 35"
        stroke="currentColor"
        className="text-gray-400 dark:text-gray-500"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      />
    </svg>
  )
}

// ── Copy Hash Button ────────────────────────────────────────────────────────

function CopyHashButton({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(hash)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = hash
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [hash])

  return (
    <button
      onClick={handleCopy}
      className="ml-1 opacity-0 transition-opacity group-hover:opacity-100"
      title={copied ? 'Copied!' : 'Copy tx hash'}
    >
      {copied ? (
        <Check className="inline h-3 w-3 text-emerald-400" />
      ) : (
        <Copy className="inline h-3 w-3 text-muted-foreground" />
      )}
    </button>
  )
}

// ── Method Badge ─────────────────────────────────────────────────────────────

interface MethodBadgeProps {
  tx: Transaction
  methodLabels: Map<string, string>
}

function MethodBadge({ tx, methodLabels }: MethodBadgeProps) {
  const selector = extractSelector(tx.raw_input) ?? extractSelector(tx.method)
  if (!selector) return null

  const fullSig = methodLabels.get(selector)
  const displayName = fullSig ? getDisplayName(fullSig) : selector
  const tooltip = fullSig ?? selector

  return (
    <span
      title={tooltip}
      className="inline-flex items-center rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-medium text-violet-700 dark:bg-violet-900/30 dark:text-violet-300 cursor-default"
    >
      {displayName}
    </span>
  )
}

// ── Page size ────────────────────────────────────────────────────────────────
const PAGE_SIZE = 5

// ── Transaction Row ─────────────────────────────────────────────────────────

interface TxRowProps {
  tx: Transaction
  chainKey: ChainKey
  index: number
  onSelect: (tx: Transaction) => void
  addressProfiles?: ProfileMap
  reputationMap?: ReputationMap
  methodLabels: Map<string, string>
  nativePrice: number
  trackedAddress?: string
}

function TransactionRow({ tx, chainKey, index, onSelect, addressProfiles, reputationMap, methodLabels, nativePrice, trackedAddress }: TxRowProps) {
  const [expanded, setExpanded] = useState(false)
  const effectiveChainKey = (tx.chainKey ?? chainKey) as ChainKey
  const chain = CHAINS[effectiveChainKey]
  const txUrl = `${chain.explorerUrl}/tx/${tx.hash}`

  // UP-to-UP: highlight rows where both from and to have resolved UP profiles
  const fromProfile = addressProfiles?.get(tx.from?.toLowerCase())
  const toProfile = tx.to ? addressProfiles?.get(tx.to.toLowerCase()) : undefined
  const isUpToUp = !!(fromProfile?.name && toProfile?.name)

  const txDate = tx.timestamp ? new Date(tx.timestamp) : null
  const hasValidDate = txDate !== null && !Number.isNaN(txDate.getTime())
  const relativeTime = hasValidDate
    ? formatDistanceToNow(txDate!, { addSuffix: true })
    : tx.timestamp === null ? 'pending' : 'Unknown time'
  const fullDate = hasValidDate ? format(txDate!, 'yyyy-MM-dd HH:mm:ss') : tx.timestamp === null ? 'Pending' : 'Unknown time'
  const displayValue = formatValue(tx.value)

  // USD value for native transfers
  const isNativeTransfer = !tx.tokenTransfer && tx.value && tx.value !== '0'
  const usdValue = isNativeTransfer && nativePrice > 0
    ? formatUsd(weiToFloat(tx.value) * nativePrice)
    : null

  // Human-readable summary
  const summary = getTransactionSummary(tx, addressProfiles, trackedAddress, methodLabels, chain.nativeSymbol)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.3) }}
    >
      {/* Main row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          'group flex w-full items-center gap-2 rounded-lg border px-3 py-3 text-left transition-all sm:gap-3 sm:px-4',
          'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50 hover:shadow-sm',
          'dark:border-dark-border/50 dark:bg-dark-card/50 dark:hover:border-dark-border dark:hover:bg-dark-card dark:hover:shadow-md dark:hover:shadow-white/[0.02]',
          expanded && 'border-gray-200 bg-gray-50 dark:border-dark-border dark:bg-dark-card',
          isUpToUp && 'border-l-2 border-l-[#FE005B] bg-pink-50/30 dark:bg-pink-950/10 dark:border-l-[#FE005B]'
        )}
      >
        {/* Chain badge (shown in "All Chains" unified view) */}
        {tx.chainKey && (
          <span
            className="inline-flex h-5 items-center rounded px-1.5 text-[10px] font-bold uppercase leading-none text-white flex-shrink-0"
            style={{ backgroundColor: CHAINS[tx.chainKey].color }}
            title={CHAINS[tx.chainKey].name}
          >
            {CHAINS[tx.chainKey].name.slice(0, 3)}
          </span>
        )}

        {/* UP↔UP badge */}
        {isUpToUp && (
          <span
            className="hidden sm:inline-flex h-5 items-center rounded px-1.5 text-[10px] font-bold leading-none flex-shrink-0"
            style={{ backgroundColor: '#FE005B', color: '#fff' }}
            title="Both addresses have Universal Profiles"
          >
            UP↔UP
          </span>
        )}

        {/* Event icon */}
        <EventBadge eventType={tx.eventType} iconOnly />

        {/* ── MOBILE LAYOUT: Summary-first ── */}
        <div className="min-w-0 flex-1 lg:hidden">
          {/* Primary line: action summary + timestamp */}
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-foreground truncate">
              {summary.action}
            </span>
            <span
              className="flex-shrink-0 text-[11px] text-muted-foreground whitespace-nowrap"
              title={fullDate}
            >
              {relativeTime}
            </span>
          </div>
          {/* Secondary line: counterparty */}
          {summary.counterparty && (
            <div className="mt-0.5 text-xs text-muted-foreground truncate">
              <span className="text-muted-foreground/60">{summary.directionArrow}</span>{' '}
              {summary.counterparty}
            </div>
          )}
          {/* Tertiary line: tx hash as tiny link */}
          <div className="mt-0.5 flex items-center gap-1">
            <a
              href={txUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-mono text-[10px] text-muted-foreground/50 transition-colors hover:text-foreground/70"
            >
              {truncateHash(tx.hash)}
              <ExternalLink className="ml-0.5 inline h-2.5 w-2.5" />
            </a>
            <CopyHashButton hash={tx.hash} />
          </div>
        </div>

        {/* ── DESKTOP LAYOUT: Original columnar with summary added ── */}
        {/* Summary text (desktop) */}
        <div className="hidden lg:flex min-w-0 flex-shrink-0 items-center">
          <span className="text-sm font-semibold text-foreground truncate max-w-[200px]" title={summary.action}>
            {summary.action}
          </span>
        </div>

        {/* Tx hash + copy button (desktop) */}
        <div className="hidden lg:flex min-w-0 flex-shrink-0 items-center">
          <a
            href={txUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="font-mono text-xs text-foreground/70 transition-colors hover:text-foreground"
          >
            {truncateHash(tx.hash)}
            <ExternalLink className="ml-1 inline h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" />
          </a>
          <CopyHashButton hash={tx.hash} />
        </div>

        {/* From → To (desktop only) */}
        <div className="hidden min-w-0 flex-1 items-center gap-1 lg:flex">
          <AddressWithProfile
            address={tx.from}
            profile={addressProfiles?.get(tx.from.toLowerCase())}
            reputation={reputationMap?.get(tx.from.toLowerCase())}
            explorerBase={chain.explorerUrl}
          />
          <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />
          {tx.to ? (
            <AddressWithProfile
              address={tx.to}
              profile={addressProfiles?.get(tx.to.toLowerCase())}
              reputation={reputationMap?.get(tx.to.toLowerCase())}
              explorerBase={chain.explorerUrl}
            />
          ) : (
            <span className="text-xs italic text-muted-foreground">Contract Create</span>
          )}
        </div>

        {/* Method / Event badge + method label + token transfer amount (desktop) */}
        <div className="hidden flex-shrink-0 items-center gap-1.5 lg:flex">
          <EventBadge eventType={tx.eventType} />
          <MethodBadge tx={tx} methodLabels={methodLabels} />
          {tx.tokenTransfer && (() => {
            const formattedAmount = formatTokenAmount(tx.tokenTransfer.amount, tx.tokenTransfer.decimals)
            if (!formattedAmount) return null
            return (
              <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {formattedAmount} {tx.tokenTransfer.tokenSymbol ?? ''}
              </span>
            )
          })()}
        </div>

        {/* Value + USD (desktop) */}
        {displayValue !== '0' && !tx.tokenTransfer && (
          <span className="hidden flex-shrink-0 items-center gap-1 font-mono text-xs text-foreground/70 lg:flex">
            {displayValue}
            {usdValue && (
              <span className="text-muted-foreground/60">({usdValue})</span>
            )}
          </span>
        )}

        {/* Timestamp (desktop only — mobile has it in the summary block) */}
        <span
          className="hidden lg:block flex-shrink-0 text-right text-xs text-muted-foreground"
          title={fullDate}
        >
          {relativeTime}
        </span>

        {/* Expand chevron */}
        <ChevronDown
          className={cn(
            'h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform',
            expanded && 'rotate-180'
          )}
        />
      </button>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mx-2 mb-2 rounded-b-lg border border-t-0 border-gray-100 bg-gray-50/50 p-4 dark:border-dark-border/50 dark:bg-dark-bg/50">
              {/* Human-readable summary header */}
              <div className="mb-3 pb-3 border-b border-gray-200 dark:border-dark-border">
                <p className="text-sm font-semibold text-foreground">{summary.action}</p>
                {summary.counterparty && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {summary.directionArrow} {summary.counterparty}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                {/* Full hash */}
                <div>
                  <span className="font-medium text-muted-foreground">Transaction Hash</span>
                  <p className="mt-0.5 break-all font-mono text-foreground">{tx.hash}</p>
                </div>

                {/* Block */}
                <div>
                  <span className="font-medium text-muted-foreground">Block</span>
                  <p className="mt-0.5 font-mono text-foreground">
                    {(() => {
                        const n = Number(tx.blockNumber)
                        return tx.blockNumber != null && !isNaN(n) && n !== 0
                          ? n.toLocaleString()
                          : tx.blockNumber != null
                            ? String(tx.blockNumber)
                            : '—'
                      })()}
                  </p>
                </div>

                {/* From */}
                <div>
                  <span className="font-medium text-muted-foreground">From</span>
                  <div className="mt-0.5">
                    <AddressWithProfile
                      address={tx.from}
                      profile={addressProfiles?.get(tx.from.toLowerCase())}
                      reputation={reputationMap?.get(tx.from.toLowerCase())}
                      explorerBase={chain.explorerUrl}
                    />
                  </div>
                </div>

                {/* To */}
                <div>
                  <span className="font-medium text-muted-foreground">To</span>
                  <div className="mt-0.5">
                    {tx.to ? (
                      <AddressWithProfile
                        address={tx.to}
                        profile={addressProfiles?.get(tx.to.toLowerCase())}
                        reputation={reputationMap?.get(tx.to.toLowerCase())}
                        explorerBase={chain.explorerUrl}
                      />
                    ) : (
                      <span className="italic text-muted-foreground">Contract Creation</span>
                    )}
                  </div>
                </div>

                {/* Value + USD */}
                <div>
                  <span className="font-medium text-muted-foreground">Value</span>
                  <p className="mt-0.5 font-mono text-foreground">
                    {displayValue}
                    {usdValue && (
                      <span className="ml-1.5 text-muted-foreground/70">({usdValue})</span>
                    )}
                  </p>
                </div>

                {/* Status */}
                <div>
                  <span className="font-medium text-muted-foreground">Status</span>
                  <p className="mt-0.5">
                    {tx.status === 'ok' ? (
                      <span className="text-emerald-500">✓ Success</span>
                    ) : tx.status === 'error' ? (
                      <span className="text-red-500">✗ Failed</span>
                    ) : (
                      <span className="text-muted-foreground">{tx.status ?? '—'}</span>
                    )}
                  </p>
                </div>

                {/* Timestamp */}
                <div>
                  <span className="font-medium text-muted-foreground">Timestamp</span>
                  <p className="mt-0.5 text-foreground">{fullDate}</p>
                </div>

                {/* Method */}
                {tx.method && (
                  <div>
                    <span className="font-medium text-muted-foreground">Method</span>
                    <div className="mt-0.5 flex items-center gap-2">
                      <p className="font-mono text-foreground">{tx.method}</p>
                      <MethodBadge tx={tx} methodLabels={methodLabels} />
                    </div>
                  </div>
                )}

                {/* Token transfer info */}
                {tx.tokenTransfer && (
                  <div className="sm:col-span-2">
                    <span className="font-medium text-muted-foreground">Token Transfer</span>
                    <p className="mt-0.5 text-foreground">
                      {(() => {
                        const formattedAmount = formatTokenAmount(tx.tokenTransfer!.amount, tx.tokenTransfer!.decimals)
                        return formattedAmount ? `${formattedAmount} ` : ''
                      })()}
                      {tx.tokenTransfer.tokenName ?? 'Unknown Token'}{' '}
                      ({tx.tokenTransfer.tokenSymbol ?? '???'}) —{' '}
                      {tx.tokenTransfer.tokenType}
                    </p>
                  </div>
                )}

                {/* Decoded parameters */}
                {tx.decodedData && (
                  <div className="sm:col-span-2">
                    <span className="font-medium text-muted-foreground">Decoded Call</span>
                    <p className="mt-0.5 font-mono text-foreground">
                      {tx.decodedData.methodCall}
                    </p>
                    {tx.decodedData.parameters.length > 0 && (
                      <div className="mt-2 space-y-1 rounded border border-gray-200 bg-white p-2 dark:border-dark-border dark:bg-dark-card">
                        {tx.decodedData.parameters.map((p, i) => (
                          <div key={i} className="flex gap-2">
                            <span className="font-medium text-muted-foreground">
                              {p.name}
                            </span>
                            <span className="text-foreground/60">({p.type})</span>
                            <span className="break-all font-mono text-foreground">
                              {p.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer actions */}
              <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3 dark:border-dark-border">
                <a
                  href={txUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:opacity-80"
                  style={{ color: chain.color }}
                >
                  View on {chain.name} Explorer
                  <ExternalLink className="h-3 w-3" />
                </a>

                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelect(tx)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-foreground transition-all hover:bg-gray-50 dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border"
                >
                  Full Decode →
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── Collapsible Group Section ───────────────────────────────────────────────

interface GroupSectionProps {
  group: TxGroup
  transactions: Transaction[]
  chainKey: ChainKey
  onSelectTx: (tx: Transaction) => void
  defaultOpen?: boolean
  addressProfiles?: ProfileMap
  reputationMap?: ReputationMap
  methodLabels: Map<string, string>
  nativePrice: number
  trackedAddress?: string
}

function GroupSection({ group, transactions, chainKey, onSelectTx, defaultOpen = true, addressProfiles, reputationMap, methodLabels, nativePrice, trackedAddress }: GroupSectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const Icon = group.icon

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [transactions])

  const visibleTxs = useMemo(
    () => transactions.slice(0, visibleCount),
    [transactions, visibleCount]
  )
  const hasMore = visibleCount < transactions.length
  const canShowLess = transactions.length > PAGE_SIZE && visibleCount > PAGE_SIZE

  if (transactions.length === 0) return null

  return (
    <div className="space-y-1.5">
      {/* Group header */}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'flex w-full items-center gap-2 rounded-lg bg-gradient-to-r px-3 py-2.5 text-left transition-all hover:opacity-90',
          group.gradient
        )}
      >
        <Icon className={cn('h-4 w-4', group.color)} />
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
          <span className={cn('text-sm font-semibold', group.color)}>
            {group.label}
          </span>
          <span className="text-[11px] text-muted-foreground/70 hidden sm:inline">
            {group.subtitle}
          </span>
        </div>
        <span className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-bold text-gray-600 dark:bg-white/10 dark:text-gray-300">
          {transactions.length}
        </span>
        <ChevronDown
          className={cn(
            'ml-auto h-4 w-4 text-muted-foreground transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>

      {/* Group content */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="space-y-1.5 pl-2">
              <AnimatePresence mode="popLayout">
                {visibleTxs.map((tx, i) => (
                  <TransactionRow
                    key={tx.hash}
                    tx={tx}
                    chainKey={chainKey}
                    index={i}
                    onSelect={onSelectTx}
                    addressProfiles={addressProfiles}
                    reputationMap={reputationMap}
                    methodLabels={methodLabels}
                    nativePrice={nativePrice}
                    trackedAddress={trackedAddress}
                  />
                ))}
              </AnimatePresence>

              {(hasMore || canShowLess) && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-center gap-2 pt-2"
                >
                  {hasMore && (
                    <button
                      onClick={() => setVisibleCount((v) => Math.min(v + PAGE_SIZE, transactions.length))}
                      className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-medium text-foreground transition-all hover:bg-gray-50 dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border"
                    >
                      Show more ({transactions.length - visibleCount} remaining)
                    </button>
                  )}

                  {canShowLess && (
                    <button
                      onClick={() => setVisibleCount(PAGE_SIZE)}
                      className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:bg-gray-50 dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border"
                    >
                      Show less
                    </button>
                  )}
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Transaction List ────────────────────────────────────────────────────────

interface TransactionListProps {
  transactions: Transaction[]
  chainKey: ChainKey
  isLoading?: boolean
  compact?: boolean
  trackedAddress?: string
}

export function TransactionList({ transactions, chainKey, isLoading, compact = false, trackedAddress }: TransactionListProps) {
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const [filter, setFilter] = useState<TxFilter>(DEFAULT_FILTER)
  const [searchQuery, setSearchQuery] = useState('')
  const chain = CHAINS[chainKey]

  // Collect unique addresses from transactions
  const allAddresses = useMemo(() => {
    const addrs = new Set<string>()
    transactions.forEach(tx => {
      if (tx.from) addrs.add(tx.from.toLowerCase())
      if (tx.to) addrs.add(tx.to.toLowerCase())
    })
    return Array.from(addrs)
  }, [transactions])

  const addressProfiles = useAddressProfiles(allAddresses)
  const reputationMap = useAddressReputation(allAddresses)

  // Resolve method labels for all transactions
  const methodLabels = useMethodLabels(transactions)

  // Fetch token prices for USD display
  const { prices } = useTokenPrices()

  // Determine native token price for this chain
  const nativePrice = useMemo(() => {
    if (!prices) return 0
    const symbol = chain.nativeSymbol
    if (symbol === 'LYX') return prices.LYX
    if (symbol === 'ETH') return prices.ETH
    return 0
  }, [prices, chain.nativeSymbol])

  // Apply type filter first, then text search
  const filterFiltered = useMemo(
    () => applyFilter(transactions, filter),
    [transactions, filter]
  )

  const filteredTransactions = useMemo(
    () => applyTextSearch(filterFiltered, searchQuery),
    [filterFiltered, searchQuery]
  )

  // Group filtered transactions by type
  const groupedTxs = useMemo(() => {
    const groups: Record<string, Transaction[]> = {}
    for (const group of TX_GROUPS) {
      groups[group.key] = []
    }

    for (const tx of filteredTransactions) {
      const group = TX_GROUPS.find((g) => g.eventTypes.includes(tx.eventType))
      if (group) {
        groups[group.key].push(tx)
      } else {
        groups['regular'].push(tx)
      }
    }

    return groups
  }, [filteredTransactions])

  // Count non-empty groups
  const nonEmptyGroups = useMemo(
    () => TX_GROUPS.filter((g) => groupedTxs[g.key].length > 0),
    [groupedTxs]
  )

  // Reset filter and search when chain changes
  useEffect(() => {
    setFilter(DEFAULT_FILTER)
    setSearchQuery('')
  }, [chainKey])

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <EmptyStateSVG />
        <motion.p
          className="mt-4 text-sm font-medium text-muted-foreground"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          No activity yet
        </motion.p>
        <motion.p
          className="mt-1 text-xs text-muted-foreground/60"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          The Agent Council hasn&apos;t transacted on {chain.name} yet
        </motion.p>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4">
        {/* Text Search */}
        <TransactionSearch
          query={searchQuery}
          onChange={setSearchQuery}
          totalCount={filterFiltered.length}
          matchCount={filteredTransactions.length}
          compact={compact}
        />

        {/* Filter Bar */}
        <FilterBar
          filter={filter}
          onChange={setFilter}
          transactions={transactions}
          compact={compact}
        />

        {/* Header */}
        <div className="flex items-center justify-between px-1">
          <p className="text-xs text-muted-foreground">
            {filteredTransactions.length !== transactions.length
              ? `${filteredTransactions.length} of ${transactions.length} transaction${transactions.length !== 1 ? 's' : ''}`
              : `${transactions.length} transaction${transactions.length !== 1 ? 's' : ''}`}{' '}
            across {nonEmptyGroups.length} group{nonEmptyGroups.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Empty state when filter/search matches nothing */}
        {filteredTransactions.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center justify-center py-12 gap-3"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-dark-border/50">
              <Filter className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">No transactions match</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {searchQuery.trim()
                  ? `No results for "${searchQuery}" — try a different search or clear it`
                  : 'Try selecting a different type or clearing the filter'}
              </p>
            </div>
            <button
              onClick={() => { setFilter(DEFAULT_FILTER); setSearchQuery('') }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-foreground transition-all hover:bg-gray-50 dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border"
            >
              Clear filter &amp; search
            </button>
          </motion.div>
        )}

        {/* Grouped transaction sections */}
        {filteredTransactions.length > 0 && TX_GROUPS.map((group) => (
          <GroupSection
            key={group.key}
            group={group}
            transactions={groupedTxs[group.key]}
            chainKey={chainKey}
            onSelectTx={setSelectedTx}
            defaultOpen={groupedTxs[group.key].length > 0 && groupedTxs[group.key].length <= 50}
            addressProfiles={addressProfiles}
            reputationMap={reputationMap}
            methodLabels={methodLabels}
            nativePrice={nativePrice}
            trackedAddress={trackedAddress}
          />
        ))}
      </div>

      {/* Decode Panel (slide-in) */}
      <DecodePanel
        transaction={selectedTx}
        chainKey={chainKey}
        onClose={() => setSelectedTx(null)}
      />
    </>
  )
}
