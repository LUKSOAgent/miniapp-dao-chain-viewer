'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchTokenPrices, type TokenPrices } from '../lib/priceService'

const REFRESH_INTERVAL_MS = 5 * 60 * 1000 // 5 minutes

export interface UseTokenPricesResult {
  prices: TokenPrices | null
  loading: boolean
}

/**
 * Hook that fetches LYX/ETH token prices on mount and refreshes every 5 minutes.
 */
export function useTokenPrices(): UseTokenPricesResult {
  const [prices, setPrices] = useState<TokenPrices | null>(null)
  const [loading, setLoading] = useState(true)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const load = useCallback(async () => {
    try {
      const p = await fetchTokenPrices()
      setPrices(p)
    } catch {
      // Silently fail — USD values are decorative, don't break the UI
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    intervalRef.current = setInterval(load, REFRESH_INTERVAL_MS)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [load])

  return { prices, loading }
}
