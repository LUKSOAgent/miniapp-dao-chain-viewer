'use client'

import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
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
const ActivityChart = dynamic(() => import('./ActivityChart').then((m) => m.ActivityChart), { ssr: false })
import { ChainTabs } from './ChainTabs'
import type { TabKey } from './ChainTabs'
import { TransactionList } from './TransactionList'
import { NetworkStats } from './NetworkStats'
import { ContributionGrid } from './ContributionGrid'
import { AgentCouncilPanel } from './AgentCouncilPanel'
import { AddressSearch } from './AddressSearch'
import { AddressBookmarks } from './AddressBookmarks'
import { BalanceStrip } from './BalanceStrip'
import { CounterpartyPanel } from './CounterpartyPanel'
import { TokenPortfolio } from './TokenPortfolio'
import { LiveIndicator } from './LiveIndicator'
import { useCompactMode } from '../hooks/useCompactMode'
import { useTokenPortfolio } from '../hooks/useTokenPortfolio'
import { useAddressWatchlist } from '../hooks/useAddressWatchlist'
import { postToParent, subscribeToGridMessages } from '../lib/postMessage'
import { useTheme } from './ThemeProvider'
import { readHashState, writeHashState } from '../lib/hashState'

function HeroHeader({ trackedAddress }: { trackedAddress: string }) {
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

  return (
    <div className="relative text-center mb-8">
      <div className="pointer-events-none absolute inset-0 -top-20 mx-auto h-40 w-80 rounded-full bg-lukso/5 blur-[100px] dark:bg-lukso/10" />
      <motion.div className="flex flex-col items-center gap-3" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        {profile?.avatar ? (
          <div className="relative overflow-hidden rounded-full ring-2 ring-lukso/40 shadow-lg shadow-lukso/20 h-16 w-16 sm:h-20 sm:w-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={profile.avatar} alt={displayName} className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-full bg-gradient-to-br from-lukso to-purple-500 font-bold text-white ring-2 ring-lukso/40 shadow-lg shadow-lukso/20 h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
        )}

        <h1 className="bg-gradient-to-r from-lukso via-purple-400 to-base bg-clip-text font-extrabold tracking-tight text-transparent text-4xl sm:text-5xl">
          {displayName}
        </h1>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">Multi-Chain Activity Monitor</p>
      </motion.div>

      <motion.div className="flex items-center justify-center gap-2 mt-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
        {(['lukso', 'ethereum', 'base'] as const).map((key, i) => (
          <motion.span key={key} className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: CHAINS[key].color }} animate={{ scale: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }} transition={{ duration: 2, repeat: Infinity, delay: i * 0.3, ease: 'easeInOut' }} />
        ))}
      </motion.div>

      <motion.div className="flex justify-center mt-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <span className={cn('group inline-flex items-center gap-1.5 rounded-md px-2 py-0.5', 'bg-gray-50 dark:bg-dark-card', 'transition-colors hover:bg-gray-200 dark:hover:bg-white/10')}>
          <span className="font-mono text-xs text-muted-foreground">{truncatedAddr}</span>
          <button onClick={handleCopy} className="ml-0.5 opacity-0 transition-opacity group-hover:opacity-100" title={copied ? 'Copied!' : 'Copy address'}>
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
          </button>
          <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="ml-0.5 opacity-0 transition-opacity group-hover:opacity-100" title="View on explorer">
            <ExternalLink className="h-3 w-3 text-muted-foreground hover:text-foreground" />
          </a>
        </span>
      </motion.div>
    </div>
  )
}

function StatusBar({ lastUpdated, isLoading, onRefresh, dataVersion }: { lastUpdated: Date | null; isLoading: boolean; onRefresh: () => void; dataVersion: number }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
        <div className="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/5 px-2 py-1 dark:bg-emerald-500/10">
          <LiveIndicator dataVersion={dataVersion} lastUpdated={lastUpdated} />
        </div>
        <span className="inline-flex items-center gap-1">
          <Wifi className="h-3.5 w-3.5" />
          <span>Auto-refresh: 60s</span>
        </span>
        {lastUpdated && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{format(lastUpdated, 'HH:mm:ss')}</span>
          </span>
        )}
      </div>
      <button onClick={onRefresh} disabled={isLoading} className={cn('inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all', 'border-gray-200 bg-white text-foreground hover:bg-gray-50', 'dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border', isLoading && 'opacity-60')}>
        <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
        {isLoading ? 'Refreshing…' : 'Refresh'}
      </button>
    </div>
  )
}

const VALID_TABS: TabKey[] = ['all', 'lukso', 'ethereum', 'base']

function sanitizeTab(tab: string | undefined): TabKey {
  if (tab && VALID_TABS.includes(tab as TabKey)) return tab as TabKey
  return 'lukso'
}

