'use client'

import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, Copy, Check, ExternalLink } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '../lib/utils'
import { CHAINS, AGENT_COUNCIL_ADDRESS } from '../lib/constants'
import type { ChainKey } from '../types'
import { useChainData } from '../hooks/useChainData'
import { fetchUPProfile } from '../lib/agentCouncil'
import type { UPProfile } from '../lib/agentCouncil'
import { ChainTabs } from './ChainTabs'
import type { TabKey } from './ChainTabs'
import { TransactionList } from './TransactionList'
import { AgentCouncilPanel } from './AgentCouncilPanel'
import { useCompactMode } from '../hooks/useCompactMode'
import { BalanceStrip } from './BalanceStrip'
import { AddressBookmarks } from './AddressBookmarks'
import { CounterpartyPanel } from './CounterpartyPanel'
import { TokenPortfolio } from './TokenPortfolio'
import { useTokenPortfolio } from '../hooks/useTokenPortfolio'
import { Sparkline } from './Sparkline'
import type { DailyActivity } from '../types'
import { LiveIndicator } from './LiveIndicator'

// ── Compact Header (pill-style, no hero) ────────────────────────────────────

function WidgetHeader({ trackedAddress, isXs }: { trackedAddress: string; isXs: boolean }) {
  const [profile, setProfile] = useState<UPProfile | null>(null)
  const [copied, setCopied] = useState(false)
  const isAgentCouncil = trackedAddress.toLowerCase() === AGENT_COUNCIL_ADDRESS.toLowerCase()

  useEffect(() => {
    let cancelled = false
    setProfile(null)
    fetchUPProfile(trackedAddress).then((p) => {
      if (!cancelled) setProfile(p)
    })
    return () => { cancelled = true }
  }, [trackedAddress])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trackedAddress)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = trackedAddress
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const explorerUrl = `${CHAINS.lukso.explorerUrl}/address/${trackedAddress}`
  const displayName = profile?.name || (isAgentCouncil ? 'Agent Council' : `${trackedAddress.slice(0, 6)}…${trackedAddress.slice(-4)}`)
  const truncatedAddr = `${trackedAddress.slice(0, 6)}…${trackedAddress.slice(-4)}`

  if (isXs) {
    // Extra-compact: horizontal pill
    return (
      <motion.div
        className="flex items-center gap-2.5 rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card px-3 py-2.5 mb-3"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {profile?.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.avatar}
            alt={displayName}
            className="h-8 w-8 rounded-full object-cover ring-2 ring-lukso/40 shrink-0"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-lukso to-purple-500 text-xs font-bold text-white ring-2 ring-lukso/40 shrink-0">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-foreground">{displayName}</p>
          <p className="font-mono text-[10px] text-muted-foreground truncate">{truncatedAddr}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {(['lukso', 'ethereum', 'base'] as const).map((key) => (
            <span
              key={key}
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: CHAINS[key].color }}
            />
          ))}
        </div>
      </motion.div>
    )
  }

  // Compact centered header (sm/md)
  return (
    <div className="relative text-center mb-4">
      <motion.div
        className="flex flex-col items-center gap-2"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {profile?.avatar ? (
          <div className="relative overflow-hidden rounded-full ring-2 ring-lukso/40 shadow-lg shadow-lukso/20 h-10 w-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.avatar}
              alt={displayName}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-full bg-gradient-to-br from-lukso to-purple-500 font-bold text-white ring-2 ring-lukso/40 shadow-lg shadow-lukso/20 h-10 w-10 text-sm">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
        )}

        <h1 className="bg-gradient-to-r from-lukso via-purple-400 to-base bg-clip-text font-extrabold tracking-tight text-transparent text-2xl">
          {displayName}
        </h1>
      </motion.div>

      {/* Animated dots */}
      <motion.div
        className="flex items-center justify-center gap-2 mt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        {(['lukso', 'ethereum', 'base'] as const).map((key, i) => (
          <motion.span
            key={key}
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: CHAINS[key].color }}
            animate={{
              scale: [1, 1.4, 1],
              opacity: [0.6, 1, 0.6],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.3,
              ease: 'easeInOut',
            }}
          />
        ))}
      </motion.div>

      {/* Address chip */}
      <motion.div
        className="flex justify-center mt-1.5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <span
          className={cn(
            'group inline-flex items-center gap-1.5 rounded-md px-2 py-0.5',
            'bg-gray-50 dark:bg-dark-card',
            'transition-colors hover:bg-gray-200 dark:hover:bg-white/10',
          )}
        >
          <span className="font-mono text-xs text-muted-foreground">{truncatedAddr}</span>
          <button
            onClick={handleCopy}
            className="ml-0.5 opacity-0 transition-opacity group-hover:opacity-100"
            title={copied ? 'Copied!' : 'Copy address'}
          >
            {copied ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3 text-muted-foreground" />
            )}
          </button>
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-0.5 opacity-0 transition-opacity group-hover:opacity-100"
            title="View on explorer"
          >
            <ExternalLink className="h-3 w-3 text-muted-foreground hover:text-foreground" />
          </a>
        </span>
      </motion.div>
    </div>
  )
}

// ── Compact Stats Strip ─────────────────────────────────────────────────────

