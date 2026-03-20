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

const CHAIN_PALETTES: Record<ChainKey | 'all', string[]> = {
  lukso: ['bg-gray-100 dark:bg-[#161b22]', 'bg-green-100 dark:bg-[#0e4429]', 'bg-green-300 dark:bg-[#006d32]', 'bg-green-500 dark:bg-[#26a641]', 'bg-green-700 dark:bg-[#39d353]'],
  ethereum: ['bg-gray-100 dark:bg-[#161b22]', 'bg-green-100 dark:bg-[#0e4429]', 'bg-green-300 dark:bg-[#006d32]', 'bg-green-500 dark:bg-[#26a641]', 'bg-green-700 dark:bg-[#39d353]'],
  base: ['bg-gray-100 dark:bg-[#161b22]', 'bg-green-100 dark:bg-[#0e4429]', 'bg-green-300 dark:bg-[#006d32]', 'bg-green-500 dark:bg-[#26a641]', 'bg-green-700 dark:bg-[#39d353]'],
  all: ['bg-gray-100 dark:bg-[#161b22]', 'bg-green-100 dark:bg-[#0e4429]', 'bg-green-300 dark:bg-[#006d32]', 'bg-green-500 dark:bg-[#26a641]', 'bg-green-700 dark:bg-[#39d353]'],
}

const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', '']
const CELL_SIZE = 11
const CELL_GAP = 2
const GRID_HEIGHT = CELL_SIZE * 7 + CELL_GAP * 6

function getIntensityLevel(count: number): number {
  if (count === 0) return 0
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 10) return 3
  return 4
}

function getUtcDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

