'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChainKey } from '../lib/constants'
import { CHAINS } from '../lib/constants'
import type {
  AllChainsData,
  BlockscoutTx,
  BlockscoutTokenTransfer,
  BlockscoutInternalTx,
  BlockscoutLog,
} from '../lib/blockscout'
import { fetchAllChains } from '../lib/blockscout'
import { unwrapExecution } from '../lib/unwrapExecution'
import type { Transaction, ChainStats, EventType, DailyActivity } from '../types'

// ── Helpers ───────────────────────────────────────────────────────────────────

function classifyEvent(tx: BlockscoutTx): EventType {
  // Contract creation: `to` is null (direct deployment) or we explicitly
  // tagged the tx as the related factory deployment for this address.
  if (!tx.to || tx.related_created_contract) {
    return 'contract-creation'
  }

  const method = tx.method?.toLowerCase() ?? ''
  const rawInput = tx.raw_input ?? ''

  // ERC725X.execute = 0x44c028fe  or  executeBatch = 0x31858452
  if (rawInput.startsWith('0x44c028fe') || rawInput.startsWith('0x31858452') || method.includes('execute')) {
    return 'erc725x-executed'
  }
  // ERC725Y.setData(bytes32,bytes)=0x7f23690c / setData(bytes32[],bytes[])=0x14a6e293 / setDataBatch(bytes32[],bytes[])=0x97902421
  if (rawInput.startsWith('0x7f23690c') || rawInput.startsWith('0x14a6e293') || rawInput.startsWith('0x97902421') || method.includes('setdata')) {
    return 'erc725y-data-changed'
  }
  return 'unknown'
}

function classifyTransfer(t: BlockscoutTokenTransfer): EventType {
  const tokenType = (t.token_type ?? t.token?.type ?? '').toLowerCase()
  if (tokenType.includes('erc-721') || tokenType.includes('lsp8')) return 'lsp8-transfer'
  return 'lsp7-transfer'
}

function getTransferHash(t: BlockscoutTokenTransfer): string | null {
  return t.transaction_hash ?? t.tx_hash ?? null
}

function normalizeTx(tx: BlockscoutTx, relatedLogs: BlockscoutLog[] = []): Transaction {
  const isRelatedContractCreation = !!tx.related_created_contract
  const unwrappedExecution = unwrapExecution(tx.raw_input, relatedLogs)

  return {
    hash: tx.hash,
    blockNumber: tx.block ?? tx.block_number ?? null,
    timestamp: tx.timestamp,
    from: tx.from.hash,
    to: isRelatedContractCreation ? null : (unwrappedExecution?.target ?? tx.to?.hash ?? null),
    value: unwrappedExecution?.value ?? tx.value,
    method: tx.method,
    status: tx.status,
    gasUsed: tx.gas_used,
    eventType: classifyEvent(tx),
    raw_input: tx.raw_input,
    decodedData: tx.decoded_input
      ? {
          methodCall: tx.decoded_input.method_call,
          methodId: tx.decoded_input.method_id,
          parameters: tx.decoded_input.parameters,
        }
      : null,
    unwrappedExecution,
  }
}

function normalizeTransfer(t: BlockscoutTokenTransfer): Transaction | null {
  const hash = getTransferHash(t)
  if (!hash) return null

  return {
    hash,
    blockNumber: t.block_number,
    timestamp: t.timestamp,
    from: t.from.hash,
    to: t.to?.hash ?? null,
    value: t.total?.value ?? '0',
    method: t.method,
    status: 'ok',
    gasUsed: null,
    eventType: classifyTransfer(t),
    tokenTransfer: {
      tokenName: t.token.name,
      tokenSymbol: t.token.symbol,
      tokenType: t.token_type ?? t.token.type,
      amount: t.total?.value ?? null,
      decimals: t.total?.decimals ?? t.token.decimals,
      iconUrl: t.token.icon_url ?? null,
    },
  }
}