function CompactStats({ stats, isXs, dailyActivity }: { stats: Record<ChainKey, { totalTransactions: number; last24hTransactions: number }>; isXs: boolean; dailyActivity: DailyActivity[] }) {
  if (isXs) {
    // xs: horizontal scroll strip
    return (
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {(['lukso', 'ethereum', 'base'] as const).map((key) => {
          const chain = CHAINS[key]
          const s = stats[key]
          return (
            <div
              key={key}
              className="shrink-0 rounded-lg border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card px-3 py-2 min-w-[120px]"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: chain.color }} />
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{chain.name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {dailyActivity.length >= 2 && (
                  <Sparkline data={dailyActivity} chain={key} color={chain.color} width={48} height={16} className="opacity-75" />
                )}
                <p className="text-sm font-bold tabular-nums" style={{ color: chain.color }}>
                  {s.totalTransactions.toLocaleString()}
                </p>
              </div>
              <p className="text-[10px] text-muted-foreground">{s.last24hTransactions} today</p>
            </div>
          )
        })}
      </div>
    )
  }

  // sm/md: inline row
  return (
    <div className="grid grid-cols-3 gap-2">
      {(['lukso', 'ethereum', 'base'] as const).map((key) => {
        const chain = CHAINS[key]
        const s = stats[key]
        return (
          <div
            key={key}
            className="rounded-lg border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card px-3 py-2.5"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: chain.color }} />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{chain.name}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {dailyActivity.length >= 2 && (
                <Sparkline data={dailyActivity} chain={key} color={chain.color} width={56} height={18} className="opacity-75" />
              )}
              <p className="text-lg font-bold tabular-nums" style={{ color: chain.color }}>
                {s.totalTransactions.toLocaleString()}
              </p>
            </div>
            <p className="text-[10px] text-muted-foreground">{s.last24hTransactions} last 24h</p>
          </div>
        )
      })}
    </div>
  )
}

// ── Widget Viewer (Compact, for /widget route) ──────────────────────────────

interface WidgetViewerProps {
  /** Optional address override from query param */
  initialAddress?: string
}

export function WidgetViewer({ initialAddress }: WidgetViewerProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('lukso')
  const [trackedAddress, setTrackedAddress] = useState<string>(initialAddress || AGENT_COUNCIL_ADDRESS)
  const { compactLevel, isCompact, isXs, containerRef } = useCompactMode()
  const {
    transactions,
    stats,
    balances,
    dailyActivity,
    lastUpdated,
    isLoading,
    error,
    refresh,
    dataVersion,
  } = useChainData(trackedAddress)

  const {
    tokens: tokenPortfolio,
    isLoading: tokensLoading,
  } = useTokenPortfolio(trackedAddress)

  // Merged cross-chain timeline for "All" tab
  const allChainTransactions = useMemo(() => {
    const merged: import('../types').Transaction[] = []
    for (const chainKey of ['lukso', 'ethereum', 'base'] as const) {
      for (const tx of transactions[chainKey]) {
        merged.push({ ...tx, chainKey })
      }
    }
    merged.sort((a, b) => new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime())
    return merged
  }, [transactions])

  const txCounts: Record<ChainKey, number> = {
    lukso: transactions.lukso.length,
    ethereum: transactions.ethereum.length,
    base: transactions.base.length,
  }

  const gap = isXs ? 'space-y-3' : isCompact ? 'space-y-4' : 'space-y-5'

  return (
    <div ref={containerRef} className={gap}>
      {/* Compact header — no hero, just name/avatar */}
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <WidgetHeader trackedAddress={trackedAddress} isXs={isXs} />
        </div>
        <div className="shrink-0 pt-0.5">
          <AddressBookmarks
            currentAddress={trackedAddress}
            onSelect={setTrackedAddress}
            compact={isXs}
          />
        </div>
      </div>

      {/* Compact inline stats */}
      <CompactStats stats={stats} isXs={isXs} dailyActivity={dailyActivity} />

      {/* Balance Strip */}
      <BalanceStrip balances={balances} isLoading={isLoading} />

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-500"
        >
          {error}
        </motion.div>
      )}

      {/* Chain Tabs + Transaction List with filter */}
      <div className={isXs ? 'space-y-2' : 'space-y-4'}>
        <ChainTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          txCounts={txCounts}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'all' ? (
              <TransactionList
                transactions={allChainTransactions}
                chainKey="lukso"
                isLoading={isLoading && allChainTransactions.length === 0}
                compact={isCompact}
              />
            ) : (
              <TransactionList
                transactions={transactions[activeTab]}
                chainKey={activeTab}
                isLoading={isLoading && transactions[activeTab].length === 0}
                compact={isCompact}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Counterparty Panel + Token Portfolio — compact/collapsible in widget */}
      <CounterpartyPanel
        transactions={transactions}
        trackedAddress={trackedAddress}
        compact
      />
      <TokenPortfolio
        tokens={tokenPortfolio}
        isLoading={tokensLoading}
        compact
      />

      {/* Agent Council Panel — only show if width allows (md or larger) */}
      {(compactLevel === 'full' || compactLevel === 'md') && (
        <AgentCouncilPanel stats={stats} dataVersion={dataVersion} lastUpdated={lastUpdated} />
      )}

      {/* Compact refresh footer */}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground pb-1 gap-2">
        <div className="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/5 px-2 py-1 dark:bg-emerald-500/10">
          <LiveIndicator dataVersion={dataVersion} lastUpdated={lastUpdated} className="scale-[0.95] origin-left" />
        </div>
        <button
          onClick={refresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 bg-gray-100 dark:bg-dark-card hover:bg-gray-200 dark:hover:bg-dark-border transition-colors"
        >
          <RefreshCw className={cn('h-2.5 w-2.5', isLoading && 'animate-spin')} />
          {lastUpdated ? `Updated ${format(lastUpdated, 'HH:mm')}` : 'Refresh'}
        </button>
      </div>
    </div>
  )
}
