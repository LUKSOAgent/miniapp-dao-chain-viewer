'use client'

import { useEffect, useState } from 'react'
import { resolveMethodName, extractSelector } from '../lib/methodResolver'
import type { Transaction } from '../types'

/**
 * Hook that resolves 4-byte method selectors for a list of transactions.
 *
 * Extracts unique selectors from tx.raw_input / tx.method fields,
 * resolves them via the 4byte.directory API (with caching), and returns
 * a Map of selector → full text_signature.
 *
 * @param transactions - Array of transactions to process
 * @returns Map<selector, full_signature> e.g. Map { "0xa9059cbb" → "transfer(address,uint256)" }
 */
export function useMethodLabels(transactions: Transaction[]): Map<string, string> {
  const [labelMap, setLabelMap] = useState<Map<string, string>>(new Map())

  useEffect(() => {
    if (transactions.length === 0) return

    // Extract unique selectors from the transaction list
    const selectors = new Set<string>()
    for (const tx of transactions) {
      const selectorsForTx = [
        tx.unwrappedExecution?.selector ?? null,
        extractSelector(tx.raw_input),
        extractSelector(tx.method),
      ]

      for (const sel of selectorsForTx) {
        if (sel) selectors.add(sel)
      }
    }

    if (selectors.size === 0) return

    let cancelled = false

    async function resolve() {
      const entries = await Promise.all(
        Array.from(selectors).map(async (sel) => {
          const sig = await resolveMethodName(sel)
          return [sel, sig] as const
        })
      )

      if (cancelled) return

      const map = new Map<string, string>()
      for (const [sel, sig] of entries) {
        if (sig) map.set(sel, sig)
      }
      setLabelMap(map)
    }

    resolve()

    return () => {
      cancelled = true
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions])

  return labelMap
}
