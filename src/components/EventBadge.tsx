'use client'

import { Zap, Database, ArrowRight, Gem, Circle } from 'lucide-react'
import type { EventType } from '../types'
import { cn } from '../lib/utils'

const EVENT_CONFIG: Record<
  EventType,
  { label: string; icon: typeof Zap; color: string; bg: string; border: string }
> = {
  'erc725x-executed': {
    label: 'Executed',
    icon: Zap,
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/20',
  },
  'erc725y-data-changed': {
    label: 'DataChanged',
    icon: Database,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
  },
  'lsp7-transfer': {
    label: 'LSP7 Transfer',
    icon: ArrowRight,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
  },
  'lsp8-transfer': {
    label: 'LSP8 Transfer',
    icon: Gem,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
  },
  unknown: {
    label: 'Transaction',
    icon: Circle,
    color: 'text-gray-400',
    bg: 'bg-gray-500/10',
    border: 'border-gray-500/20',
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
          'inline-flex h-8 w-8 items-center justify-center rounded-lg border',
          config.bg,
          config.border,
          className
        )}
      >
        <Icon className={cn('h-4 w-4', config.color)} />
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
        config.bg,
        config.border,
        config.color,
        className
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  )
}
