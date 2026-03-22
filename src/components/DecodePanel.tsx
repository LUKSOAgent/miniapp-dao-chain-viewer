'use client'

import { useState, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Copy, Check, ExternalLink, ChevronDown, Code2, FileText, Hash, Wrench } from 'lucide-react'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey, Transaction } from '../types'
import { EventBadge } from './EventBadge'
import { generateTxSummary } from '../lib/txSummary'
import { useAddressProfiles } from '@/hooks/useAddressProfiles'
import { AddressWithProfile } from './AddressWithProfile'

// ── Helpers ──────────────────────────────────────────────────────────────────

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

  const summary = useMemo(
    () => transaction ? generateTxSummary(transaction, trackedAddress, chain.nativeSymbol, addressProfiles, chain.name) : null,
    [transaction, trackedAddress, chain.nativeSymbol, addressProfiles, chain.name]
  )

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

                {/* Method info */}
                {transaction.method && (
                  <div className="rounded-lg border border-gray-100 bg-gray-50/50 p-3 dark:border-dark-border/50 dark:bg-dark-card/30">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Method</span>
                    <p className="mt-0.5 font-mono text-xs text-foreground">{transaction.method}</p>
                  </div>
                )}

                {/* Token transfer info */}
                {transaction.tokenTransfer && (
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">Token Transfer</span>
                    <div className="mt-2 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Token</span>
                        <span className="font-medium text-foreground">
                          {transaction.tokenTransfer.tokenName ?? 'Unknown'} ({transaction.tokenTransfer.tokenSymbol ?? '???'})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Type</span>
                        <span className="font-mono text-foreground">{transaction.tokenTransfer.tokenType}</span>
                      </div>
                      {transaction.tokenTransfer.amount && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Amount</span>
                          <span className="font-mono text-foreground">{transaction.tokenTransfer.amount}</span>
                        </div>
                      )}
                    </div>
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

                    </div>
                  </CollapsibleSection>
                )}

                {/* Developer Details — always shown with raw method selector */}
                <CollapsibleSection title="Developer Details" icon={Wrench}>
                  <div className="space-y-2">
                    {transaction.method && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground min-w-[5rem]">Method selector:</span>
                        <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-foreground/70 dark:bg-white/5 break-all">
                          {transaction.method}
                        </code>
                        <CopyButton text={transaction.method} />
                      </div>
                    )}
                    {transaction.decodedData?.methodCall && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground min-w-[5rem]">Method call:</span>
                        <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-foreground/70 dark:bg-white/5 break-all">
                          {transaction.decodedData.methodCall}
                        </code>
                        <CopyButton text={transaction.decodedData.methodCall} />
                      </div>
                    )}
                    {transaction.decodedData?.methodId && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground min-w-[5rem]">Method ID:</span>
                        <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-foreground/70 dark:bg-white/5">
                          {transaction.decodedData.methodId}
                        </code>
                        <CopyButton text={transaction.decodedData.methodId} />
                      </div>
                    )}
                    {transaction.gasUsed && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground min-w-[5rem]">Gas used:</span>
                        <span className="font-mono text-[10px] text-foreground/70">
                          {Number(transaction.gasUsed).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                </CollapsibleSection>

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
