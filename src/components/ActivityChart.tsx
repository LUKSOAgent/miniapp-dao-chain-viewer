'use client'

import { useMemo } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { motion } from 'framer-motion'
import { BarChart3 } from 'lucide-react'
import { CHAINS } from '../lib/constants'
import type { DailyActivity } from '../types'
import { useTheme } from './ThemeProvider'
import { cn } from '../lib/utils'

// ── Custom Tooltip ──────────────────────────────────────────────────────────

interface TooltipPayload {
  name: string
  value: number
  color: string
  dataKey: string
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}) {
  if (!active || !payload || payload.length === 0) return null

  const total = payload.reduce((sum, p) => sum + (p.value ?? 0), 0)

  // Format date label
  const dateStr = label
    ? new Date(label + 'T12:00:00').toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    : ''

  return (
    <div className="rounded-lg border border-gray-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur dark:border-dark-border dark:bg-dark-card/95">
      <p className="mb-2 text-xs font-medium text-muted-foreground">{dateStr}</p>
      <div className="space-y-1.5">
        {payload.map((entry) => {
          const chainKey = entry.dataKey as keyof typeof CHAINS
          const chain = CHAINS[chainKey]
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: chain?.color ?? entry.color }}
                />
                <span className="text-xs text-foreground">
                  {chain?.name ?? entry.name}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-foreground">
                {entry.value}
              </span>
            </div>
          )
        })}
      </div>
      <div className="mt-2 border-t border-gray-200 pt-2 dark:border-dark-border">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="font-mono text-xs font-bold text-foreground">{total}</span>
        </div>
      </div>
    </div>
  )
}

// ── Custom Legend ───────────────────────────────────────────────────────────

function CustomLegend({ payload }: { payload?: Array<{ value: string; color: string; dataKey?: string }> }) {
  if (!payload) return null

  return (
    <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
      {payload.map((entry) => {
        const chainKey = (entry.dataKey ?? entry.value.toLowerCase()) as keyof typeof CHAINS
        const chain = CHAINS[chainKey]
        return (
          <div key={entry.value} className="flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: chain?.color ?? entry.color }}
            />
            <span className="text-xs text-muted-foreground">
              {chain?.name ?? entry.value}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ── Main Component ──────────────────────────────────────────────────────────

interface ActivityChartProps {
  data: DailyActivity[]
  isLoading?: boolean
}

export function ActivityChart({ data, isLoading }: ActivityChartProps) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const gridColor = isDark ? '#1E1E2E' : '#e5e7eb'
  const textColor = isDark ? '#9ca3af' : '#6b7280'

  // Format X axis labels
  const formattedData = useMemo(() => {
    return data.map((d) => ({
      ...d,
      label: new Date(d.date + 'T12:00:00').toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    }))
  }, [data])

  const hasData = data.some((d) => d.lukso > 0 || d.ethereum > 0 || d.base > 0)

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'rounded-xl border p-6',
          'border-gray-200 bg-white dark:border-dark-border dark:bg-dark-card'
        )}
      >
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Activity Overview</h3>
        </div>
        <div className="mt-6 flex h-[280px] items-center justify-center">
          <div className="h-48 w-full animate-pulse rounded-lg bg-gray-200 dark:bg-dark-border" />
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className={cn(
        'rounded-xl border p-6',
        'border-gray-200 bg-white dark:border-dark-border dark:bg-dark-card'
      )}
    >
      {/* Header */}
      <div className="mb-6 flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">7-Day Activity</h3>
        <span className="ml-auto text-xs text-muted-foreground">Transactions per day</span>
      </div>

      {/* Chart */}
      {!hasData ? (
        <div className="flex h-[280px] items-center justify-center">
          <p className="text-sm text-muted-foreground">No activity in the last 7 days</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={formattedData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <defs>
              {/* LUKSO gradient */}
              <linearGradient id="gradLukso" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHAINS.lukso.color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={CHAINS.lukso.color} stopOpacity={0} />
              </linearGradient>
              {/* Ethereum gradient */}
              <linearGradient id="gradEthereum" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHAINS.ethereum.color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={CHAINS.ethereum.color} stopOpacity={0} />
              </linearGradient>
              {/* Base gradient */}
              <linearGradient id="gradBase" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHAINS.base.color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={CHAINS.base.color} stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke={gridColor}
              vertical={false}
            />

            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: textColor }}
              tickLine={false}
              axisLine={{ stroke: gridColor }}
            />

            <YAxis
              tick={{ fontSize: 11, fill: textColor }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />

            <Tooltip content={<CustomTooltip />} />
            <Legend content={<CustomLegend />} />

            <Area
              type="monotone"
              dataKey="lukso"
              name="LUKSO"
              stroke={CHAINS.lukso.color}
              fill="url(#gradLukso)"
              strokeWidth={2}
              dot={{ fill: CHAINS.lukso.color, r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#12121A' : '#fff' }}
              animationDuration={1200}
              animationEasing="ease-out"
            />

            <Area
              type="monotone"
              dataKey="ethereum"
              name="Ethereum"
              stroke={CHAINS.ethereum.color}
              fill="url(#gradEthereum)"
              strokeWidth={2}
              dot={{ fill: CHAINS.ethereum.color, r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#12121A' : '#fff' }}
              animationDuration={1200}
              animationEasing="ease-out"
              animationBegin={200}
            />

            <Area
              type="monotone"
              dataKey="base"
              name="Base"
              stroke={CHAINS.base.color}
              fill="url(#gradBase)"
              strokeWidth={2}
              dot={{ fill: CHAINS.base.color, r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#12121A' : '#fff' }}
              animationDuration={1200}
              animationEasing="ease-out"
              animationBegin={400}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </motion.div>
  )
}
