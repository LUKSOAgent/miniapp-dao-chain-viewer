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
  Code2,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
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
import type { CompactLevel } from '../hooks/useCompactMode'
import { TransactionSearch, applyTextSearch } from './TransactionSearch'
import { useMethodLabels } from '../hooks/useMethodLabels'
import { useTokenPrices } from '../hooks/useTokenPrices'
import { extractSelector, getDisplayName } from '../lib/methodResolver'
import { generateTxSummary } from '../lib/txSummary'
import { ChainIcon } from './ChainIcon'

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
  if (fracStr === '') return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fracStr}`
}

// ── Group config ─────────────────────────────────────────────────────────────

interface TxGroup {
  key: string
  label: string
  icon: typeof Zap
  color: string
  gradient: string
  eventTypes: EventType[]
}

const TX_GROUPS: TxGroup[] = [
  {
    key: 'executed',
    label: 'Actions',
    icon: Zap,
    color: 'text-orange-400',
    gradient: 'from-orange-500/10 to-amber-500/5',
    eventTypes: ['erc725x-executed'],
  },
  {
    key: 'data-changed',
    label: 'Profile Updates',
    icon: Database,
    color: 'text-blue-400',
    gradient: 'from-blue-500/10 to-cyan-500/5',
    eventTypes: ['erc725y-data-changed'],
  },
  {
    key: 'transfers',
    label: 'Token Transfers',
    icon: ArrowRight,
    color: 'text-emerald-400',
    gradient: 'from-emerald-500/10 to-green-500/5',
    eventTypes: ['lsp7-transfer', 'lsp8-transfer'],
  },
  {
    key: 'contract-creation',
    label: 'Deployed Contracts',
    icon: FileCode,
    color: 'text-pink-400',
    gradient: 'from-pink-500/10 to-rose-500/5',
    eventTypes: ['contract-creation'],
  },
  {
    key: 'regular',
    label: 'Other Activity',
    icon: Circle,
    color: 'text-gray-400',
    gradient: 'from-gray-500/10 to-gray-400/5',
    eventTypes: ['unknown'],
  },
]

// ── Direction detection ──────────────────────────────────────────────────────

type TxDirection = 'in' | 'out' | 'self' | 'neutral'

function detectDirection(tx: Transaction, trackedAddress: string): TxDirection {
  // Neutral event types — no directionality
  if (tx.eventType === 'erc725y-data-changed' || tx.eventType === 'contract-creation') {
    return 'neutral'
  }

  const tracked = trackedAddress.toLowerCase()
  const from = tx.from?.toLowerCase() ?? ''
  const to = tx.to?.toLowerCase() ?? ''

  if (from === tracked && to === tracked) return 'self'
  if (to === tracked) return 'in'
  if (from === tracked) return 'out'
  return 'neutral'
}

const DIRECTION_CONFIG = {
  in: {
    icon: ArrowDownLeft,
    label: 'Incoming',
    borderClass: 'border-l-2 border-l-green-500',
    iconBg: 'bg-green-50 dark:bg-green-950/30',
    iconColor: 'text-green-500',
    pillBg: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  },
  out: {
    icon: ArrowUpRight,
    label: 'Outgoing',
    borderClass: 'border-l-2 border-l-red-500',
    iconBg: 'bg-red-50 dark:bg-red-950/30',
    iconColor: 'text-red-500',
    pillBg: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  },
  self: {
    icon: RefreshCw,
    label: 'Self',
    borderClass: 'border-l-2 border-l-blue-500',
    iconBg: 'bg-blue-50 dark:bg-blue-950/30',
    iconColor: 'text-blue-500',
    pillBg: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  },
  neutral: {
    icon: null,
    label: '',
    borderClass: '',
    iconBg: '',
    iconColor: '',
    pillBg: '',
  },
} as const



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
      className="ml-1 opacity-40 transition-opacity hover:opacity-100 active:opacity-100"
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
  const selector = tx.unwrappedExecution?.selector ?? extractSelector(tx.raw_input) ?? extractSelector(tx.method)
  if (!selector) return null

  const fullSig = methodLabels.get(selector)
  // Don't show raw hex selectors to normal users — only display if we have a human-readable name
  if (!fullSig) return null
  const displayName = getDisplayName(fullSig)

  return (
    <span
      title={fullSig}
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
  trackedAddress: string
  containerSize: CompactLevel
}

function TransactionRow({ tx, chainKey, index, onSelect, addressProfiles, reputationMap, methodLabels, nativePrice, trackedAddress, containerSize }: TxRowProps) {
  const [expanded, setExpanded] = useState(false)
  const [showDevDetails, setShowDevDetails] = useState(false)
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

  // Generate human-readable summary
  const summary = useMemo(
    () => generateTxSummary(tx, trackedAddress, chain.nativeSymbol, addressProfiles, chain.name),
    [tx, trackedAddress, chain.nativeSymbol, addressProfiles, chain.name]
  )

  // Direction detection
  const direction = useMemo(() => detectDirection(tx, trackedAddress), [tx, trackedAddress])
  const dirConfig = DIRECTION_CONFIG[direction]

  // On mobile, merge summary + secondary into one scannable line
  const inlineSummary = useMemo(() => {
    if (containerSize !== 'xs' && containerSize !== 'sm') return null
    if (!summary.secondary) return null
    // e.g. "Sent 12.5 LYX" + "to Alice" → "Sent 12.5 LYX → Alice"
    const sec = summary.secondary
    const cleaned = sec.replace(/^(to |from |on )/, '')
    if (sec.startsWith('to ')) return `${summary.text} → ${cleaned}`
    if (sec.startsWith('from ')) return `${summary.text} ← ${cleaned}`
    return `${summary.text} · ${cleaned}`
  }, [summary, containerSize])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.3) }}
    >
      {/* Main row — summary-first layout */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          'group flex w-full items-center rounded-lg border py-3 text-left transition-all',
          containerSize === 'xs' || containerSize === 'sm' ? 'gap-2 px-2.5' : 'gap-3 px-4',
          'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50 hover:shadow-sm',
          'dark:border-dark-border/50 dark:bg-dark-card/50 dark:hover:border-dark-border dark:hover:bg-dark-card dark:hover:shadow-md dark:hover:shadow-white/[0.02]',
          expanded && 'border-gray-200 bg-gray-50 dark:border-dark-border dark:bg-dark-card',
          isUpToUp && 'bg-pink-50/30 dark:bg-pink-950/10 ring-1 ring-inset ring-[#FE005B]/20',
          dirConfig.borderClass
        )}
      >
        {/* Chain badge (shown in "All Chains" unified view) */}
        {tx.chainKey && (
          <span className="inline-flex h-5 w-5 items-center justify-center flex-shrink-0" title={CHAINS[tx.chainKey].name}>
            <ChainIcon chainKey={tx.chainKey} size={18} />
          </span>
        )}

        {/* UP↔UP badge — hide on xs to save space */}
        {isUpToUp && containerSize !== 'xs' && (
          <span
            className="inline-flex h-5 items-center rounded px-1.5 text-[10px] font-bold leading-none flex-shrink-0"
            style={{ backgroundColor: '#FE005B', color: '#fff' }}
            title="Both addresses have Universal Profiles"
          >
            UP↔UP
          </span>
        )}

        {/* Direction arrow */}
        {dirConfig.icon && (
          <span className={cn('inline-flex h-5 w-5 items-center justify-center rounded flex-shrink-0', dirConfig.iconBg)}>
            {(() => { const DirIcon = dirConfig.icon; return <DirIcon className={cn('h-3 w-3', dirConfig.iconColor)} />; })()}
          </span>
        )}

        {/* Event icon — hide on xs when direction arrow already provides context */}
        {(containerSize !== 'xs' || !dirConfig.icon) && (
          <EventBadge eventType={tx.eventType} iconOnly />
        )}

        {/* Summary text — PRIMARY content, always visible */}
        <div className="min-w-0 flex-1">
          {inlineSummary ? (
            /* Mobile: single merged line for scannability */
            <p className="truncate text-sm font-medium text-foreground">
              {inlineSummary}
            </p>
          ) : (
            <>
              <p className="truncate text-sm font-medium text-foreground">
                {summary.text}
              </p>
              {summary.secondary && (
                <p className="truncate text-xs text-muted-foreground">
                  {summary.secondary}
                </p>
              )}
            </>
          )}
        </div>

        {/* From → To (container-aware: shown at md+ container sizes) */}
        {(containerSize === 'md' || containerSize === 'full') && (
          <div className="flex min-w-0 items-center gap-1 flex-shrink-0">
            <AddressWithProfile
              address={tx.from}
              profile={addressProfiles?.get(tx.from?.toLowerCase() ?? '')}
              reputation={reputationMap?.get(tx.from?.toLowerCase() ?? '')}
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
        )}

        {/* Value + USD (container-aware: shown at full/lg container size) */}
        {displayValue !== '0' && !tx.tokenTransfer && containerSize === 'full' && (
          <span className="flex flex-shrink-0 items-center gap-1 font-mono text-xs text-foreground/70">
            {displayValue}
            {usdValue && (
              <span className="text-muted-foreground/60">({usdValue})</span>
            )}
          </span>
        )}

        {/* Timestamp (container-aware: relative at xs/sm/md, full at lg) */}
        <span
          className="flex-shrink-0 text-right text-xs text-muted-foreground whitespace-nowrap"
          title={fullDate}
        >
          {containerSize === 'full' ? fullDate : relativeTime}
        </span>

        {/* Expand chevron */}
        <ChevronDown
          className={cn(
            'h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform',
            expanded && 'rotate-180'
          )}
        />
      </button>

      {/* Expanded detail — human-readable activity summary */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mx-2 mb-2 rounded-b-lg border border-t-0 border-gray-100 bg-gray-50/50 dark:border-dark-border/50 dark:bg-dark-bg/50">
              {/* Summary card — what happened, in plain English */}
              <div className="p-4 pb-3">
                <div className="flex items-start gap-3">
                  <EventBadge eventType={tx.eventType} iconOnly />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-foreground leading-snug">
                      {summary.text}
                    </h3>
                    {summary.secondary && (
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {summary.secondary}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {/* Status pill */}
                      {tx.status === 'ok' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-500 font-medium">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Confirmed
                        </span>
                      ) : tx.status === 'error' ? (
                        <span className="inline-flex items-center gap-1 text-red-500 font-medium">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                          Failed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium">
                          <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
                          {tx.status ?? 'Pending'}
                        </span>
                      )}
                      {/* Direction pill */}
                      {direction !== 'neutral' && (
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium', dirConfig.pillBg)}>
                          {dirConfig.label}
                        </span>
                      )}
                      {/* Time */}
                      <span title={fullDate}>{relativeTime}</span>
                      {/* Value if non-zero */}
                      {displayValue !== '0' && !tx.tokenTransfer && (
                        <span className="font-mono font-medium text-foreground/80">
                          {displayValue} {chain.nativeSymbol}
                          {usdValue && <span className="ml-1 text-muted-foreground/60">({usdValue})</span>}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Participants — From → To */}
              <div className="mx-4 mt-3 rounded-lg border border-gray-100 bg-white/60 dark:border-dark-border/30 dark:bg-dark-card/30 p-3">
                <div className={cn("flex items-center text-xs", containerSize === "xs" ? "flex-col gap-2" : "gap-3")}>
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">From</span>
                    <div className="mt-0.5">
                      <AddressWithProfile
                        address={tx.from}
                        profile={addressProfiles?.get(tx.from?.toLowerCase() ?? '')}
                        reputation={reputationMap?.get(tx.from?.toLowerCase() ?? '')}
                        explorerBase={chain.explorerUrl}
                      />
                    </div>
                  </div>
                  <ArrowRight className={cn("h-3.5 w-3.5 text-muted-foreground/50 shrink-0", containerSize === "xs" && "rotate-90")} />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">To</span>
                    <div className="mt-0.5">
                      {tx.to ? (
                        <AddressWithProfile
                          address={tx.to}
                          profile={addressProfiles?.get(tx.to.toLowerCase())}
                          reputation={reputationMap?.get(tx.to.toLowerCase())}
                          explorerBase={chain.explorerUrl}
                        />
                      ) : (
                        <span className="text-sm italic text-muted-foreground">New contract deployed</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Token transfer enrichment — shown prominently when present */}
              {tx.tokenTransfer && (
                <div className="mx-4 mt-2 rounded-lg border border-gray-100 bg-white/60 dark:border-dark-border/30 dark:bg-dark-card/30 p-3">
                  <div className="flex items-center gap-2.5">
                    {/* Token icon */}
                    {tx.tokenTransfer.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tx.tokenTransfer.iconUrl}
                        alt={tx.tokenTransfer.tokenSymbol ?? 'token'}
                        className="h-7 w-7 rounded-full object-cover ring-1 ring-gray-200 dark:ring-dark-border flex-shrink-0"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                      />
                    ) : (
                      <div
                        className="h-7 w-7 rounded-full flex items-center justify-center text-[9px] font-bold text-white ring-1 ring-gray-200 dark:ring-dark-border flex-shrink-0"
                        style={{ background: `hsl(${Math.abs((tx.tokenTransfer.tokenSymbol ?? 'TK').split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 360}, 60%, 45%)` }}
                      >
                        {(tx.tokenTransfer.tokenSymbol ?? 'TK').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {(() => {
                          const formattedAmount = formatTokenAmount(tx.tokenTransfer!.amount, tx.tokenTransfer!.decimals)
                          return formattedAmount ? `${formattedAmount} ` : ''
                        })()}
                        {tx.tokenTransfer.tokenName ?? 'Unknown Token'}
                        {tx.tokenTransfer.tokenSymbol && (
                          <span className="ml-1 text-muted-foreground">({tx.tokenTransfer.tokenSymbol})</span>
                        )}
                      </p>
                      {tx.tokenTransfer.tokenType && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {tx.tokenTransfer.tokenType.includes('721') || tx.tokenTransfer.tokenType.toLowerCase().includes('lsp8')
                            ? 'Collectible (NFT)'
                            : 'Fungible token'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Developer details — collapsed by default */}
              {(tx.decodedData || tx.method) && (
                <div className="mx-4 mt-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowDevDetails(!showDevDetails)
                    }}
                    className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground/70 hover:text-muted-foreground transition-colors min-h-[44px] px-1"
                  >
                    <Code2 className="h-3 w-3" />
                    <span>Developer Details</span>
                    <ChevronDown className={cn("h-3 w-3 transition-transform", showDevDetails && "rotate-180")} />
                  </button>
                  <AnimatePresence>
                    {showDevDetails && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 space-y-2 text-xs">
                          {/* Method */}
                          {tx.method && (
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-muted-foreground shrink-0">Method</span>
                              <code className="font-mono text-foreground/70 truncate">{tx.method}</code>
                              <MethodBadge tx={tx} methodLabels={methodLabels} />
                            </div>
                          )}
                          {/* Block */}
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-muted-foreground shrink-0">Block</span>
                            <code className="font-mono text-foreground/70">
                              {(() => {
                                const n = Number(tx.blockNumber)
                                return tx.blockNumber != null && !isNaN(n) && n !== 0
                                  ? n.toLocaleString()
                                  : '—'
                              })()}
                            </code>
                          </div>
                          {/* Tx hash */}
                          <div>
                            <span className="font-medium text-muted-foreground">Tx Hash</span>
                            <div className="mt-0.5 flex items-center gap-1">
                              <code className="break-all font-mono text-[10px] text-foreground/50">{tx.hash}</code>
                              <CopyHashButton hash={tx.hash} />
                            </div>
                          </div>
                          {/* Decoded call */}
                          {tx.decodedData && (
                            <div>
                              <span className="font-medium text-muted-foreground">Decoded Call</span>
                              <code className="mt-0.5 block font-mono text-[10px] text-foreground/60 break-all">
                                {tx.decodedData.methodCall}
                              </code>
                              {tx.decodedData.parameters.length > 0 && (
                                <div className="mt-1.5 space-y-1 rounded border border-gray-200 bg-white p-2 dark:border-dark-border dark:bg-dark-card text-[10px]">
                                  {tx.decodedData.parameters.map((p, i) => (
                                    <div key={i} className="flex gap-1.5 flex-wrap">
                                      <span className="font-medium text-muted-foreground">{p.name}</span>
                                      <span className="text-foreground/40">({p.type})</span>
                                      <span className="break-all font-mono text-foreground/60">{p.value}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Footer — explorer link + secondary actions */}
              <div className="mt-3 flex items-center justify-between border-t border-gray-100 dark:border-dark-border/50 px-4 py-2">
                <a
                  href={txUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:opacity-80 min-h-[44px] pr-2"
                  style={{ color: chain.color }}
                >
                  View on Explorer
                  <ExternalLink className="h-3 w-3" />
                </a>

                <div className="flex items-center gap-2">
                  <CopyHashButton hash={tx.hash} />
                  <span className="text-muted-foreground/30">·</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelect(tx)
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground/60 hover:text-muted-foreground transition-colors min-h-[44px]"
                  >
                    <Code2 className="h-3 w-3" />
                    Full details
                  </button>
                </div>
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
  trackedAddress: string
  containerSize: CompactLevel
}

function GroupSection({ group, transactions, chainKey, onSelectTx, defaultOpen = true, addressProfiles, reputationMap, methodLabels, nativePrice, trackedAddress, containerSize }: GroupSectionProps) {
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
        <span className={cn('text-sm font-semibold', group.color)}>
          {group.label}
        </span>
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
                    containerSize={containerSize}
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
  containerSize?: CompactLevel
}

export function TransactionList({ transactions, chainKey, isLoading, compact = false, trackedAddress = '', containerSize = 'full' }: TransactionListProps) {
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const [filter, setFilter] = useState<TxFilter>(DEFAULT_FILTER)
  const [searchQuery, setSearchQuery] = useState('')
  const [flatVisibleCount, setFlatVisibleCount] = useState(PAGE_SIZE)
  const chain = CHAINS[chainKey]

  // Use flat chronological timeline on mobile (xs/sm) — groups add overhead
  const useFlatTimeline = containerSize === 'xs' || containerSize === 'sm'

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

  // Group filtered transactions by type (for desktop grouped view)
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

  // Flat timeline: sorted by time, paginated
  const flatVisibleTxs = useMemo(
    () => filteredTransactions.slice(0, flatVisibleCount),
    [filteredTransactions, flatVisibleCount]
  )

  // Reset filter, search, and flat pagination when chain changes
  useEffect(() => {
    setFilter(DEFAULT_FILTER)
    setSearchQuery('')
    setFlatVisibleCount(PAGE_SIZE)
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
          No transactions found on {chain.name}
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
              : `${transactions.length} transaction${transactions.length !== 1 ? 's' : ''}`}
            {!useFlatTimeline && nonEmptyGroups.length > 0 && (
              <> across {nonEmptyGroups.length} group{nonEmptyGroups.length !== 1 ? 's' : ''}</>
            )}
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

        {/* Mobile: flat chronological timeline — no group headers, just activity */}
        {filteredTransactions.length > 0 && useFlatTimeline && (
          <div className="space-y-1.5">
            <AnimatePresence mode="popLayout">
              {flatVisibleTxs.map((tx, i) => (
                <TransactionRow
                  key={tx.hash}
                  tx={tx}
                  chainKey={chainKey}
                  index={i}
                  onSelect={setSelectedTx}
                  addressProfiles={addressProfiles}
                  reputationMap={reputationMap}
                  methodLabels={methodLabels}
                  nativePrice={nativePrice}
                  trackedAddress={trackedAddress}
                  containerSize={containerSize}
                />
              ))}
            </AnimatePresence>

            {/* Load more / show less */}
            {(flatVisibleCount < filteredTransactions.length || flatVisibleCount > PAGE_SIZE) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-center gap-2 pt-2"
              >
                {flatVisibleCount < filteredTransactions.length && (
                  <button
                    onClick={() => setFlatVisibleCount((v) => Math.min(v + PAGE_SIZE, filteredTransactions.length))}
                    className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-foreground transition-all hover:bg-gray-50 dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border min-h-[44px]"
                  >
                    Show more ({filteredTransactions.length - flatVisibleCount} remaining)
                  </button>
                )}
                {flatVisibleCount > PAGE_SIZE && (
                  <button
                    onClick={() => setFlatVisibleCount(PAGE_SIZE)}
                    className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-muted-foreground transition-all hover:bg-gray-50 dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border min-h-[44px]"
                  >
                    Show less
                  </button>
                )}
              </motion.div>
            )}
          </div>
        )}

        {/* Desktop: grouped transaction sections */}
        {filteredTransactions.length > 0 && !useFlatTimeline && TX_GROUPS.map((group) => (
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
            containerSize={containerSize}
          />
        ))}
      </div>

      {/* Decode Panel (slide-in) */}
      <DecodePanel
        transaction={selectedTx}
        chainKey={chainKey}
        onClose={() => setSelectedTx(null)}
        trackedAddress={trackedAddress}
      />
    </>
  )
}
