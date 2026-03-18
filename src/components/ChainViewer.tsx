'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, Clock, Wifi } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '../lib/utils'
import { CHAINS, AGENT_COUNCIL_ADDRESS } from '../lib/constants'
import type { ChainKey } from '../types'
import { useChainData } from '../hooks/useChainData'
import { useChainStats } from '../hooks/useChainStats'
import { StatsCard } from './StatsCard'
// ActivityChart uses recharts which accesses window during SSR — load client-only
const ActivityChart = dynamic(() => import('./ActivityChart').then((m) => m.ActivityChart), { ssr: false })
import { ChainTabs } from './ChainTabs'
import { TransactionList } from './TransactionList'
import { AddressChip } from './AddressChip'
import { NetworkStats } from './NetworkStats'
import { HeatmapCalendar } from './HeatmapCalendar'
import { AgentCouncilPanel } from './AgentCouncilPanel'

// ── Hero Header ─────────────────────────────────────────────────────────────

function HeroHeader() {
  return (
    <div className="relative mb-8 text-center">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0 -top-20 mx-auto h-40 w-80 rounded-full bg-lukso/5 blur-[100px] dark:bg-lukso/10" />

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="bg-gradient-to-r from-lukso via-purple-400 to-base bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
          Agent Council
        </h1>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
      >
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Multi-Chain Activity Monitor
        </p>
      </motion.div>

      {/* Animated dots */}
      <motion.div
        className="mt-3 flex items-center justify-center gap-2"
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

      {/* Tracked address */}
      <motion.div
        className="mt-3 flex justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <AddressChip
          address={AGENT_COUNCIL_ADDRESS}
          explorerUrl={CHAINS.lukso.explorerUrl}
          className="bg-gray-50 dark:bg-dark-card"
        />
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
  const {
    transactions,
    stats,
    dailyActivity,
    lastUpdated,
    isLoading,
    error,
    refresh,
    dataVersion,
  } = useChainData()

  // We need AllChainsData for useChainStats, but we don't have direct access.
  // Instead, we use the chainSummaries from the stats we already have.
  // Build chain summaries from the useChainData stats
  const chainSummaries = (['lukso', 'ethereum', 'base'] as const).map((chain) => ({
    chain,
    chainLabel: CHAINS[chain].name,
    totalTransactions: stats[chain].totalTransactions,
    last24hTransactions: stats[chain].last24hTransactions,
    totalTokenTransfers: 0, // Not available from useChainData stats
    balance: null as string | null,
  }))

  const totalLast24h = chainSummaries.reduce((s, c) => s + c.last24hTransactions, 0)
  const grandTotal = chainSummaries.reduce((s, c) => s + c.totalTransactions, 0)

  const txCounts: Record<ChainKey, number> = {
    lukso: transactions.lukso.length,
    ethereum: transactions.ethereum.length,
    base: transactions.base.length,
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <HeroHeader />

      {/* Status bar */}
      <StatusBar lastUpdated={lastUpdated} isLoading={isLoading} onRefresh={refresh} />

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

      {/* Network Stats — compact strip above chain tabs */}
      <NetworkStats
        chainSummaries={chainSummaries}
        totalLast24h={totalLast24h}
        grandTotal={grandTotal}
        isLoading={isLoading && grandTotal === 0}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(['lukso', 'ethereum', 'base'] as const).map((key) => (
          <StatsCard key={key} stats={stats[key]} dataVersion={dataVersion} />
        ))}
      </div>

      {/* Activity Chart */}
      <ActivityChart data={dailyActivity} isLoading={isLoading && dailyActivity.length === 0} />

      {/* Activity Heatmap — below ActivityChart */}
      <HeatmapCalendar
        transactions={transactions}
        activeChain={activeTab}
        isLoading={isLoading && transactions.lukso.length === 0}
      />

      {/* Chain Tabs + Transaction List */}
      <div className="space-y-4">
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
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Agent Council Panel — at the bottom */}
      <AgentCouncilPanel stats={stats} />
    </div>
  )
}
