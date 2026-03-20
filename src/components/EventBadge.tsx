'use client'

import { Zap, Database, ArrowRight, Gem, Circle, FileCode } from 'lucide-react'
import type { EventType } from '../types'
import { cn } from '../lib/utils'

const EVENT_CONFIG: Record<
  EventType,
  {
    label: string
    icon: typeof Zap
    color: string
    gradient: string
    gradientBorder: string
    textColor: string
    glowColor: string
  }
> = {
  'erc725x-executed': {
    label: 'Action',
    icon: Zap,
    color: 'text-orange-300',
    gradient: 'bg-gradient-to-r from-orange-500/20 via-amber-500/15 to-red-500/10',
    gradientBorder: 'border-orange-500/30',
    textColor: 'text-orange-400',
    glowColor: 'shadow-orange-500/10',
  },
  'erc725y-data-changed': {
    label: 'Profile Update',
    icon: Database,
    color: 'text-blue-300',
    gradient: 'bg-gradient-to-r from-blue-500/20 via-cyan-500/15 to-indigo-500/10',
    gradientBorder: 'border-blue-500/30',
    textColor: 'text-blue-400',
    glowColor: 'shadow-blue-500/10',
  },
  'lsp7-transfer': {
    label: 'Token Transfer',
    icon: ArrowRight,
    color: 'text-emerald-300',
    gradient: 'bg-gradient-to-r from-emerald-500/20 via-green-500/15 to-teal-500/10',
    gradientBorder: 'border-emerald-500/30',
    textColor: 'text-emerald-400',
    glowColor: 'shadow-emerald-500/10',
  },
  'lsp8-transfer': {
    label: 'NFT Transfer',
    icon: Gem,
    color: 'text-purple-300',
    gradient: 'bg-gradient-to-r from-purple-500/20 via-violet-500/15 to-fuchsia-500/10',
    gradientBorder: 'border-purple-500/30',
    textColor: 'text-purple-400',
    glowColor: 'shadow-purple-500/10',
  },
  'contract-creation': {
    label: 'New Contract',
    icon: FileCode,
    color: 'text-pink-300',
    gradient: 'bg-gradient-to-r from-pink-500/20 via-rose-500/15 to-red-500/10',
    gradientBorder: 'border-pink-500/30',
    textColor: 'text-pink-400',
    glowColor: 'shadow-pink-500/10',
  },
  unknown: {
    label: 'Activity',
    icon: Circle,
    color: 'text-gray-400',
    gradient: 'bg-gradient-to-r from-gray-500/15 via-gray-400/10 to-gray-500/5',
    gradientBorder: 'border-gray-500/20',
    textColor: 'text-gray-400',
    glowColor: 'shadow-gray-500/5',
  },
}

interface EventBadgeProps {
  eventType: EventType
  className?: string
  iconOnly?: boolean
}

export function EventBadge({ eventType, className, iconOnly = false }: EventBadgeProps) {
  const config = EVENT_CONFIG[eventType]
  const Icon = config.icon

  if (iconOnly) {
    return (
      <span
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-lg border shadow-sm',
          config.gradient,
          config.gradientBorder,
          config.glowColor,
          className
        )}
        title={config.label}
      >
        <Icon className={cn('h-4 w-4', config.color)} />
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium shadow-sm',
        config.gradient,
        config.gradientBorder,
        config.textColor,
        config.glowColor,
        className
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  )
}
