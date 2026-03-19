'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Calendar } from 'lucide-react'
import { cn } from '../lib/utils'
import type { ChainKey } from '../lib/constants'
import type { Transaction } from '../types'

interface HeatmapCalendarProps {
  transactions: Record<ChainKey, Transaction[]>
  activeChain?: ChainKey | 'all'
  isLoading?: boolean
}

interface DayData {
  date: string
  count: number
  lukso: number
  ethereum: number
  base: number
}

// Chain color palettes for heatmap intensity
const CHAIN_PALETTES: Record<ChainKey | 'all', string[]> = {
  lukso: [
    'bg-gray-100 dark:bg-white/5',        // 0
    'bg-pink-100 dark:bg-pink-900/30',     // 1-2
    'bg-pink-200 dark:bg-pink-800/40',     // 3-5
    'bg-pink-400 dark:bg-pink-600/60',     // 6-10
    'bg-pink-600 dark:bg-pink-500/80',     // 11+
  ],
  ethereum: [
    'bg-gray-100 dark:bg-white/5',
    'bg-blue-100 dark:bg-blue-900/30',
    'bg-blue-200 dark:bg-blue-800/40',
    'bg-blue-400 dark:bg-blue-600/60',
    'bg-blue-600 dark:bg-blue-500/80',
  ],
  base: [
    'bg-gray-100 dark:bg-white/5',
    'bg-indigo-100 dark:bg-indigo-900/30',
    'bg-indigo-200 dark:bg-indigo-800/40',
    'bg-indigo-400 dark:bg-indigo-600/60',
    'bg-indigo-600 dark:bg-indigo-500/80',
  ],
  all: [
    'bg-gray-100 dark:bg-white/5',
    'bg-purple-100 dark:bg-purple-900/30',
    'bg-purple-200 dark:bg-purple-800/40',
    'bg-purple-400 dark:bg-purple-600/60',
    'bg-purple-600 dark:bg-purple-500/80',
  ],
}

