'use client'

import type { ChainKey } from '../types'

export type GridTheme = 'light' | 'dark'

export type InboundGridMessage =
  | { type: 'SET_ADDRESS'; address: string }
  | { type: 'SET_THEME'; theme: GridTheme }

export type OutboundGridMessage =
  | { type: 'READY' }
  | { type: 'NEW_TX'; chain: ChainKey; hash: string; count: number }
  | { type: 'ADDRESS_CHANGED'; address: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isValidAddress(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value)
}

export function isInboundGridMessage(data: unknown): data is InboundGridMessage {
  if (!isRecord(data) || typeof data.type !== 'string') return false

  if (data.type === 'SET_ADDRESS') {
    return typeof data.address === 'string' && isValidAddress(data.address)
  }

  if (data.type === 'SET_THEME') {
    return data.theme === 'dark' || data.theme === 'light'
  }

  return false
}

export function postToParent(message: OutboundGridMessage): void {
  if (typeof window === 'undefined') return
  if (window.parent === window) return

  window.parent.postMessage(message, '*')
}

export function subscribeToGridMessages(
  handler: (message: InboundGridMessage, event: MessageEvent<unknown>) => void,
): () => void {
  if (typeof window === 'undefined') return () => {}

  const listener = (event: MessageEvent<unknown>) => {
    if (!isInboundGridMessage(event.data)) return
    handler(event.data, event)
  }

  window.addEventListener('message', listener)
  return () => window.removeEventListener('message', listener)
}