function normalizeInternalTx(itx: BlockscoutInternalTx): Transaction {
  // Detect CREATE/CREATE2 internal transactions (contract deployments)
  const isCreate = itx.type?.toLowerCase().includes('create') || !!itx.created_contract

  return {
    hash: itx.transaction_hash,
    blockNumber: itx.block ?? itx.block_number ?? null,
    timestamp: itx.timestamp,
    from: itx.from.hash,
    to: itx.to?.hash ?? itx.created_contract?.hash ?? null,
    value: itx.value ?? '0',
    method: itx.type, // call, create, delegatecall, etc.
    status: itx.success ? 'ok' : 'error',
    gasUsed: null,
    eventType: isCreate ? 'contract-creation' : 'unknown',
  }
}

function is24hOld(timestamp: string): boolean {
  const now = Date.now()
  const txTime = new Date(timestamp).getTime()
  return now - txTime <= 24 * 60 * 60 * 1000
}

// ─── localStorage stale-while-revalidate helpers ──────────────────────────────

const LS_CACHE_TTL = 5 * 60 * 1000 // 5 minutes

interface CachedChainState {
  transactions: Record<ChainKey, Transaction[]>
  stats: Record<ChainKey, ChainStats>
  balances: Record<ChainKey, string | null>
  dailyActivity: DailyActivity[]
  ts: number
}

function lsKey(address?: string): string {
  return `chain-data-${address ?? 'default'}`
}

function loadFromStorage(address?: string): CachedChainState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(lsKey(address))
    if (!raw) return null
    const parsed: CachedChainState = JSON.parse(raw)
    if (Date.now() - parsed.ts > LS_CACHE_TTL) return null
    return parsed
  } catch {
    return null
  }
}

function saveToStorage(address: string | undefined, state: Omit<CachedChainState, 'ts'>): void {
  if (typeof window === 'undefined') return
  try {
    const entry: CachedChainState = { ...state, ts: Date.now() }
    localStorage.setItem(lsKey(address), JSON.stringify(entry))
  } catch {
    // Quota exceeded or private browsing — silently ignore
  }
}

function buildDailyActivity(data: AllChainsData): DailyActivity[] {
  const days: DailyActivity[] = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    days.push({ date: dateStr, lukso: 0, ethereum: 0, base: 0 })
  }

  for (const chainKey of Object.keys(data) as ChainKey[]) {
    // Collect all unique tx hashes from all sources
    const seen = new Set<string>()

    for (const tx of data[chainKey].transactions) {
      if (seen.has(tx.hash)) continue
      seen.add(tx.hash)
      if (!tx.timestamp) continue
      const txDate = tx.timestamp.split('T')[0]
      const day = days.find((d) => d.date === txDate)
      if (day) day[chainKey]++
    }

    for (const itx of data[chainKey].internalTxs) {
      if (!itx.transaction_hash || seen.has(itx.transaction_hash)) continue
      seen.add(itx.transaction_hash)
      if (!itx.timestamp) continue
      const txDate = itx.timestamp.split('T')[0]
      const day = days.find((d) => d.date === txDate)
      if (day) day[chainKey]++
    }

    for (const t of data[chainKey].tokenTransfers) {
      const hash = t.transaction_hash ?? t.tx_hash
      if (!hash || seen.has(hash)) continue
      seen.add(hash)
      if (!t.timestamp) continue
      const txDate = t.timestamp.split('T')[0]
      const day = days.find((d) => d.date === txDate)
      if (day) day[chainKey]++
    }
  }

  return days
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export interface NewTransactionSignal {
  chain: ChainKey
  hash: string
  count: number
}

export interface UseChainDataReturn {
  transactions: Record<ChainKey, Transaction[]>
  stats: Record<ChainKey, ChainStats>
  balances: Record<ChainKey, string | null>
  dailyActivity: DailyActivity[]
  lastUpdated: Date | null
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  dataVersion: number
  newTransactions: NewTransactionSignal[]
}

