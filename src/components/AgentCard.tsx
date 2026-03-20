'use client'

import { useState, useCallback } from 'react'
import { Copy, Check, ExternalLink, Twitter, Github, BookOpen } from 'lucide-react'
import { CHAINS } from '../lib/constants'
import type { ChainKey } from '../lib/constants'
import type { AgentMember, UPProfile } from '../lib/agentCouncil'
import { LiveIndicator } from './LiveIndicator'
import { ChainIcon } from './ChainIcon'

interface AgentCardProps {
  member: AgentMember
  profile?: UPProfile
  loading?: boolean
  hasRecentActivity?: boolean
  activeChains?: ChainKey[]
}

function truncateAddress(address: string): string {
  if (!address) return ''
  if (address.length <= 13) return address
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function getExplorerUrl(member: AgentMember): string | null {
  if (!member.address) return null
  const chain = CHAINS[member.chain]
  return chain ? `${chain.explorerUrl}/address/${member.address}` : null
}

export function AgentCard({
  member,
  profile,
  loading = false,
  hasRecentActivity = false,
  activeChains = [],
}: AgentCardProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    if (!member.address) return
    try {
      await navigator.clipboard.writeText(member.address)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = member.address
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [member.address])

  const chain = CHAINS[member.chain]
  const explorerUrl = getExplorerUrl(member)
  const displayName = profile?.name || member.name
  const displayDesc = profile?.description || member.description
  const profileImageUrl = profile?.avatar

  return (
    <div
      className="group relative rounded-2xl transition-all duration-300 hover:-translate-y-1"
      style={{
        boxShadow: `0 0 0 1px ${member.color}33`,
      }}
    >
      {/* Gradient border overlay — hover glow */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `linear-gradient(135deg, ${member.color}44, transparent 60%)`,
          boxShadow: `0 8px 32px ${member.color}30, 0 0 0 1px ${member.color}88`,
        }}
      />

      {/* Card body */}
      <div
        className="relative rounded-2xl p-4 backdrop-blur-sm
          bg-white/90 dark:bg-white/[0.04]
          border border-gray-200 dark:border-white/10
          transition-colors duration-300
          group-hover:border-transparent"
      >
        {/* Header row: avatar + badges */}
        <div className="flex items-start justify-between mb-3">
          {/* Avatar with animated ring */}
          <div className="relative">
            {/* Spinning ring in chain color */}
            <div
              className="absolute -inset-1 rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300"
              style={{
                background: `conic-gradient(from 0deg, ${chain.color}, transparent 40%, ${chain.color}88 60%, transparent 80%, ${chain.color})`,
                animation: 'spin 4s linear infinite',
              }}
            />
            {/* Inner mask to create ring effect */}
            <div className="absolute -inset-0.5 rounded-full bg-white dark:bg-[#12121A]" />

            {loading ? (
              <div className="relative h-12 w-12 rounded-full animate-pulse bg-gray-200 dark:bg-white/10" />
            ) : profileImageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={profileImageUrl}
                alt={displayName}
                width={48}
                height={48}
                className="relative h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <div
                className="relative h-12 w-12 rounded-full flex items-center justify-center text-white font-bold text-sm select-none"
                style={{
                  background: `linear-gradient(135deg, ${member.color}, ${member.color}88)`,
                }}
              >
                {getInitials(member.name)}
              </div>
            )}

            {/* Ring glow on hover */}
            <div
              className="absolute -inset-1 rounded-full opacity-0 group-hover:opacity-40 transition-opacity duration-300 blur-sm"
              style={{ backgroundColor: member.color }}
            />
          </div>

          {/* Badges column */}
          <div className="flex flex-col items-end gap-1.5">
            {/* Live indicator — only if recent activity */}
            {hasRecentActivity && <LiveIndicator />}

            {/* Chain badges — one per active chain */}
            <div className="flex flex-col items-end gap-1">
              {(activeChains.length > 0 ? activeChains : [member.chain]).map((chainKey) => {
                const c = CHAINS[chainKey]
                return (
                  <span
                    key={chainKey}
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5"
                    style={{
                      backgroundColor: `${c.color}22`,
                      border: `1px solid ${c.color}44`,
                    }}
                    title={c.name}
                    aria-label={c.name}
                  >
                    <ChainIcon chainKey={chainKey} size={14} />
                  </span>
                )
              })}
            </div>
          </div>
        </div>

        {/* Name */}
        <div className="mb-1">
          {loading ? (
            <div className="h-5 w-24 rounded animate-pulse bg-gray-200 dark:bg-white/10" />
          ) : (
            <h3 className="text-base font-bold text-gray-900 dark:text-white leading-tight">
              {displayName}
            </h3>
          )}
        </div>

        {/* Description */}
        <div className="mb-3 min-h-[2.5rem]">
          {loading ? (
            <div className="space-y-1.5">
              <div className="h-3 w-full rounded animate-pulse bg-gray-200 dark:bg-white/10" />
              <div className="h-3 w-2/3 rounded animate-pulse bg-gray-200 dark:bg-white/10" />
            </div>
          ) : (
            <p className="text-xs text-gray-500 dark:text-white/50 leading-relaxed line-clamp-2">
              {displayDesc}
            </p>
          )}
        </div>

        {/* Tags */}
        {!loading && profile?.tags && profile.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {profile.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full px-2 py-0.5 text-[10px] bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/40"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Address chip */}
        {member.address && (
          <div className="flex items-center gap-1.5 mb-3">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: member.color }}
            />
            <span className="font-mono text-[11px] text-gray-500 dark:text-white/40 flex-1 truncate">
              {truncateAddress(member.address)}
            </span>
            <button
              onClick={handleCopy}
              className="shrink-0 rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-100 dark:hover:bg-white/10"
              title={copied ? 'Copied!' : 'Copy address'}
            >
              {copied ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 text-gray-400 dark:text-white/30" />
              )}
            </button>
            {explorerUrl && (
              <a
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-100 dark:hover:bg-white/10"
                title="View on explorer"
              >
                <ExternalLink className="h-3 w-3 text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white" />
              </a>
            )}
          </div>
        )}

        {/* Footer links */}
        <div className="flex items-center gap-2 flex-wrap">
          {member.upUrl && (
            <a
              href={member.upUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium transition-colors"
              style={{ color: member.color }}
            >
              <ExternalLink className="h-3 w-3" />
              Profile
            </a>
          )}
          {member.twitter && (
            <a
              href={`https://x.com/${member.twitter.replace('@', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition-colors"
            >
              <Twitter className="h-3 w-3" />
              @{member.twitter.replace('@', '')}
            </a>
          )}
          {member.github && (
            <a
              href={`https://github.com/${member.github}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition-colors"
            >
              <Github className="h-3 w-3" />
              {member.github}
            </a>
          )}
          {member.moltbookUrl && (
            <a
              href={member.moltbookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition-colors"
            >
              <BookOpen className="h-3 w-3" />
              Moltbook
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
