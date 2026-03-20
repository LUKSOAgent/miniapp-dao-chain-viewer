'use client'

/**
 * ReputationBadge — small colored pill/chip surfacing Blockscout address metadata.
 *
 * Data source: Blockscout /addresses/{addr} response fields:
 *   is_contract, implementation_address (proxy), token (name/symbol), labels[]
 *
 * Badge colors:
 *   Contract = blue
 *   Token    = green
 *   Proxy    = purple
 *   Labels   = use label text
 */

export interface AddressReputation {
  is_contract?: boolean
  implementation_address?: string | null
  token?: {
    name?: string | null
    symbol?: string | null
    type?: string | null
  } | null
  name?: string | null
  // Blockscout labels array (some instances expose this)
  labels?: Array<{ slug: string; name: string }> | null
}

interface BadgeProps {
  label: string
  color: 'blue' | 'green' | 'purple' | 'gray'
  title?: string
}

function Pill({ label, color, title }: BadgeProps) {
  const colorClasses = {
    blue:   'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    green:  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    gray:   'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  }

  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none ${colorClasses[color]}`}
    >
      {label}
    </span>
  )
}

interface ReputationBadgeProps {
  reputation: AddressReputation | null | undefined
  /** Maximum number of badges to show (default: 2) */
  maxBadges?: number
}

export function ReputationBadge({ reputation, maxBadges = 2 }: ReputationBadgeProps) {
  if (!reputation) return null

  const badges: React.ReactElement[] = []

  // Token badge (highest priority — most descriptive)
  if (reputation.token?.symbol) {
    badges.push(
      <Pill
        key="token"
        label={`${reputation.token.symbol}`}
        color="green"
        title={reputation.token.name ?? reputation.token.symbol ?? undefined}
      />
    )
  }

  // Proxy badge
  if (reputation.implementation_address) {
    badges.push(
      <Pill
        key="proxy"
        label="Proxy"
        color="purple"
        title={`Implementation: ${reputation.implementation_address}`}
      />
    )
  }

  // Contract badge
  if (reputation.is_contract && !reputation.token?.symbol) {
    badges.push(
      <Pill
        key="contract"
        label="Contract"
        color="blue"
        title={reputation.name ?? 'Smart contract'}
      />
    )
  }

  // Label badges from Blockscout labels array
  if (reputation.labels && reputation.labels.length > 0) {
    for (const lbl of reputation.labels) {
      badges.push(
        <Pill key={`label-${lbl.slug}`} label={lbl.name} color="gray" />
      )
    }
  }

  if (badges.length === 0) return null

  return (
    <span className="inline-flex items-center gap-0.5 flex-shrink-0">
      {badges.slice(0, maxBadges)}
    </span>
  )
}
