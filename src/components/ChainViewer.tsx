'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, Clock, Wifi, Copy, Check, ExternalLink } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '../lib/utils'
import { CHAINS, AGENT_COUNCIL_ADDRESS } from '../lib/constants'
import type { ChainKey } from '../types'
import { useChainData } from '../hooks/useChainData'
import { fetchUPProfile } from '../lib/agentCouncil'
import type { UPProfile } from '../lib/agentCouncil'
import { StatsCard } from './StatsCard'
// ActivityChart uses recharts which accesses window during SSR — load client-only
const ActivityChart = dynamic(() => import('./ActivityChart').then((m) => m.ActivityChart), { ssr: false })
import { ChainTabs } from './ChainTabs'
import { TransactionList } from './TransactionList'
import { NetworkStats } from './NetworkStats'
import { HeatmapCalendar } from './HeatmapCalendar'
import { AgentCouncilPanel } from './AgentCouncilPanel'
import { AddressSearch } from './AddressSearch'
import { useCompactMode } from '../hooks/useCompactMode'

// ── Hero Header ─────────────────────────────────────────────────────────────

function HeroHeader({ trackedAddress, compact = false, isXs = false }: { trackedAddress: string; compact?: boolean; isXs?: boolean }) {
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

  // In xs compact mode: horizontal pill-style header instead of centered column
  if (isXs) {
    return (
      <motion.div
        className="flex items-center gap-2.5 rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card px-3 py-2.5 mb-3"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Mini avatar */}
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
        {/* Chain dots */}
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

  // Standard compact (sm) or full layout
  return (
    <div className={cn('relative text-center', compact ? 'mb-4' : 'mb-8')}>
      {/* Background glow — skip in compact to save space */}
      {!compact && (
        <div className="pointer-events-none absolute inset-0 -top-20 mx-auto h-40 w-80 rounded-full bg-lukso/5 blur-[100px] dark:bg-lukso/10" />
      )}

      {/* Avatar + Name */}
      <motion.div
        className={cn('flex flex-col items-center', compact ? 'gap-2' : 'gap-3')}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Profile avatar */}
        {profile?.avatar ? (
          <div className={cn(
            'relative overflow-hidden rounded-full ring-2 ring-lukso/40 shadow-lg shadow-lukso/20',
            compact ? 'h-10 w-10' : 'h-16 w-16 sm:h-20 sm:w-20'
          )}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.avatar}
              alt={displayName}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className={cn(
            'flex items-center justify-center rounded-full bg-gradient-to-br from-lukso to-purple-500 font-bold text-white ring-2 ring-lukso/40 shadow-lg shadow-lukso/20',
            compact ? 'h-10 w-10 text-sm' : 'h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl'
          )}>
            {displayName.slice(0, 2).toUpperCase()}
          </div>
        )}

        <h1 className={cn(
          'bg-gradient-to-r from-lukso via-purple-400 to-base bg-clip-text font-extrabold tracking-tight text-transparent',
          compact ? 'text-2xl' : 'text-4xl sm:text-5xl'
        )}>
          {displayName}
        </h1>
      </motion.div>

      {!compact && (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
      >
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Multi-Chain Activity Monitor
        </p>
      </motion.div>
      )}

      {/* Animated dots */}
      <motion.div
        className={cn('flex items-center justify-center gap-2', compact ? 'mt-2' : 'mt-3')}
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

      {/* Tracked address chip (compact, below name) */}
      <motion.div
        className={cn('flex justify-center', compact ? 'mt-1.5' : 'mt-3')}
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
          <span className="font-mono text-xs text-muted-foreground">
            {truncatedAddr}
          </span>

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

// ── Status Bar ──────────────────────────────────────────────────────────────

function StatusBar({
  lastUpdated,
  isLoading,
  onRefresh,
}: {
  lastUpdated: Date | null
  isLoading: boolean
  onRefresh: () => void
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Wifi className="h-3.5 w-3.5" />
        <span>Auto-refresh: 60s</span>
        {lastUpdated && (
          <>
            <span className="text-muted-foreground/40">·</span>
            <Clock className="h-3 w-3" />
            <span>{format(lastUpdated, 'HH:mm:ss')}</span>
          </>
        )}
      </div>

      <button
        onClick={onRefresh}
        disabled={isLoading}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
          'border-gray-200 bg-white text-foreground hover:bg-gray-50',
          'dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border',
          isLoading && 'opacity-60'
        )}
      >
        <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
        {isLoading ? 'Refreshing…' : 'Refresh'}
      </button>
    </div>
  )
}

// ── Main ChainViewer ────────────────────────────────────────────────────────

