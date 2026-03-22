'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey } from '../types'

// ── Inline chain logo SVGs ──────────────────────────────────────────────────

function LuksoLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="16" fill="#FE005B" />
      <path
        d="M16 8L10 13V19L16 24L22 19V13L16 8Z"
        fill="white"
        fillOpacity="0.9"
      />
    </svg>
  )
}

function EthereumLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="16" fill="#627EEA" />
      <path d="M16 5L16 13.2L22.5 16.1L16 5Z" fill="white" fillOpacity="0.6" />
      <path d="M16 5L9.5 16.1L16 13.2L16 5Z" fill="white" />
      <path d="M16 21.9L16 27L22.5 17.5L16 21.9Z" fill="white" fillOpacity="0.6" />
      <path d="M16 27L16 21.9L9.5 17.5L16 27Z" fill="white" />
      <path d="M16 20.6L22.5 16.1L16 13.2L16 20.6Z" fill="white" fillOpacity="0.2" />
      <path d="M9.5 16.1L16 20.6L16 13.2L9.5 16.1Z" fill="white" fillOpacity="0.6" />
    </svg>
  )
}

function BaseLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="16" fill="#0052FF" />
      <path
        d="M16 26C21.5228 26 26 21.5228 26 16C26 10.4772 21.5228 6 16 6C10.7533 6 6.44886 9.94668 6.04102 15H19V17H6.04102C6.44886 22.0533 10.7533 26 16 26Z"
        fill="white"
      />
    </svg>
  )
}

const CHAIN_LOGOS: Record<ChainKey, React.ComponentType<{ className?: string }>> = {
  lukso: LuksoLogo,
  ethereum: EthereumLogo,
  base: BaseLogo,
}

// ── Types ───────────────────────────────────────────────────────────────────

/** Extended tab type that includes 'all' for unified cross-chain view */
export type TabKey = ChainKey | 'all'

interface ChainTabsProps {
  activeTab: TabKey
  onTabChange: (tab: TabKey) => void
  txCounts: Record<ChainKey, number>
  showAllTab?: boolean
}

const CHAIN_KEYS: ChainKey[] = ['lukso', 'ethereum', 'base']

function AllChainsLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="16" r="6" fill="#FE005B" opacity="0.8" />
      <circle cx="22" cy="16" r="6" fill="#0052FF" opacity="0.8" />
      <circle cx="16" cy="10" r="6" fill="#627EEA" opacity="0.8" />
    </svg>
  )
}

