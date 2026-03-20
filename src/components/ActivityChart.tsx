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
import { BarChart3, TrendingUp } from 'lucide-react'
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

  const dateStr = label
    ? new Date(label + 'T12:00:00').toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    : ''

  return (
    <div className="glass-card overflow-hidden rounded-xl shadow-2xl">
      {/* Header with gradient accent */}
      <div className="border-b border-gray-200/50 bg-gradient-to-r from-lukso/5 via-transparent to-base/5 px-4 py-2.5 dark:border-white/5">
        <p className="text-xs font-semibold text-foreground">{dateStr}</p>
      </div>
      <div className="px-4 py-3">
        <div className="space-y-2">
          {payload.map((entry) => {
            const chainKey = entry.dataKey as keyof typeof CHAINS
            const chain = CHAINS[chainKey]
            const percentage = total > 0 ? ((entry.value / total) * 100).toFixed(0) : '0'
            return (
              <div key={entry.dataKey} className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-block h-3 w-3 rounded-full shadow-sm"
                    style={{
                      backgroundColor: chain?.color ?? entry.color,
                      boxShadow: `0 0 8px ${chain?.color ?? entry.color}40`,
                    }}
                  />
                  <span className="text-xs font-medium text-foreground">
                    {chain?.name ?? entry.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-foreground">
                    {entry.value}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    ({percentage}%)
                  </span>
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-gray-200/50 pt-2.5 dark:border-white/5">
          <span className="text-xs font-medium text-muted-foreground">Total</span>
          <span className="font-mono text-sm font-bold text-foreground">{total}</span>
        </div>
      </div>
    </div>
  )
}

// ── Custom Legend ───────────────────────────────────────────────────────────

function CustomLegend({ payload }: { payload?: Array<{ value?: unknown; color: string; dataKey?: string }> }) {
  if (!payload) return null

  return (
    <div className="flex flex-wrap items-center justify-center gap-5 pt-3">
      {payload.map((entry, index) => {
        const valueLabel = typeof entry.value === 'string' ? entry.value : ''
        const chainKey = (entry.dataKey ?? valueLabel.toLowerCase()) as keyof typeof CHAINS
        const chain = CHAINS[chainKey]
        return (
          <div key={`${entry.dataKey ?? valueLabel ?? 'legend'}-${index}`} className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: chain?.color ?? entry.color,
                boxShadow: `0 0 6px ${chain?.color ?? entry.color}50`,
              }}
            />
            <span className="text-xs font-medium text-muted-foreground">
              {chain?.name ?? valueLabel ?? 'Unknown'}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ── Custom Active Dot ──────────────────────────────────────────────────────

interface ActiveDotProps {
  cx?: number
  cy?: number
  stroke?: string
  fill?: string
}

function GlowDot({ cx, cy, fill }: ActiveDotProps) {
  if (cx === undefined || cy === undefined) return null
  return (
    <g>
      {/* Outer glow */}
      <circle cx={cx} cy={cy} r={12} fill={fill} opacity={0.15} />
      {/* Middle glow */}
      <circle cx={cx} cy={cy} r={7} fill={fill} opacity={0.3} />
      {/* Core */}
      <circle cx={cx} cy={cy} r={4} fill={fill} stroke="white" strokeWidth={2} />
    </g>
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

  const gridColor = isDark ? 'rgba(30, 30, 46, 0.6)' : 'rgba(229, 231, 235, 0.6)'
  const textColor = isDark ? '#6b7280' : '#9ca3af'

  // Calculate totals for header stat
  const totalTxs = useMemo(
    () => data.reduce((sum, d) => sum + d.lukso + d.ethereum + d.base, 0),
    [data]
  )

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
        className="glass-card overflow-hidden rounded-2xl p-6"
      >
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Activity Overview</h3>
        </div>
        <div className="mt-6 flex h-[280px] items-center justify-center">
          <div className="relative h-48 w-full overflow-hidden rounded-lg bg-gray-200 dark:bg-dark-border">
            <div className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="glass-card group overflow-hidden rounded-2xl p-6"
    >
      {/* Hover glow effect */}
      <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-r from-lukso/0 via-lukso/5 to-base/0 opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

      {/* Header */}
      <div className="relative mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-lukso/10 to-base/10">
            <BarChart3 className="h-4.5 w-4.5 text-lukso" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">7-Day Activity</h3>
            <p className="text-[11px] text-muted-foreground">Transactions per day across chains</p>
          </div>
        </div>
        {hasData && (
          <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {totalTxs} total
            </span>
          </div>
        )}
      </div>

      {/* Chart */}
      {!hasData ? (
        <div className="flex h-[280px] flex-col items-center justify-center gap-3">
          <div className="rounded-full bg-gray-100 p-4 dark:bg-dark-border">
            <BarChart3 className="h-8 w-8 text-muted-foreground/40" />
          </div>
          <p className="text-sm text-muted-foreground">No activity in the last 7 days</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={formattedData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <defs>
                {/* LUKSO gradient - richer */}
                <linearGradient id="gradLukso" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHAINS.lukso.color} stopOpacity={0.4} />
                  <stop offset="50%" stopColor={CHAINS.lukso.color} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={CHAINS.lukso.color} stopOpacity={0} />
                </linearGradient>
                {/* Ethereum gradient */}
                <linearGradient id="gradEthereum" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHAINS.ethereum.color} stopOpacity={0.4} />
                  <stop offset="50%" stopColor={CHAINS.ethereum.color} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={CHAINS.ethereum.color} stopOpacity={0} />
                </linearGradient>
                {/* Base gradient */}
                <linearGradient id="gradBase" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHAINS.base.color} stopOpacity={0.4} />
                  <stop offset="50%" stopColor={CHAINS.base.color} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={CHAINS.base.color} stopOpacity={0} />
                </linearGradient>
                {/* Glow filters */}
                <filter id="glow">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <CartesianGrid
                strokeDasharray="3 6"
                stroke={gridColor}
                vertical={false}
              />

              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: textColor, fontWeight: 500 }}
                tickLine={false}
                axisLine={{ stroke: gridColor }}
              />

              <YAxis
                tick={{ fontSize: 11, fill: textColor }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />

              <Tooltip content={<CustomTooltip />} cursor={{ stroke: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)', strokeWidth: 1 }} />
              <Legend content={<CustomLegend />} />

              <Area
                type="monotone"
                dataKey="lukso"
                name="LUKSO"
                stroke={CHAINS.lukso.color}
                fill="url(#gradLukso)"
                strokeWidth={2.5}
                dot={{ fill: CHAINS.lukso.color, r: 3, strokeWidth: 0 }}
                activeDot={<GlowDot fill={CHAINS.lukso.color} />}
                animationDuration={1500}
                animationEasing="ease-out"
              />

              <Area
                type="monotone"
                dataKey="ethereum"
                name="Ethereum"
                stroke={CHAINS.ethereum.color}
                fill="url(#gradEthereum)"
                strokeWidth={2.5}
                dot={{ fill: CHAINS.ethereum.color, r: 3, strokeWidth: 0 }}
                activeDot={<GlowDot fill={CHAINS.ethereum.color} />}
                animationDuration={1500}
                animationEasing="ease-out"
                animationBegin={300}
              />

              <Area
                type="monotone"
                dataKey="base"
                name="Base"
                stroke={CHAINS.base.color}
                fill="url(#gradBase)"
                strokeWidth={2.5}
                dot={{ fill: CHAINS.base.color, r: 3, strokeWidth: 0 }}
                activeDot={<GlowDot fill={CHAINS.base.color} />}
                animationDuration={1500}
                animationEasing="ease-out"
                animationBegin={600}
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      )}
    </motion.div>
  )
}