export function ChainViewer() {
  const [activeTab, setActiveTab] = useState<ChainKey>('lukso')
  const [trackedAddress, setTrackedAddress] = useState<string>(AGENT_COUNCIL_ADDRESS)
  const { compactLevel, isCompact, isXs, containerRef } = useCompactMode()
  const {
    transactions,
    stats,
    dailyActivity,
    lastUpdated,
    isLoading,
    error,
    refresh,
    dataVersion,
  } = useChainData(trackedAddress)

  // Build chain summaries from the useChainData stats
  const chainSummaries = (['lukso', 'ethereum', 'base'] as const).map((chain) => ({
    chain,
    chainLabel: CHAINS[chain].name,
    totalTransactions: stats[chain].totalTransactions,
    last24hTransactions: stats[chain].last24hTransactions,
    totalTokenTransfers: 0,
    balance: null as string | null,
  }))

  const totalLast24h = chainSummaries.reduce((s, c) => s + c.last24hTransactions, 0)
  const grandTotal = chainSummaries.reduce((s, c) => s + c.totalTransactions, 0)

  const txCounts: Record<ChainKey, number> = {
    lukso: transactions.lukso.length,
    ethereum: transactions.ethereum.length,
    base: transactions.base.length,
  }

  // Compact mode: reduce gaps between sections
  const gap = isXs ? 'space-y-3' : isCompact ? 'space-y-4' : 'space-y-6'
  // Compact mode: reduce padding in layout.tsx main container is max-w-7xl px-4
  // But when embedded as iframe, the container shrinks — we just need to be fluid

  return (
    <div ref={containerRef} className={gap}>
      {/* Hero — adapts to compact level */}
      <HeroHeader trackedAddress={trackedAddress} compact={isCompact} isXs={isXs} />

      {/* Address Search */}
      <AddressSearch
        onAddressChange={setTrackedAddress}
        currentAddress={trackedAddress}
      />

      {/* Status bar — hide in xs to save vertical space, show inline info instead */}
      {!isXs && (
        <StatusBar lastUpdated={lastUpdated} isLoading={isLoading} onRefresh={refresh} />
      )}

      {/* Global error */}
      {error && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-500"
        >
          {error}
        </motion.div>
      )}

      {/* Network Stats strip — skip in xs (too cramped), keep in sm/md/full */}
      {!isXs && (
        <NetworkStats
          chainSummaries={chainSummaries}
          totalLast24h={totalLast24h}
          grandTotal={grandTotal}
          isLoading={isLoading && grandTotal === 0}
        />
      )}

      {/* Stats Cards — 3-col on full, 2-col on md, 1-col (horizontal scroll) on xs */}
      {!isXs ? (
        <div className={cn(
          'grid gap-3',
          isCompact ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
        )}>
          {(['lukso', 'ethereum', 'base'] as const).map((key) => (
            <StatsCard key={key} stats={stats[key]} dataVersion={dataVersion} />
          ))}
        </div>
      ) : (
        /* xs: horizontal scroll strip of stat chips */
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
                <p className="text-sm font-bold tabular-nums" style={{ color: chain.color }}>
                  {s.totalTransactions.toLocaleString()}
                </p>
                <p className="text-[10px] text-muted-foreground">{s.last24hTransactions} today</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Activity Chart — hide in xs, show in sm+ */}
      {!isXs && (
        <ActivityChart data={dailyActivity} isLoading={isLoading && dailyActivity.length === 0} />
      )}

      {/* Activity Heatmap — hide in compact (too wide, not iframe-friendly) */}
      {compactLevel === 'full' && (
        <HeatmapCalendar
          transactions={transactions}
          activeChain={activeTab}
          isLoading={isLoading && transactions.lukso.length === 0}
        />
      )}

      {/* Chain Tabs + Transaction List */}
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
            <TransactionList
              transactions={transactions[activeTab]}
              chainKey={activeTab}
              isLoading={isLoading && transactions[activeTab].length === 0}
              compact={isCompact}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Agent Council Panel — skip only in xs/sm compact modes */}
      {(compactLevel === 'full' || compactLevel === 'md') && (
        <AgentCouncilPanel stats={stats} />
      )}

      {/* xs: minimal refresh row at the bottom */}
      {isXs && (
        <div className="flex items-center justify-between text-[10px] text-muted-foreground pb-1">
          <span>{lastUpdated ? `Updated ${format(lastUpdated, 'HH:mm')}` : 'Loading…'}</span>
          <button
            onClick={refresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 bg-gray-100 dark:bg-dark-card hover:bg-gray-200 dark:hover:bg-dark-border transition-colors"
          >
            <RefreshCw className={cn('h-2.5 w-2.5', isLoading && 'animate-spin')} />
            Refresh
          </button>
        </div>
      )}
    </div>
  )
}
