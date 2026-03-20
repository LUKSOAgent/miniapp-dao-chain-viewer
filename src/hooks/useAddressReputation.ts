'use client'

/**
 * useAddressReputation — fetch and cache Blockscout address metadata
 * for reputation badge display (contract, token, proxy, labels).
 *
 * Uses LUKSO chain by default since that's the primary network.
 * Falls back gracefully if the fetch fails.
 */

import { useState, useEffect, useRef } from 'react'
import { fetchAddressStats } from '@/lib/blockscout'
import type { AddressReputation } from '@/components/ReputationBadge'

export type ReputationMap = Map<string, AddressReputation | null>

// Session-level cache (shared across hook instances)
const reputationCache = new Map<string, { data: AddressReputation | null; fetchedAt: number }>()
const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes

export function useAddressReputation(addresses: string[]): ReputationMap {
  const [reputation, setReputation] = useState<ReputationMap>(new Map())
  const fetchingRef = useRef(new Set<string>())

  useEffect(() => {
    if (addresses.length === 0) return

    const toFetch = addresses.filter((addr) => {
      if (!addr) return false
      const lower = addr.toLowerCase()
      const cached = reputationCache.get(lower)
      if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return false
      if (fetchingRef.current.has(lower)) return false
      return true
    })

    if (toFetch.length === 0) {
      // Populate from cache
      setReputation((prev) => {
        const next = new Map(prev)
        let changed = false
        for (const addr of addresses) {
          if (!addr) continue
          const lower = addr.toLowerCase()
          const cached = reputationCache.get(lower)
          if (cached && !prev.has(lower)) {
            next.set(lower, cached.data)
            changed = true
          }
        }
        return changed ? next : prev
      })
      return
    }

    for (const addr of toFetch) {
      fetchingRef.current.add(addr.toLowerCase())
    }

    // Fetch in small batches, lukso chain only
    const chunks: string[][] = []
    for (let i = 0; i < toFetch.length; i += 5) {
      chunks.push(toFetch.slice(i, i + 5))
    }

    ;(async () => {
      for (const chunk of chunks) {
        const results = await Promise.allSettled(
          chunk.map(async (addr) => {
            const lower = addr.toLowerCase()
            try {
              const stats = await fetchAddressStats('lukso', addr)
              const data: AddressReputation = {
                is_contract: stats.is_contract,
                implementation_address: stats.implementation_address,
                name: stats.name,
                token: stats.token ?? null,
                labels: stats.labels ?? null,
              }
              reputationCache.set(lower, { data, fetchedAt: Date.now() })
              fetchingRef.current.delete(lower)
              return { addr: lower, data }
            } catch {
              // Not on LUKSO or fetch failed — cache null to avoid re-fetching
              reputationCache.set(lower, { data: null, fetchedAt: Date.now() })
              fetchingRef.current.delete(lower)
              return { addr: lower, data: null }
            }
          })
        )

        setReputation((prev) => {
          const next = new Map(prev)
          for (const result of results) {
            if (result.status === 'fulfilled') {
              next.set(result.value.addr, result.value.data)
            }
          }
          return next
        })
      }
    })()
  }, [addresses.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  // Populate from cache on first render
  useEffect(() => {
    const fromCache = new Map<string, AddressReputation | null>()
    for (const addr of addresses) {
      if (!addr) continue
      const lower = addr.toLowerCase()
      const cached = reputationCache.get(lower)
      if (cached) fromCache.set(lower, cached.data)
    }
    if (fromCache.size > 0) {
      setReputation((prev) => {
        const next = new Map(prev)
        for (const [k, v] of fromCache) {
          if (!prev.has(k)) next.set(k, v)
        }
        return next
      })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return reputation
}