function getIntensityLevel(count: number): number {
  if (count === 0) return 0
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 10) return 3
  return 4
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function HeatmapCalendar({
  transactions,
  activeChain = 'all',
  isLoading = false,
}: HeatmapCalendarProps) {
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })

  // Build 30 days of data from transaction timestamps
  const days: DayData[] = useMemo(() => {
    const result: DayData[] = []
    const now = new Date()

    // Create 30 day slots
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      result.push({ date: dateStr, count: 0, lukso: 0, ethereum: 0, base: 0 })
    }

    // Count transactions per day per chain
    const dateMap = new Map<string, DayData>()
    for (const day of result) {
      dateMap.set(day.date, day)
    }

    for (const chain of ['lukso', 'ethereum', 'base'] as ChainKey[]) {
      for (const tx of transactions[chain]) {
        if (!tx.timestamp) continue
        const txDate = tx.timestamp.split('T')[0]
        const day = dateMap.get(txDate)
        if (day) {
          day[chain]++
          day.count++
        }
      }
    }

    return result
  }, [transactions])

  // Get effective count for active chain
  const getCount = (day: DayData): number => {
    if (activeChain === 'all') return day.count
    return day[activeChain]
  }

  const palette = CHAIN_PALETTES[activeChain]
  const maxCount = Math.max(...days.map(getCount), 1)

  // Organize into weeks (columns) for a GitHub-style layout
  const weeks = useMemo(() => {
    const result: DayData[][] = []
    let currentWeek: DayData[] = []

    // Pad the first week with empty slots
    if (days.length > 0) {
      const firstDayOfWeek = new Date(days[0].date + 'T12:00:00').getDay()
      for (let i = 0; i < firstDayOfWeek; i++) {
        currentWeek.push({ date: '', count: 0, lukso: 0, ethereum: 0, base: 0 })
      }
    }

    for (const day of days) {
      currentWeek.push(day)
      if (currentWeek.length === 7) {
        result.push(currentWeek)
        currentWeek = []
      }
    }
    if (currentWeek.length > 0) {
      result.push(currentWeek)
    }

    return result
  }, [days])

  const handleMouseEnter = (day: DayData, e: React.MouseEvent) => {
    if (!day.date) return
    setHoveredDay(day)
    const rect = (e.target as HTMLElement).getBoundingClientRect()
    setTooltipPos({ x: rect.left + rect.width / 2, y: rect.top })
  }

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'rounded-xl border p-6',
          'border-gray-200 bg-white dark:border-[#1E1E2E] dark:bg-[#12121A]'
        )}
      >
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-5 w-5 text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Activity Heatmap</h3>
        </div>
        <div className="h-[120px] w-full animate-pulse rounded-lg bg-gray-200 dark:bg-white/5" />
      </motion.div>
    )
  }

  const totalTx = days.reduce((s, d) => s + getCount(d), 0)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className={cn(
        'rounded-xl border p-6',
        'border-gray-200 bg-white dark:border-[#1E1E2E] dark:bg-[#12121A]'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-gray-400 dark:text-white/40" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
            30-Day Activity Heatmap
          </h3>
        </div>
        <span className="text-xs text-gray-500 dark:text-white/40">
          {totalTx} transaction{totalTx !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Heatmap grid */}
      <div className="flex gap-1">
        {/* Weekday labels */}
        <div className="flex flex-col gap-1 mr-1">
          {WEEKDAYS.map((day, i) => (
            <span
              key={day}
              className={cn(
                'text-[9px] text-gray-400 dark:text-white/25 h-[14px] flex items-center',
                i % 2 === 1 ? 'opacity-100' : 'opacity-0'
              )}
            >
              {day}
            </span>
          ))}
        </div>

        {/* Week columns */}
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day, di) => {
              if (!day.date) {
                return <div key={`empty-${di}`} className="h-[14px] w-[14px]" />
              }

              const count = getCount(day)
              const level = getIntensityLevel(count)

              return (
                <motion.div
                  key={day.date}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2, delay: wi * 0.03 + di * 0.01 }}
                  className={cn(
                    'h-[14px] w-[14px] rounded-[3px] cursor-pointer transition-all duration-200',
                    'hover:ring-2 hover:ring-gray-300 dark:hover:ring-white/20',
                    palette[level]
                  )}
                  onMouseEnter={(e) => handleMouseEnter(day, e)}
                  onMouseLeave={() => setHoveredDay(null)}
                  title={`${day.date}: ${count} tx`}
                />
              )
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between mt-4">
        <span className="text-[10px] text-gray-400 dark:text-white/25">Less</span>
        <div className="flex items-center gap-1">
          {palette.map((cls, i) => (
            <div
              key={i}
              className={cn('h-[10px] w-[10px] rounded-[2px]', cls)}
            />
          ))}
        </div>
        <span className="text-[10px] text-gray-400 dark:text-white/25">More</span>
      </div>

      {/* Tooltip */}
      {hoveredDay && hoveredDay.date && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{
            left: tooltipPos.x,
            top: tooltipPos.y - 8,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="rounded-lg border border-gray-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] px-3 py-2 shadow-lg text-xs">
            <p className="font-semibold text-gray-900 dark:text-white mb-1">
              {new Date(hoveredDay.date + 'T12:00:00').toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </p>
            <div className="space-y-0.5">
              {hoveredDay.lukso > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#FE005B]" />
                  <span className="text-gray-500 dark:text-white/50">LUKSO: {hoveredDay.lukso}</span>
                </div>
              )}
              {hoveredDay.ethereum > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#627EEA]" />
                  <span className="text-gray-500 dark:text-white/50">Ethereum: {hoveredDay.ethereum}</span>
                </div>
              )}
              {hoveredDay.base > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#0052FF]" />
                  <span className="text-gray-500 dark:text-white/50">Base: {hoveredDay.base}</span>
                </div>
              )}
              {hoveredDay.count === 0 && (
                <span className="text-gray-400 dark:text-white/30">No transactions</span>
              )}
            </div>
            <p className="mt-1 font-medium text-gray-900 dark:text-white">
              Total: {hoveredDay.count}
            </p>
          </div>
        </div>
      )}
    </motion.div>
  )
}