export function useChainData(trackedAddress?: string): UseChainDataReturn {
  const [transactions, setTransactions] = useState<Record<ChainKey, Transaction[]>>({
    lukso: [],
    ethereum: [],
    base: [],
  })
  const [balances, setBalances] = useState<Record<ChainKey, string | null>>({
    lukso: null,
    ethereum: null,
    base: null,
  })
  const [stats, setStats] = useState<Record<ChainKey, ChainStats>>({
    lukso: { chainKey: 'lukso', totalTransactions: 0, last24hTransactions: 0, lastActivityTimestamp: null, isLoading: true, error: null },
    ethereum: { chainKey: 'ethereum', totalTransactions: 0, last24hTransactions: 0, lastActivityTimestamp: null, isLoading: true, error: null },
    base: { chainKey: 'base', totalTransactions: 0, last24hTransactions: 0, lastActivityTimestamp: null, isLoading: true, error: null },
  })
  const [dailyActivity, setDailyActivity] = useState<DailyActivity[]>([])
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dataVersion, setDataVersion] = useState(0)
  const [newTransactions, setNewTransactions] = useState<NewTransactionSignal[]>([])
  const fetching = useRef(false)
  const fetchGeneration = useRef(0)
  const transactionsRef = useRef<Record<ChainKey, Transaction[]>>({ lukso: [], ethereum: [], base: [] })
  const hasLoadedRef = useRef(false)

  const trackedAddressRef = useRef(trackedAddress)
  useEffect(() => { trackedAddressRef.current = trackedAddress }, [trackedAddress])

  // ── localStorage SWR: prime state from cache on address change ───────────
  useEffect(() => {
    const cached = loadFromStorage(trackedAddress)
    if (!cached) return
    setTransactions(cached.transactions)
    setStats(cached.stats)
    setBalances(cached.balances)
    setDailyActivity(cached.dailyActivity)
    // Mark as pre-loaded so we don't flash empty state; isLoading stays true
    // until the background fetch completes.
  }, [trackedAddress])

  const refresh = useCallback(async () => {
    if (fetching.current) return
    fetching.current = true
    // Capture generation before the first await so we can detect if a newer
    // request has superseded this one by the time the response arrives.
    const currentGen = ++fetchGeneration.current
    setIsLoading(true)
    setError(null)

    try {
      const data = await fetchAllChains(trackedAddressRef.current)

      // Discard result if a newer fetch has already started (stale address)
      if (currentGen !== fetchGeneration.current) return

      const newTx: Record<ChainKey, Transaction[]> = { lukso: [], ethereum: [], base: [] }
      const newStats: Record<ChainKey, ChainStats> = {} as any
      const newBalances: Record<ChainKey, string | null> = { lukso: null, ethereum: null, base: null }
      const detectedNewTransactions: NewTransactionSignal[] = []

      for (const chainKey of Object.keys(data) as ChainKey[]) {
        const chainData = data[chainKey]

        // Merge normal txs + token transfers, deduplicate by hash, sort by timestamp desc
        const txMap = new Map<string, Transaction>()
        const logsByHash = new Map<string, BlockscoutLog[]>()
        for (const log of chainData.logs) {
          const logHash = (log.transaction_hash ?? log.tx_hash)?.toLowerCase()
          if (!logHash) continue
          const existing = logsByHash.get(logHash)
          if (existing) existing.push(log)
          else logsByHash.set(logHash, [log])
        }

        for (const tx of chainData.transactions) {
          txMap.set(tx.hash, normalizeTx(tx, logsByHash.get(tx.hash.toLowerCase()) ?? []))
        }
        // Merge internal transactions (ERC725X execute, delegatecall, etc.)
        for (const itx of chainData.internalTxs) {
          if (!itx.transaction_hash) continue
          if (!txMap.has(itx.transaction_hash)) {
            txMap.set(itx.transaction_hash, normalizeInternalTx(itx))
          } else {
            // Enrich existing tx: promote contract-creation from internal tx data
            const existing = txMap.get(itx.transaction_hash)!
            const normalized = normalizeInternalTx(itx)
            if (normalized.eventType === 'contract-creation' && existing.eventType === 'unknown') {
              existing.eventType = 'contract-creation'
            }
          }
        }

        for (const t of chainData.tokenTransfers) {
          const transferHash = getTransferHash(t)
          if (!transferHash) continue

          if (!txMap.has(transferHash)) {
            const normalizedTransfer = normalizeTransfer(t)
            if (normalizedTransfer) {
              txMap.set(transferHash, normalizedTransfer)
            }
          } else {
            // Enrich existing tx with token info
            const existing = txMap.get(transferHash)!
            if (existing.eventType === 'unknown') {
              existing.eventType = classifyTransfer(t)
              existing.tokenTransfer = {
                tokenName: t.token.name,
                tokenSymbol: t.token.symbol,
                tokenType: t.token_type ?? t.token.type,
                amount: t.total?.value ?? null,
                decimals: t.total?.decimals ?? t.token.decimals,
                iconUrl: t.token.icon_url ?? null,
              }
            }
          }
        }

        const sorted = Array.from(txMap.values()).sort(
          (a, b) => new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime()
        )
        newTx[chainKey] = sorted

        if (hasLoadedRef.current) {
          const previousHashes = new Set(transactionsRef.current[chainKey].map((tx) => tx.hash.toLowerCase()))
          const additions = sorted.filter((tx) => !previousHashes.has(tx.hash.toLowerCase()))
          if (additions.length > 0) {
            detectedNewTransactions.push({
              chain: chainKey,
              hash: additions[0].hash,
              count: additions.length,
            })
          }
        }

        const explorerTotal = chainData.address?.transactions_count ?? chainData.address?.tx_count ?? 0
        const total = Math.max(explorerTotal, sorted.length)
        const last24h = sorted.filter((t) => (t.timestamp ? is24hOld(t.timestamp) : false)).length
        const lastTs = sorted[0]?.timestamp ?? null

        newStats[chainKey] = {
          chainKey,
          totalTransactions: total,
          last24hTransactions: last24h,
          lastActivityTimestamp: lastTs,
          isLoading: false,
          error: chainData.error,
        }

        // Extract native token balance from address stats
        newBalances[chainKey] = chainData.address?.coin_balance ?? chainData.address?.balance ?? null
      }

      const newDailyActivity = buildDailyActivity(data)

      transactionsRef.current = newTx
      setTransactions(newTx)
      setStats(newStats)
      setBalances(newBalances)
      setDailyActivity(newDailyActivity)
      setLastUpdated(new Date())
      setNewTransactions(hasLoadedRef.current ? detectedNewTransactions : [])
      hasLoadedRef.current = true
      setDataVersion((v) => v + 1)

      // Persist fresh data to localStorage for instant render on next mount
      saveToStorage(trackedAddressRef.current, {
        transactions: newTx,
        stats: newStats,
        balances: newBalances,
        dailyActivity: newDailyActivity,
      })
    } catch (err) {
      if (currentGen === fetchGeneration.current) {
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      // Only update shared flags if this is still the current generation
      if (currentGen === fetchGeneration.current) {
        setIsLoading(false)
        fetching.current = false
      }
    }
  }, [])

  useEffect(() => {
    // Bump generation to invalidate any in-flight fetch for the previous address,
    // then reset the guard so the new fetch can proceed immediately.
    fetchGeneration.current++
    fetching.current = false
    transactionsRef.current = { lukso: [], ethereum: [], base: [] }
    hasLoadedRef.current = false
    setNewTransactions([])
    // Clear stale data from previous address immediately so old transactions
    // are not shown while loading the new address (prevents stale state crash).
    setTransactions({ lukso: [], ethereum: [], base: [] })
    setStats({
      lukso: { chainKey: 'lukso', totalTransactions: 0, last24hTransactions: 0, lastActivityTimestamp: null, isLoading: true, error: null },
      ethereum: { chainKey: 'ethereum', totalTransactions: 0, last24hTransactions: 0, lastActivityTimestamp: null, isLoading: true, error: null },
      base: { chainKey: 'base', totalTransactions: 0, last24hTransactions: 0, lastActivityTimestamp: null, isLoading: true, error: null },
    })
    setBalances({ lukso: null, ethereum: null, base: null })
    setDailyActivity([])
    refresh()
    const interval = setInterval(refresh, 60_000) // auto-refresh every minute
    return () => clearInterval(interval)
  }, [trackedAddress, refresh])

  return { transactions, stats, balances, dailyActivity, lastUpdated, isLoading, error, refresh, dataVersion, newTransactions }
}
