'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { GitCommit } from 'lucide-react'
import { cn } from '../lib/utils'
import type { ChainKey } from '../lib/constants'
import type { Transaction } from '../types'

interface ContributionGridProps {
  transactions: Record<ChainKey, Transaction[]>
  activeChain?: ChainKey | 'all'
  isLoading?: boolean
  /** Number of weeks to display (default 26 = ~6 months like GitHub) */
  weeks?: number
}

interface DayData {
  date: string
  count: number
  lukso: number
  ethereum: number
  base: number
  /** Day of week 0=Sun..6=Sat */
  dow: number
  /** Whether this is a real day (vs padding) */
  real: boolean
}

// Chain color palettes — 5 intensity levels (0..4), inline style for reliability
const CHAIN_COLORS: Record<ChainKey | 'all', string[]> = {
  lukso:    ['#ebedf0', '#ffd6e7', '#ff85b3', '#fe3d80', '#FE005B'],
  ethereum: ['#ebedf0', '#c8d5f8', '#8da4f0', '#627EEA', '#3d60d4'],
  base:     ['#ebedf0', '#b3caff', '#4d7fff', '#0052FF', '#0040cc'],
  all:      ['#ebedf0', '#d1b3ff', '#9966ff', '#7c3aed', '#5b21b6'],
}
const DARK_CHAIN_COLORS: Record<ChainKey | 'all', string[]> = {
  lukso:    ['#161b22', '#3d0018', '#7a0036', '#be0055', '#FE005B'],
  ethereum: ['#161b22', '#1a2340', '#2e4080', '#4a64c8', '#627EEA'],
  base:     ['#161b22', '#001a52', '#003399', '#0047e0', '#0052FF'],
  all:      ['#161b22', '#1a0040', '#3b0080', '#6020c0', '#7c3aed'],
}

