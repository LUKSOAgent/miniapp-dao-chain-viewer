'use client'

import { useState, useCallback, useMemo } from 'react'
import { formatUnits } from 'viem'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Copy, Check, ExternalLink, ChevronDown, Code2, FileText, Hash } from 'lucide-react'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey, EventType, Transaction } from '../types'
import { EventBadge } from './EventBadge'
import { generateTxSummary } from '../lib/txSummary'
import { useAddressProfiles } from '@/hooks/useAddressProfiles'
import { AddressWithProfile } from './AddressWithProfile'
import { useMethodLabels } from '../hooks/useMethodLabels'
import { extractSelector, getDisplayName } from '../lib/methodResolver'

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Format raw token amount with decimals for the detail panel.
 * Uses viem's formatUnits for accuracy.
 * e.g. "1500000000000000000" with 18 decimals → "1,500"
 */
function formatTokenAmountPanel(amount: string | null, decimals: string | null): string {
  if (!amount || amount === '0') return '0'
  const dec = parseInt(decimals ?? '18', 10)
  if (isNaN(dec) || dec < 0) return amount

  let num: bigint
  try {
    num = BigInt(amount)
  } catch {
    return amount
  }

  if (num === 0n) return '0'

  // Use viem's formatUnits for correct decimal handling
  const formatted = formatUnits(num, dec)
  const parsed = parseFloat(formatted)

  // Floor tiny amounts
  if (parsed > 0 && parsed < 0.0001) return '< 0.0001'

  // Format with locale-aware thousands separators
  const whole = Math.floor(parsed)
  const fracPart = formatted.includes('.') ? formatted.split('.')[1].replace(/0+$/, '') : ''

  if (fracPart === '') return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fracPart.slice(0, 4)}`
}

/**
 * Returns a human-readable token type label based on the transaction's eventType.
 */
function getTokenTypeLabel(eventType: EventType): string {
  if (eventType === 'lsp8-transfer') return 'Collectible (NFT)'
  if (eventType === 'lsp7-transfer') return 'Fungible token'
  return 'Token'
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [text])

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-gray-100 hover:text-foreground dark:hover:bg-white/5"
      title={copied ? 'Copied!' : `Copy ${label || 'value'}`}
    >
      {copied ? (
        <Check className="h-3 w-3 text-emerald-400" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
      {label && <span>{copied ? 'Copied' : label}</span>}
    </button>
  )
}

function ParameterRow({ name, type, value }: { name: string; type: string; value: string }) {
  const isLongValue = value.length > 66
  const [showFull, setShowFull] = useState(false)

  return (
    <div className="rounded-lg border border-gray-100 bg-white/50 p-3 dark:border-dark-border/50 dark:bg-dark-bg/30">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">{name}</span>
          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground dark:bg-white/5">
            {type}
          </span>
        </div>
        <CopyButton text={value} />
      </div>
      <div className="mt-1.5">
        {isLongValue && !showFull ? (
          <div>
            <p className="break-all font-mono text-xs text-foreground/70">
              {value.slice(0, 66)}…
            </p>
            <button
              onClick={() => setShowFull(true)}
              className="mt-1 text-[10px] font-medium text-blue-400 hover:text-blue-300"
            >
              Show full value
            </button>
          </div>
        ) : (
          <p className="break-all font-mono text-xs text-foreground/70">{value}</p>
        )}
        {isLongValue && showFull && (
          <button
            onClick={() => setShowFull(false)}
            className="mt-1 text-[10px] font-medium text-blue-400 hover:text-blue-300"
          >
            Collapse
          </button>
        )}
      </div>
    </div>
  )
}

// ── Collapsible Section ─────────────────────────────────────────────────────

function CollapsibleSection({
  title,
  icon: Icon,
  defaultOpen = false,
  children,
}: {
  title: string
  icon: typeof Code2
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="rounded-lg border border-gray-100 dark:border-dark-border/50">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-medium text-foreground/80 transition-colors hover:bg-gray-50 dark:hover:bg-white/5"
      >
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        {title}
        <ChevronDown
          className={cn(
            'ml-auto h-3.5 w-3.5 text-muted-foreground transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-gray-100 p-3 dark:border-dark-border/50">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Main DecodePanel ────────────────────────────────────────────────────────

interface DecodePanelProps {
  transaction: Transaction | null
  chainKey: ChainKey
  onClose: () => void
  trackedAddress: string
}

export function DecodePanel({ transaction, chainKey, onClose, trackedAddress }: DecodePanelProps) {
  const chain = CHAINS[chainKey]
  const explorerUrl = `${chain.explorerUrl}/tx/${transaction?.hash ?? ''}`

  // Resolve UP profiles for from/to addresses
  const addresses = useMemo(() => {
    const addrs: string[] = []
    if (transaction?.from) addrs.push(transaction.from.toLowerCase())
    if (transaction?.to) addrs.push(transaction.to.toLowerCase())
    return addrs
  }, [transaction?.from, transaction?.to])
  const addressProfiles = useAddressProfiles(addresses)

  // Wrap single transaction in array for useMethodLabels
  const txArray = useMemo(() => (transaction ? [transaction] : []), [transaction])
  const methodLabels = useMethodLabels(txArray)

  // Resolve display name via shared hook + resolver
  const innerSelector = transaction?.unwrappedExecution?.selector ?? null

  const methodDisplayName = useMemo(() => {
    if (!transaction) return null
    const selector = innerSelector ?? extractSelector(transaction.raw_input) ?? extractSelector(transaction.method)
    if (!selector) return null
    const fullSig = methodLabels.get(selector)
    if (fullSig) return getDisplayName(fullSig)
    if (transaction.unwrappedExecution?.selectorName) {
      return getDisplayName(transaction.unwrappedExecution.selectorName)
    }
    return null
  }, [transaction, methodLabels, innerSelector])

  const summary = useMemo(
    () => transaction ? generateTxSummary(transaction, trackedAddress, chain.nativeSymbol, addressProfiles, chain.name) : null,
    [transaction, trackedAddress, chain.nativeSymbol, addressProfiles, chain.name]
  )

  const innerTargetProfile = transaction?.unwrappedExecution?.target
    ? addressProfiles.get(transaction.unwrappedExecution.target.toLowerCase())
    : undefined

  return (
    <AnimatePresence>
      {transaction && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{
              type: 'spring',
              stiffness: 300,
              damping: 30,
            }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l border-gray-200 bg-white shadow-2xl dark:border-dark-border dark:bg-dark-bg"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-dark-border">
              <div className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground">Transaction Details</h2>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-gray-100 hover:text-foreground dark:hover:bg-white/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-4">
                {/* Summary heading */}
                {summary && (
                  <div className="mb-3 pb-3 border-b border-gray-200 dark:border-dark-border">
                    <div className="flex items-center gap-2">
                      <EventBadge eventType={transaction!.eventType} iconOnly />
                      <h3 className="text-lg font-semibold text-foreground">
                        {summary.text}
                      </h3>
                    </div>
                    {summary.secondary && (
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {summary.secondary}
                      </p>
                    )}
                  </div>
                )}

                {/* Event badge + hash */}
                <div className="space-y-2">
                  <EventBadge eventType={transaction.eventType} />
                  <div className="flex items-center gap-2">
                    <p className="break-all font-mono text-xs text-foreground/70">
                      {transaction.hash}
                    </p>
                    <CopyButton text={transaction.hash} label="Hash" />
                  </div>
                </div>

                {/* Quick info grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-gray-100 bg-gray-50/50 p-2.5 dark:border-dark-border/50 dark:bg-dark-card/30">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Block</span>
                    <p className="mt-0.5 font-mono text-xs text-foreground">
                      {transaction.blockNumber != null && !isNaN(Number(transaction.blockNumber)) && Number(transaction.blockNumber) !== 0
                        ? Number(transaction.blockNumber).toLocaleString()
                        : transaction.blockNumber != null
                          ? String(transaction.blockNumber)
                          : '—'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-gray-100 bg-gray-50/50 p-2.5 dark:border-dark-border/50 dark:bg-dark-card/30">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Status</span>
                    <p className="mt-0.5 text-xs">
                      {transaction.status === 'ok' ? (
                        <span className="text-emerald-500">✓ Success</span>
                      ) : transaction.status === 'error' ? (
                        <span className="text-red-500">✗ Failed</span>
                      ) : (
                        <span className="text-muted-foreground">{transaction.status ?? '—'}</span>
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg border border-gray-100 bg-gray-50/50 p-2.5 dark:border-dark-border/50 dark:bg-dark-card/30">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">From</span>
                    <div className="mt-0.5">
                      <AddressWithProfile
                        address={transaction.from}
                        profile={addressProfiles.get(transaction.from?.toLowerCase() ?? '')}
                        explorerBase={chain.explorerUrl}
                      />
                    </div>
                  </div>
                  <div className="rounded-lg border border-gray-100 bg-gray-50/50 p-2.5 dark:border-dark-border/50 dark:bg-dark-card/30">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">To</span>
                    <div className="mt-0.5">
                      {transaction.to ? (
                        <AddressWithProfile
                          address={transaction.to}
                          profile={addressProfiles.get(transaction.to?.toLowerCase() ?? '')}
                          explorerBase={chain.explorerUrl}
                        />
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground italic">Contract Create</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Method info — resolved via useMethodLabels */}
                {(methodDisplayName || transaction.unwrappedExecution) && (
                  <div className="rounded-lg border border-violet-500/20 bg-violet-500/5 p-3">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-violet-400">
                      {transaction.unwrappedExecution ? 'Inner Action' : 'Action'}
                    </span>
                    {methodDisplayName && (
                      <p className="mt-0.5 text-sm font-medium text-foreground">{methodDisplayName}</p>
                    )}

                    {transaction.unwrappedExecution && (
                      <div className="mt-2 space-y-2">
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Target</span>
                            <div className="mt-1">
                              {transaction.unwrappedExecution.target ? (
                                <AddressWithProfile
                                  address={transaction.unwrappedExecution.target}
                                  profile={innerTargetProfile}
                                  explorerBase={chain.explorerUrl}
                                />
                              ) : (
                                <span className="font-mono text-xs text-muted-foreground">—</span>
                              )}
                            </div>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Value</span>
                            <p className="mt-1 font-mono text-xs text-foreground/80">
                              {transaction.unwrappedExecution.value && transaction.unwrappedExecution.value !== '0'
                                ? `${formatTokenAmountPanel(transaction.unwrappedExecution.value, '18')} ${chain.nativeSymbol}`
                                : '0'}
                            </p>
                          </div>
                        </div>

                        {(transaction.unwrappedExecution.selector || transaction.unwrappedExecution.operationName || transaction.unwrappedExecution.batchCount) && (
                          <div className="flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                            {transaction.unwrappedExecution.operationName && (
                              <span className="rounded bg-white/60 px-2 py-1 dark:bg-black/20">
                                {transaction.unwrappedExecution.operationName}
                              </span>
                            )}
                            {transaction.unwrappedExecution.batchCount && transaction.unwrappedExecution.batchCount > 1 && (
                              <span className="rounded bg-white/60 px-2 py-1 dark:bg-black/20">
                                batch of {transaction.unwrappedExecution.batchCount}
                              </span>
                            )}
                            {transaction.unwrappedExecution.selector && (
                              <span className="rounded bg-white/60 px-2 py-1 font-mono dark:bg-black/20">
                                {transaction.unwrappedExecution.selector}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Token transfer info — human-readable */}
                {transaction.tokenTransfer && (
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <div className="flex items-center gap-2.5 mb-3">
                      {transaction.tokenTransfer.iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={transaction.tokenTransfer.iconUrl}
                          alt={transaction.tokenTransfer.tokenSymbol ?? 'token'}
                          className="h-8 w-8 rounded-full object-cover ring-1 ring-emerald-200 dark:ring-emerald-800 flex-shrink-0"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                      ) : (
                        <div
                          className="h-8 w-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white ring-1 ring-emerald-200 dark:ring-emerald-800 flex-shrink-0"
                          style={{ background: `hsl(${Math.abs((transaction.tokenTransfer.tokenSymbol ?? 'TK').split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 360}, 60%, 45%)` }}
                        >
                          {(transaction.tokenTransfer.tokenSymbol ?? 'TK').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          {transaction.tokenTransfer.tokenName ?? 'Unknown Token'}
                        </p>
                        <p className="text-[10px] text-emerald-500 font-medium">
                          {getTokenTypeLabel(transaction.eventType)}
                          {transaction.tokenTransfer.tokenSymbol && ` · ${transaction.tokenTransfer.tokenSymbol}`}
                        </p>
                      </div>
                    </div>
                    {transaction.tokenTransfer.amount && transaction.tokenTransfer.amount !== '0' && (
                      <div className="rounded-md bg-emerald-500/10 px-3 py-2">
                        <span className="text-[10px] font-medium text-emerald-400 uppercase tracking-wider">Amount</span>
                        <p className="mt-0.5 text-lg font-bold text-foreground tabular-nums">
                          {formatTokenAmountPanel(transaction.tokenTransfer.amount, transaction.tokenTransfer.decimals)}
                          {transaction.tokenTransfer.tokenSymbol && (
                            <span className="ml-1.5 text-sm font-medium text-muted-foreground">{transaction.tokenTransfer.tokenSymbol}</span>
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Decoded parameters */}
                {transaction.decodedData && (
                  <CollapsibleSection title="Decoded Parameters" icon={FileText} defaultOpen>
                    <div className="space-y-2">
                      <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 px-3 py-2">
                        <span className="text-[10px] font-medium text-blue-400">Method Call</span>
                        <p className="mt-0.5 break-all font-mono text-xs text-foreground/80">
                          {transaction.decodedData.methodCall}
                        </p>
                      </div>

                      {transaction.decodedData.parameters.length > 0 && (
                        <div className="space-y-2">
                          {transaction.decodedData.parameters.map((p, i) => (
                            <ParameterRow
                              key={`${p.name}-${i}`}
                              name={p.name}
                              type={p.type}
                              value={p.value}
                            />
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[10px] text-muted-foreground">Method ID:</span>
                        <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-foreground/70 dark:bg-white/5">
                          {transaction.decodedData.methodId}
                        </code>
                        <CopyButton text={transaction.decodedData.methodId} />
                      </div>
                    </div>
                  </CollapsibleSection>
                )}

                {/* Developer Details — always shown when method selector is present */}
                {(transaction.method || transaction.unwrappedExecution) && (
                  <CollapsibleSection title="Developer Details" icon={Code2}>
                    <div className="space-y-3">
                      {transaction.method && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-muted-foreground">Outer selector:</span>
                          <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-foreground/70 dark:bg-white/5">
                            {transaction.method}
                          </code>
                          <CopyButton text={transaction.method} />
                        </div>
                      )}

                      {transaction.unwrappedExecution?.selector && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-muted-foreground">Inner selector:</span>
                          <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-foreground/70 dark:bg-white/5">
                            {transaction.unwrappedExecution.selector}
                          </code>
                          <CopyButton text={transaction.unwrappedExecution.selector} />
                        </div>
                      )}

                      {transaction.unwrappedExecution?.wrappers?.length ? (
                        <div className="space-y-2">
                          <span className="text-[10px] text-muted-foreground">Wrapper stack</span>
                          {transaction.unwrappedExecution.wrappers.map((wrapper, index) => (
                            <div key={`${wrapper.selector}-${index}`} className="rounded-lg border border-gray-100 bg-white/50 p-2.5 text-xs dark:border-dark-border/50 dark:bg-dark-bg/30">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-foreground">{wrapper.name}</span>
                                <code className="font-mono text-[10px] text-foreground/60">{wrapper.selector}</code>
                              </div>
                              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all text-[10px] text-foreground/60">
                                {JSON.stringify(wrapper.args, null, 2)}
                              </pre>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </CollapsibleSection>
                )}

                {/* Raw input - always present as collapsible */}
                <CollapsibleSection title="Raw Hex Input" icon={Code2}>
                  <div className="rounded-lg bg-gray-50 p-3 dark:bg-dark-card/50">
                    <p className="break-all font-mono text-[10px] leading-relaxed text-foreground/60">
                      {transaction.raw_input || '0x (no input data)'}
                    </p>
                  </div>
                </CollapsibleSection>
              </div>
            </div>

            {/* Footer - Explorer link */}
            <div className="border-t border-gray-200 px-4 py-3 dark:border-dark-border">
              <a
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all hover:opacity-90"
                style={{
                  backgroundColor: `${chain.color}15`,
                  borderColor: `${chain.color}30`,
                  color: chain.color,
                }}
              >
                View on {chain.name} Explorer
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