function getMonday(date: Date): Date {
  const d = getUtcDateOnly(date)
  const day = d.getUTCDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setUTCDate(d.getUTCDate() + diff)
  return d
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function HeatmapCalendar({ transactions, activeChain = 'all', isLoading = false }: HeatmapCalendarProps) {
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })

  const { weeks, monthLabels, totalTx } = useMemo(() => {
    const now = getUtcDateOnly(new Date())
    const currentWeekStart = getMonday(now)
    const firstWeekStart = new Date(currentWeekStart)
    firstWeekStart.setUTCDate(firstWeekStart.getUTCDate() - 51 * 7)

    const days: DayData[] = []
    const dateMap = new Map<string, DayData>()

    for (let week = 0; week < 52; week++) {
      for (let day = 0; day < 7; day++) {
        const date = new Date(firstWeekStart)
        date.setUTCDate(firstWeekStart.getUTCDate() + week * 7 + day)
        const dateStr = isoDate(date)
        const dayData: DayData = { date: dateStr, count: 0, lukso: 0, ethereum: 0, base: 0 }
        days.push(dayData)
        dateMap.set(dateStr, dayData)
      }
    }

    for (const chain of ['lukso', 'ethereum', 'base'] as ChainKey[]) {
      for (const tx of transactions[chain]) {
        if (!tx.timestamp) continue
        const txDate = tx.timestamp.slice(0, 10)
        const day = dateMap.get(txDate)
        if (!day) continue
        day[chain] += 1
        day.count += 1
      }
    }

    const weeksResult: DayData[][] = []
    for (let week = 0; week < 52; week++) {
      weeksResult.push(days.slice(week * 7, week * 7 + 7))
    }

    const monthLabelResult: Array<{ label: string; weekIndex: number }> = []
    let lastMonth = ''
    for (let week = 0; week < 52; week++) {
      const firstDay = weeksResult[week][0]
      const date = new Date(`${firstDay.date}T00:00:00Z`)
      const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
      const yearMonth = `${date.getUTCFullYear()}-${date.getUTCMonth()}`
      if (yearMonth !== lastMonth) {
        monthLabelResult.push({ label: month, weekIndex: week })
        lastMonth = yearMonth
      }
    }

    const getCount = (day: DayData) => (activeChain === 'all' ? day.count : day[activeChain])
    const total = days.reduce((sum, day) => sum + getCount(day), 0)

    return { weeks: weeksResult, monthLabels: monthLabelResult, totalTx: total }
  }, [transactions, activeChain])

  const getCount = (day: DayData): number => (activeChain === 'all' ? day.count : day[activeChain])
  const palette = CHAIN_PALETTES[activeChain]

  const handleMouseEnter = (day: DayData, e: React.MouseEvent<HTMLDivElement>) => {
    setHoveredDay(day)
    const rect = e.currentTarget.getBoundingClientRect()
    setTooltipPos({ x: rect.left + rect.width / 2, y: rect.top })
  }

  if (isLoading) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={cn('rounded-xl border p-6', 'border-gray-200 bg-white dark:border-[#1E1E2E] dark:bg-[#12121A]')}>
        <div className="mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Activity Heatmap</h3>
        </div>
        <div className="h-[180px] w-full animate-pulse rounded-lg bg-gray-200 dark:bg-white/5" />
      </motion.div>
    )
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className={cn('rounded-xl border p-6', 'border-gray-200 bg-white dark:border-[#1E1E2E] dark:bg-[#12121A]')}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Calendar className="mt-0.5 h-5 w-5 text-gray-400 dark:text-white/40" />
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">{totalTx.toLocaleString()} transaction{totalTx !== 1 ? 's' : ''} in the last year</h3>
            <p className="text-xs text-gray-500 dark:text-white/40">GitHub-style daily activity view across the last 52 weeks</p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          <div className="flex gap-2">
            <div className="w-7 shrink-0" />
            <div className="relative flex-1" style={{ height: 18 }}>
              {monthLabels.map((month) => (
                <span key={`${month.label}-${month.weekIndex}`} className="absolute top-0 text-[10px] text-gray-400 dark:text-white/30" style={{ left: month.weekIndex * (CELL_SIZE + CELL_GAP) }}>
                  {month.label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-2 flex gap-2">
            <div className="flex w-7 shrink-0 flex-col justify-between pr-1 text-[10px] leading-none text-gray-400 dark:text-white/30" style={{ height: GRID_HEIGHT }}>
              {WEEKDAY_LABELS.map((label, index) => (
                <div key={`${label || 'blank'}-${index}`} className="flex items-center" style={{ height: CELL_SIZE }}>
                  {label}
                </div>
              ))}
            </div>

            <div className="flex-1">
              <div className="flex justify-end gap-[2px]" style={{ height: GRID_HEIGHT }}>
                {weeks.map((week, weekIndex) => (
                  <div key={weekIndex} className="flex flex-col gap-[2px]">
                    {week.map((day) => {
                      const count = getCount(day)
                      const level = getIntensityLevel(count)
                      const tooltipDate = new Date(`${day.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

                      return (
                        <motion.div
                          key={day.date}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.15, delay: Math.min(weekIndex * 0.005, 0.2) }}
                          className={cn('rounded-[2px] border border-black/[0.04] dark:border-white/[0.06] cursor-pointer transition-all duration-150', 'hover:scale-110 hover:ring-1 hover:ring-gray-400/50 dark:hover:ring-white/30', palette[level])}
                          style={{ width: CELL_SIZE, height: CELL_SIZE }}
                          onMouseEnter={(e) => handleMouseEnter(day, e)}
                          onMouseLeave={() => setHoveredDay(null)}
                          title={`${tooltipDate}: ${count} transaction${count !== 1 ? 's' : ''}`}
                        />
                      )
                    })}
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 text-[10px] text-gray-400 dark:text-white/30">
                <span>Less</span>
                <div className="flex items-center gap-1">
                  {palette.map((cls, index) => (
                    <div key={index} className={cn('rounded-[2px]', cls)} style={{ width: 10, height: 10 }} />
                  ))}
                </div>
                <span>More</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {hoveredDay && (
        <div className="fixed z-50 pointer-events-none" style={{ left: tooltipPos.x, top: tooltipPos.y - 8, transform: 'translate(-50%, -100%)' }}>
          <div className="min-w-[180px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-[#1E1E2E] dark:bg-[#12121A]">
            <p className="mb-1 font-semibold text-gray-900 dark:text-white">{new Date(`${hoveredDay.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</p>
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-3"><span className="text-gray-500 dark:text-white/50">Total</span><span className="font-medium text-gray-900 dark:text-white">{hoveredDay.count}</span></div>
              <div className="flex items-center justify-between gap-3"><span className="text-gray-500 dark:text-white/50">LUKSO</span><span className="font-medium text-gray-900 dark:text-white">{hoveredDay.lukso}</span></div>
              <div className="flex items-center justify-between gap-3"><span className="text-gray-500 dark:text-white/50">Ethereum</span><span className="font-medium text-gray-900 dark:text-white">{hoveredDay.ethereum}</span></div>
              <div className="flex items-center justify-between gap-3"><span className="text-gray-500 dark:text-white/50">Base</span><span className="font-medium text-gray-900 dark:text-white">{hoveredDay.base}</span></div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}