function getIntensityLevel(count: number, max: number): number {
  if (count === 0 || max === 0) return 0
  const ratio = count / max
  if (ratio <= 0.15) return 1
  if (ratio <= 0.4) return 2
  if (ratio <= 0.7) return 3
  return 4
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
// Only show Mon, Wed, Fri labels to match GitHub
const SHOW_WEEKDAY = [false, true, false, true, false, true, false]

export function ContributionGrid({
  transactions,
  activeChain = 'all',
  isLoading = false,
  weeks = 26,
}: ContributionGridProps) {
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })
  const [isDark, setIsDark] = useState(false)

  // Detect dark mode
  useMemo(() => {
    if (typeof window !== 'undefined') {
      setIsDark(document.documentElement.classList.contains('dark'))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Build grid data: weeks columns × 7 rows
  const { grid, monthLabels, maxCount, totalTx } = useMemo(() => {
    const today = new Date()
    today.setHours(23, 59, 59, 999)

    // Total days = weeks * 7
    const totalDays = weeks * 7
    const startDate = new Date(today)
    startDate.setDate(startDate.getDate() - totalDays + 1)

    // Align start to Sunday
    const startDow = startDate.getDay() // 0=Sun
    startDate.setDate(startDate.getDate() - startDow)

    // Build date map from transactions
    const dateMap = new Map<string, { lukso: number; ethereum: number; base: number }>()

    for (const chain of ['lukso', 'ethereum', 'base'] as ChainKey[]) {
      for (const tx of transactions[chain]) {
        if (!tx.timestamp) continue
        const dateStr = tx.timestamp.split('T')[0]
        if (!dateMap.has(dateStr)) {
          dateMap.set(dateStr, { lukso: 0, ethereum: 0, base: 0 })
        }
        dateMap.get(dateStr)![chain]++
      }
    }

    // Generate all days from startDate, filling totalDays + possible padding
    // We want exactly `weeks` columns, each with 7 days
    const allDays: DayData[] = []
    const now = new Date()
    now.setHours(23, 59, 59, 999)

    const gridStart = new Date(startDate)
    const totalSlots = weeks * 7

    for (let i = 0; i < totalSlots; i++) {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      const dateStr = d.toISOString().split('T')[0]
      const isReal = d <= now
      const txData = dateMap.get(dateStr) ?? { lukso: 0, ethereum: 0, base: 0 }
      const count = txData.lukso + txData.ethereum + txData.base

      allDays.push({
        date: dateStr,
        count: isReal ? count : 0,
        lukso: isReal ? txData.lukso : 0,
        ethereum: isReal ? txData.ethereum : 0,
        base: isReal ? txData.base : 0,
        dow: d.getDay(),
        real: isReal,
      })
    }

    // Group into weeks (columns)
    const grid: DayData[][] = []
    for (let w = 0; w < weeks; w++) {
      grid.push(allDays.slice(w * 7, w * 7 + 7))
    }

    // Month labels: find which week column each month starts in
    const monthLabels: Array<{ week: number; label: string }> = []
    let lastMonth = -1
    for (let w = 0; w < grid.length; w++) {
      const firstRealDay = grid[w].find((d) => d.real)
      if (!firstRealDay) continue
      const d = new Date(firstRealDay.date + 'T12:00:00')
      const month = d.getMonth()
      if (month !== lastMonth) {
        lastMonth = month
        monthLabels.push({
          week: w,
          label: d.toLocaleDateString('en-US', { month: 'short' }),
        })
      }
    }

    // Get effective count per day based on active chain
    const getEffectiveCount = (day: DayData): number => {
      if (activeChain === 'all') return day.count
      return day[activeChain]
    }

    const maxCount = Math.max(...allDays.map(getEffectiveCount), 1)
    const totalTx = allDays.reduce((s, d) => s + getEffectiveCount(d), 0)

    return { grid, monthLabels, maxCount, totalTx }
  }, [transactions, activeChain, weeks])

  const colors = isDark ? DARK_CHAIN_COLORS[activeChain] : CHAIN_COLORS[activeChain]

  const getEffectiveCount = (day: DayData): number => {
    if (activeChain === 'all') return day.count
    return day[activeChain]
  }

  const handleMouseEnter = (day: DayData, e: React.MouseEvent) => {
    if (!day.real) return
    setHoveredDay(day)
    const rect = (e.target as HTMLElement).getBoundingClientRect()
    setTooltipPos({ x: rect.left + rect.width / 2, y: rect.top })
  }

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-gray-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-5"
      >
        <div className="flex items-center gap-2 mb-4">
          <GitCommit className="h-5 w-5 text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">On-Chain Activity</h3>
        </div>
        <div className="h-[130px] w-full animate-pulse rounded-lg bg-gray-200 dark:bg-white/5" />
      </motion.div>
    )
  }

  const chainLabel =
    activeChain === 'all'
      ? 'all chains'
      : activeChain === 'lukso'
      ? 'LUKSO'
      : activeChain === 'ethereum'
      ? 'Ethereum'
      : 'Base'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="rounded-xl border border-gray-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <GitCommit className="h-5 w-5 text-gray-400 dark:text-white/40" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
            On-Chain Activity
          </h3>
        </div>
        <span className="text-xs text-gray-500 dark:text-white/40">
          {totalTx} transaction{totalTx !== 1 ? 's' : ''} on {chainLabel}
        </span>
      </div>

      {/* Grid wrapper — full width, scrollable on very small screens */}
      <div className="w-full overflow-x-auto">
        <div className="min-w-0" style={{ minWidth: 'min(100%, 300px)' }}>
          {/* Month labels row */}
          <div className="flex mb-1 pl-8">
            {Array.from({ length: weeks }, (_, w) => {
              const label = monthLabels.find((m) => m.week === w)
              return (
                <div
                  key={w}
                  className="text-[10px] text-gray-400 dark:text-white/30 leading-none"
                  style={{ flex: '1 1 0%', minWidth: 0 }}
                >
                  {label ? label.label : ''}
                </div>
              )
            })}
          </div>

          {/* Main grid: weekday labels + week columns */}
          <div className="flex gap-0">
            {/* Weekday labels column */}
            <div className="flex flex-col mr-1" style={{ width: '28px', flexShrink: 0 }}>
              {WEEKDAY_LABELS.map((day, i) => (
                <div
                  key={day}
                  className="text-[10px] text-gray-400 dark:text-white/30 flex items-center"
                  style={{ flex: '1 1 0%', minHeight: '13px', opacity: SHOW_WEEKDAY[i] ? 1 : 0 }}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Week columns */}
            <div className="flex flex-1 min-w-0 gap-[3px]">
              {grid.map((week, wi) => (
                <div
                  key={wi}
                  className="flex flex-col flex-1 min-w-0 gap-[3px]"
                >
                  {week.map((day, di) => {
                    if (!day.real) {
                      return (
                        <div
                          key={`empty-${wi}-${di}`}
                          className="flex-1"
                          style={{ minHeight: '13px', borderRadius: '2px', backgroundColor: 'transparent' }}
                        />
                      )
                    }

                    const count = getEffectiveCount(day)
                    const level = getIntensityLevel(count, maxCount)
                    const bg = colors[level]

                    return (
                      <motion.div
                        key={day.date}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.15, delay: wi * 0.01 }}
                        style={{
                          flex: '1 1 0%',
                          minHeight: '13px',
                          backgroundColor: bg,
                          borderRadius: '2px',
                          cursor: 'pointer',
                          transition: 'transform 0.1s, box-shadow 0.1s',
                        }}
                        onMouseEnter={(e) => handleMouseEnter(day, e)}
                        onMouseLeave={() => setHoveredDay(null)}
                        title={`${day.date}: ${count} tx`}
                        whileHover={{ scale: 1.3 }}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end mt-3 gap-1.5">
        <span className="text-[10px] text-gray-400 dark:text-white/25 mr-1">Less</span>
        {colors.map((color, i) => (
          <div
            key={i}
            className="rounded-[2px]"
            style={{ width: '10px', height: '10px', backgroundColor: color }}
          />
        ))}
        <span className="text-[10px] text-gray-400 dark:text-white/25 ml-1">More</span>
      </div>

      {/* Tooltip (fixed, pointer-events-none) */}
      {hoveredDay && hoveredDay.real && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{
            left: tooltipPos.x,
            top: tooltipPos.y - 8,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="rounded-lg border border-gray-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] px-3 py-2 shadow-xl text-xs whitespace-nowrap">
            <p className="font-semibold text-gray-900 dark:text-white mb-1">
              {new Date(hoveredDay.date + 'T12:00:00').toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
            <div className="space-y-0.5">
              {hoveredDay.lukso > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: '#FE005B' }} />
                  <span className="text-gray-500 dark:text-white/50">LUKSO: {hoveredDay.lukso}</span>
                </div>
              )}
              {hoveredDay.ethereum > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: '#627EEA' }} />
                  <span className="text-gray-500 dark:text-white/50">Ethereum: {hoveredDay.ethereum}</span>
                </div>
              )}
              {hoveredDay.base > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: '#0052FF' }} />
                  <span className="text-gray-500 dark:text-white/50">Base: {hoveredDay.base}</span>
                </div>
              )}
              {hoveredDay.count === 0 && (
                <span className="text-gray-400 dark:text-white/30">No transactions</span>
              )}
            </div>
            {hoveredDay.count > 0 && (
              <p className="mt-1 font-medium text-gray-900 dark:text-white">
                Total: {hoveredDay.count}
              </p>
            )}
          </div>
        </div>
      )}
    </motion.div>
  )
}