export function ChainViewer() {
  // Restore state from URL hash on first render; hash takes priority over defaults
  const initialHash = typeof window !== 'undefined' ? readHashState() : {}
  const [activeTab, setActiveTab] = useState<TabKey>(sanitizeTab(initialHash.tab))
  const [trackedAddress, setTrackedAddress] = useState<string>(initialHash.address || AGENT_COUNCIL_ADDRESS)
  const [activeFilter, setActiveFilter] = useState<string>(initialHash.filter || '')
  const changeSourceRef = useRef<'init' | 'user' | 'message'>('init')
  const firstAddressRenderRef = useRef(true)
  const { setTheme } = useTheme()
  const { watchlist, addAddress, removeAddress, maxWatchlist } = useAddressWatchlist()
  const { compactLevel, containerRef } = useCompactMode()

  const { transactions, stats, balances, dailyActivity, lastUpdated, isLoading, error, refresh, dataVersion, newTransactions } = useChainData(trackedAddress)
  const { tokens: tokenPortfolio, isLoading: tokensLoading } = useTokenPortfolio(trackedAddress)

  const updateTrackedAddress = useCallback((address: string, source: 'user' | 'message') => {
    changeSourceRef.current = source
    setTrackedAddress(address)
  }, [])

  useEffect(() => {
    postToParent({ type: 'READY' })

    return subscribeToGridMessages((message) => {
      if (message.type === 'SET_ADDRESS') {
        addAddress(message.address)
        updateTrackedAddress(message.address, 'message')
      }

      if (message.type === 'SET_THEME') {
        setTheme(message.theme)
      }
    })
  }, [addAddress, setTheme, updateTrackedAddress])

  useEffect(() => {
    if (firstAddressRenderRef.current) {
      firstAddressRenderRef.current = false
      return
    }

    if (changeSourceRef.current === 'user') {
      postToParent({ type: 'ADDRESS_CHANGED', address: trackedAddress })
    }

    changeSourceRef.current = 'init'
  }, [trackedAddress])

  useEffect(() => {
    for (const event of newTransactions) {
      postToParent({ type: 'NEW_TX', chain: event.chain, hash: event.hash, count: event.count })
    }
  }, [newTransactions])

  // Sync current view state to URL hash
  useEffect(() => {
    writeHashState({
      address: trackedAddress,
      tab: activeTab,
      ...(activeFilter ? { filter: activeFilter } : {}),
    })
  }, [trackedAddress, activeTab, activeFilter])

  const handleAddressChange = useCallback((address: string) => {
    updateTrackedAddress(address, 'user')
  }, [updateTrackedAddress])

  const handleAddCurrentToWatchlist = useCallback(() => {
    addAddress(trackedAddress)
  }, [addAddress, trackedAddress])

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

  return (
    <div ref={containerRef} className="space-y-6">
      <HeroHeader trackedAddress={trackedAddress} />

      <div className="space-y-3">
        <AddressBookmarks
          currentAddress={trackedAddress}
          onSelect={handleAddressChange}
          watchlist={watchlist}
          onAddCurrent={handleAddCurrentToWatchlist}
          onRemove={removeAddress}
          maxWatchlist={maxWatchlist}
        />
        <AddressSearch onAddressChange={handleAddressChange} currentAddress={trackedAddress} className="flex-1 min-w-0" />
      </div>

      <StatusBar lastUpdated={lastUpdated} isLoading={isLoading} onRefresh={refresh} dataVersion={dataVersion} />

      {error && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-500">
          {error}
        </motion.div>
      )}

      <BalanceStrip balances={balances} isLoading={isLoading} />

      <NetworkStats chainSummaries={chainSummaries} totalLast24h={totalLast24h} grandTotal={grandTotal} isLoading={isLoading && grandTotal === 0} dailyActivity={dailyActivity} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
        {(['lukso', 'ethereum', 'base'] as const).map((key) => (
          <StatsCard key={key} stats={stats[key]} dataVersion={dataVersion} />
        ))}
      </div>

      <ActivityChart data={dailyActivity} isLoading={isLoading && dailyActivity.length === 0} />

      <ContributionGrid transactions={transactions} activeChain={activeTab === 'all' ? 'all' : activeTab} isLoading={isLoading && transactions.lukso.length === 0} />

      <div className="space-y-4">
        <ChainTabs activeTab={activeTab} onTabChange={setActiveTab} txCounts={txCounts} />

        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
            {activeTab === 'all' ? (
              <TransactionList transactions={allChainTransactions} chainKey="lukso" isLoading={isLoading && allChainTransactions.length === 0} trackedAddress={trackedAddress} containerSize={compactLevel} />
            ) : (
              <TransactionList transactions={transactions[activeTab]} chainKey={activeTab} isLoading={isLoading && transactions[activeTab].length === 0} trackedAddress={trackedAddress} containerSize={compactLevel} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CounterpartyPanel transactions={transactions} trackedAddress={trackedAddress} />
        <TokenPortfolio tokens={tokenPortfolio} isLoading={tokensLoading} />
      </div>

      <AgentCouncilPanel stats={stats} dataVersion={dataVersion} lastUpdated={lastUpdated} />
    </div>
  )
}
