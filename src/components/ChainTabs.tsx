'use client'

import { motion } from 'framer-motion'
import { cn } from '../lib/utils'
import { CHAINS } from '../lib/constants'
import type { ChainKey } from '../types'

interface ChainTabsProps {
  activeTab: ChainKey
  onTabChange: (tab: ChainKey) => void
  txCounts: Record<ChainKey, number>
}

const CHAIN_KEYS: ChainKey[] = ['lukso', 'ethereum', 'base']

export function ChainTabs({ activeTab, onTabChange, txCounts }: ChainTabsProps) {
  return (
    <div className="relative">
      {/* Tab bar */}
      <div className="flex gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-dark-border dark:bg-dark-card/50 sm:gap-2">
        {CHAIN_KEYS.map((key) => {
          const chain = CHAINS[key]
          const isActive = activeTab === key
          const count = txCounts[key]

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
              {/* Active background */}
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
                    stiffness: 500,
                    damping: 35,
                  }}
                />
              )}

              {/* Chain icon */}
              <span className="relative z-10 flex items-center gap-1.5 sm:gap-2">
                <img
                  src={chain.logo}
                  alt={chain.name}
                  className="h-4 w-4 sm:h-5 sm:w-5"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                  }}
                />

                {/* Chain name - hidden on very small screens */}
                <span className="hidden xs:inline sm:inline">{chain.name}</span>

                {/* Count badge */}
                {count > 0 && (
                  <span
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
                  >
                    {count > 999 ? '999+' : count}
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
            backgroundColor: CHAINS[activeTab].color,
          }}
          transition={{ duration: 0.3 }}
          style={{
            boxShadow: `0 0 8px ${CHAINS[activeTab].color}60`,
          }}
        />
      </div>
    </div>
  )
}
