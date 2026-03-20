'use client'

import { useCallback, useEffect, useState } from 'react'
import { isValidAddress } from '../lib/postMessage'

export interface WatchlistEntry {
  address: string
  nickname: string
  savedAt: number
}

const STORAGE_KEY = 'dao-viewer:address-watchlist'
const MAX_WATCHLIST = 10

function shortAddr(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

function loadWatchlist(): WatchlistEntry[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, MAX_WATCHLIST) : []
  } catch {
    return []
  }
}

function persistWatchlist(entries: WatchlistEntry[]): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_WATCHLIST)))
  } catch {
    // localStorage may be blocked.
  }
}

export function useAddressWatchlist() {
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([])

  useEffect(() => {
    setWatchlist(loadWatchlist())
  }, [])

  const removeAddress = useCallback((address: string) => {
    setWatchlist((prev) => {
      const next = prev.filter((entry) => entry.address.toLowerCase() !== address.toLowerCase())
      persistWatchlist(next)
      return next
    })
  }, [])

  const addAddress = useCallback((address: string, nickname?: string) => {
    const normalized = address.trim()
    if (!isValidAddress(normalized)) return

    setWatchlist((prev) => {
      const existing = prev.find((entry) => entry.address.toLowerCase() === normalized.toLowerCase())
      const nextEntry: WatchlistEntry = {
        address: normalized,
        nickname: nickname?.trim() || existing?.nickname || shortAddr(normalized),
        savedAt: Date.now(),
      }
      const deduped = prev.filter((entry) => entry.address.toLowerCase() !== normalized.toLowerCase())
      const next = [nextEntry, ...deduped].slice(0, MAX_WATCHLIST)
      persistWatchlist(next)
      return next
    })
  }, [])

  const hasAddress = useCallback(
    (address: string) => watchlist.some((entry) => entry.address.toLowerCase() === address.toLowerCase()),
    [watchlist],
  )

  return {
    watchlist,
    addAddress,
    removeAddress,
    hasAddress,
    maxWatchlist: MAX_WATCHLIST,
  }
}