export function ChainTabs({ activeTab, onTabChange, txCounts, showAllTab = true }: ChainTabsProps) {
  const [prevCounts, setPrevCounts] = useState<Record<ChainKey, number>>(txCounts)
  const [pulsing, setPulsing] = useState<Record<string, boolean>>({
    all: false,
    lukso: false,
    ethereum: false,
    base: false,
  })
  const isFirstRender = useRef(true)

  const totalCount = CHAIN_KEYS.reduce((sum, key) => sum + txCounts[key], 0)

  // Detect new transactions and trigger pulse
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      setPrevCounts(txCounts)
      return
    }

    const newPulsing: Record<string, boolean> = { all: false, lukso: false, ethereum: false, base: false }
    let anyPulse = false

    for (const key of CHAIN_KEYS) {
      if (txCounts[key] > prevCounts[key]) {
        newPulsing[key] = true
        newPulsing['all'] = true
        anyPulse = true
      }
    }

    if (anyPulse) {
      setPulsing(newPulsing)
      const timer = setTimeout(() => {
        setPulsing({ all: false, lukso: false, ethereum: false, base: false })
      }, 2000)
      setPrevCounts(txCounts)
      return () => clearTimeout(timer)
    }
  }, [txCounts, prevCounts])

  return (
    <div className="relative">
      {/* Tab bar */}
      <div className="flex gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-dark-border dark:bg-dark-card/50 sm:gap-2">
        {/* "All Chains" tab */}
        {showAllTab && (() => {
          const isActive = activeTab === 'all'
          const isPulsing = pulsing['all']
          const allColor = '#8B5CF6' // purple for the unified view

          return (
            <button
              key="all"
              onClick={() => onTabChange('all')}
              className={cn(
                'relative flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors sm:gap-2 sm:px-4',
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground/80'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-dark-bg"
                  style={{
                    boxShadow: `0 0 20px ${allColor}15`,
                    border: `1px solid ${allColor}30`,
                  }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              {isActive && (
                <motion.div
                  layoutId="activeTabAccent"
                  className="absolute -bottom-0.5 left-1/4 right-1/4 h-[2px] rounded-full"
                  style={{
                    backgroundColor: allColor,
                    boxShadow: `0 0 8px ${allColor}80`,
                  }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1 sm:gap-2">
                <AllChainsLogo className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-[11px] xs:text-sm">All</span>
                {totalCount > 0 && (
                  <span className="relative">
                    <motion.span
                      className={cn(
                        'inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none',
                        isActive
                          ? 'text-white'
                          : 'bg-gray-200 text-gray-600 dark:bg-dark-border dark:text-gray-400'
                      )}
                      style={isActive ? { backgroundColor: allColor } : undefined}
                      animate={isPulsing ? { scale: [1, 1.25, 1] } : {}}
                      transition={{ duration: 0.6, repeat: isPulsing ? 2 : 0, ease: 'easeInOut' }}
                    >
                      {totalCount > 999 ? '999+' : totalCount}
                    </motion.span>
                    {isPulsing && (
                      <motion.span
                        className="absolute inset-0 rounded-full"
                        style={{ border: `2px solid ${allColor}` }}
                        initial={{ opacity: 0.8, scale: 1 }}
                        animate={{ opacity: 0, scale: 1.8 }}
                        transition={{ duration: 1, repeat: 2, ease: 'easeOut' }}
                      />
                    )}
                  </span>
                )}
              </span>
            </button>
          )
        })()}

        {/* Per-chain tabs */}
        {CHAIN_KEYS.map((key) => {
          const chain = CHAINS[key]
          const isActive = activeTab === key
          const count = txCounts[key]
          const Logo = CHAIN_LOGOS[key]
          const isPulsing = pulsing[key]

          return (
            <button
              key={key}
              onClick={() => onTabChange(key)}
              className={cn(
                'relative flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors sm:gap-2 sm:px-4',
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground/80'
              )}
            >
              {/* Active background with sliding animation */}
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-dark-bg"
                  style={{
                    boxShadow: `0 0 20px ${chain.color}15`,
                    border: `1px solid ${chain.color}30`,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 30,
                  }}
                />
              )}

              {/* Active bottom accent bar */}
              {isActive && (
                <motion.div
                  layoutId="activeTabAccent"
                  className="absolute -bottom-0.5 left-1/4 right-1/4 h-[2px] rounded-full"
                  style={{
                    backgroundColor: chain.color,
                    boxShadow: `0 0 8px ${chain.color}80`,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 30,
                  }}
                />
              )}

              {/* Chain content */}
              <span className="relative z-10 flex items-center gap-1 sm:gap-2">
                {/* SVG chain logo */}
                <Logo className="h-4 w-4 sm:h-5 sm:w-5" />

                {/* Chain name — always visible, abbreviated on mobile */}
                <span className="text-[11px] xs:text-sm">
                  <span className="xs:hidden">{chain.shortLabel}</span>
                  <span className="hidden xs:inline">{chain.name}</span>
                </span>

                {/* Count badge with pulse animation */}
                {count > 0 && (
                  <span className="relative">
                    <motion.span
                      className={cn(
                        'inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none',
                        isActive
                          ? 'text-white'
                          : 'bg-gray-200 text-gray-600 dark:bg-dark-border dark:text-gray-400'
                      )}
                      style={
                        isActive
                          ? { backgroundColor: chain.color }
                          : undefined
                      }
                      animate={isPulsing ? {
                        scale: [1, 1.25, 1],
                      } : {}}
                      transition={{
                        duration: 0.6,
                        repeat: isPulsing ? 2 : 0,
                        ease: 'easeInOut',
                      }}
                    >
                      {count > 999 ? '999+' : count}
                    </motion.span>

                    {/* Pulse ring animation */}
                    {isPulsing && (
                      <motion.span
                        className="absolute inset-0 rounded-full"
                        style={{
                          border: `2px solid ${chain.color}`,
                        }}
                        initial={{ opacity: 0.8, scale: 1 }}
                        animate={{ opacity: 0, scale: 1.8 }}
                        transition={{
                          duration: 1,
                          repeat: 2,
                          ease: 'easeOut',
                        }}
                      />
                    )}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      {/* Active chain color indicator line */}
      <div className="mt-1 flex justify-center">
        <motion.div
          className="h-0.5 w-12 rounded-full"
          animate={{
            backgroundColor: activeTab === 'all' ? '#8B5CF6' : CHAINS[activeTab].color,
          }}
          transition={{ duration: 0.3 }}
          style={{
            boxShadow: `0 0 8px ${activeTab === 'all' ? '#8B5CF6' : CHAINS[activeTab].color}60`,
          }}
        />
      </div>
    </div>
  )
}
