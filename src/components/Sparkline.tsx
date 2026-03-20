'use client'

import type { DailyActivity } from '../types'
import type { ChainKey } from '../lib/constants'

interface SparklineProps {
  data: DailyActivity[]
  chain: ChainKey
  color: string
  width?: number
  height?: number
  className?: string
}

export function Sparkline({
  data,
  chain,
  color,
  width = 60,
  height = 20,
  className = '',
}: SparklineProps) {
  if (!data || data.length < 2) {
    // No data: render a flat line as placeholder
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        className={className}
        style={{ maxWidth: '100%', display: 'block', overflow: 'hidden' }}
        aria-hidden="true"
      >
        <line
          x1="0"
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke={color}
          strokeWidth="1"
          strokeOpacity="0.3"
          strokeDasharray="2 2"
        />
      </svg>
    )
  }

  const values = data.map((d) => d[chain] as number)
  const max = Math.max(...values, 1) // avoid division by zero
  const min = Math.min(...values)
  const range = max - min || 1

  const pad = 2
  const innerW = width - pad * 2
  const innerH = height - pad * 2

  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * innerW
    const y = pad + innerH - ((v - min) / range) * innerH
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  const polylinePoints = points.join(' ')

  // Build area fill path
  const firstX = pad
  const lastX = pad + innerW
  const baseline = pad + innerH
  const areaPath = `M ${firstX},${baseline} L ${points[0]} L ${points.slice(1).join(' L ')} L ${lastX},${baseline} Z`

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      style={{ maxWidth: '100%', display: 'block', overflow: 'hidden', flexShrink: 0 }}
      aria-label="30-day transaction trend"
    >
      <defs>
        <linearGradient id={`spark-fill-${chain}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {/* Area fill */}
      <path d={areaPath} fill={`url(#spark-fill-${chain})`} />
      {/* Line */}
      <polyline
        points={polylinePoints}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Last point dot */}
      {points.length > 0 && (() => {
        const last = points[points.length - 1].split(',')
        return (
          <circle
            cx={last[0]}
            cy={last[1]}
            r="1.5"
            fill={color}
          />
        )
      })()}
    </svg>
  )
}
