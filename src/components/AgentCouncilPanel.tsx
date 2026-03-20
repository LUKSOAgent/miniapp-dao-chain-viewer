'use client'

import { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Users, ChevronLeft, ChevronRight } from 'lucide-react'
import { AGENT_COUNCIL_MEMBERS, fetchUPProfile, fetchMemberActiveChains } from '../lib/agentCouncil'
import type { UPProfile } from '../lib/agentCouncil'
import { AgentCard } from './AgentCard'
import { SkeletonCard } from './SkeletonCard'
import { LiveIndicator } from './LiveIndicator'
import type { ChainKey, ChainStats } from '../types'

const containerVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.08,
    },
  },
}

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' },
  },
}

interface AgentCouncilPanelProps {
  stats?: Record<ChainKey, ChainStats>
  dataVersion?: number
  lastUpdated?: Date | null
}

export function AgentCouncilPanel({ stats, dataVersion, lastUpdated }: AgentCouncilPanelProps) {
  const [profiles, setProfiles] = useState<Record<string, UPProfile | null>>({})
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({})
  const [memberChains, setMemberChains] = useState<Record<string, ChainKey[]>>({})
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  useEffect(() => {
    const membersWithAddress = AGENT_COUNCIL_MEMBERS.filter(
      (m) => m.address && m.address.startsWith('0x')
    )

    const initialLoading = Object.fromEntries(
      membersWithAddress.map((m) => [m.address, true])
    )
    setLoadingMap(initialLoading)

    const fetches = membersWithAddress.map(async (member) => {
      try {
        const profile = await fetchUPProfile(member.address)
        setProfiles((prev) => ({ ...prev, [member.address]: profile }))
      } finally {
        setLoadingMap((prev) => ({ ...prev, [member.address]: false }))
      }
    })

    // Fetch active chains for each member in parallel
    const chainFetches = membersWithAddress.map(async (member) => {
      try {
        const chains = await fetchMemberActiveChains(member.address)
        setMemberChains((prev) => ({ ...prev, [member.address]: chains }))
      } catch {
        // Fallback: use primary chain
        setMemberChains((prev) => ({ ...prev, [member.address]: [member.chain] }))
      }
    })

    Promise.allSettled([...fetches, ...chainFetches])
  }, [])

  // Check scroll state
  const updateScrollState = () => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 0)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2)
  }

  useEffect(() => {
    updateScrollState()
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)
    return () => {
      el.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [])

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current
    if (!el) return
    const amount = el.clientWidth * 0.7
    el.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' })
  }

  // Determine which members have recent activity based on stats
  const hasRecentActivity = (member: (typeof AGENT_COUNCIL_MEMBERS)[0]): boolean => {
    if (!stats) return false
    const chainStats = stats[member.chain]
    if (!chainStats) return false
    if (!chainStats.lastActivityTimestamp) return false
    const lastActivity = new Date(chainStats.lastActivityTimestamp).getTime()
    return Date.now() - lastActivity < 24 * 60 * 60 * 1000
  }

  // Per-member active chains: dynamically detected via Blockscout v2
  const getMemberActiveChains = (member: (typeof AGENT_COUNCIL_MEMBERS)[0]): ChainKey[] => {
    return memberChains[member.address] || [member.chain]
  }

  return (
    <section className="w-full">
      {/* Section header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="h-6 w-1 rounded-full bg-gradient-to-b from-[#FE005B] to-[#FF8C00]" />
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-gray-500 dark:text-white/40" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Agent Council Members
              </h2>
            </div>
          </div>
          <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/40">
            {AGENT_COUNCIL_MEMBERS.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <LiveIndicator dataVersion={dataVersion} lastUpdated={lastUpdated} />
          {/* Mobile scroll arrows */}
          <div className="flex items-center gap-1 md:hidden">
            <button
              onClick={() => scroll('left')}
              disabled={!canScrollLeft}
              className="rounded-full p-1 border border-gray-200 dark:border-white/10 disabled:opacity-30 transition-opacity hover:bg-gray-100 dark:hover:bg-white/10"
            >
              <ChevronLeft className="h-4 w-4 text-gray-500 dark:text-white/50" />
            </button>
            <button
              onClick={() => scroll('right')}
              disabled={!canScrollRight}
              className="rounded-full p-1 border border-gray-200 dark:border-white/10 disabled:opacity-30 transition-opacity hover:bg-gray-100 dark:hover:bg-white/10"
            >
              <ChevronRight className="h-4 w-4 text-gray-500 dark:text-white/50" />
            </button>
          </div>
        </div>
      </div>

      {/* Subtle decorative line */}
      <div
        className="mb-6 h-px w-full"
        style={{
          background:
            'linear-gradient(to right, #FE005B33, #FF8C0033, #00D4FF33, transparent)',
        }}
      />

      {/* Mobile: horizontal scrolling carousel */}
      <div className="block md:hidden relative">
        {/* Left fade */}
        {canScrollLeft && (
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-r from-white dark:from-[#0A0A0F] to-transparent" />
        )}
        {/* Right fade */}
        {canScrollRight && (
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-l from-white dark:from-[#0A0A0F] to-transparent" />
        )}

        <motion.div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {AGENT_COUNCIL_MEMBERS.map((member) => {
            const isLoading = member.address ? (loadingMap[member.address] ?? false) : false
            const profile = member.address ? (profiles[member.address] ?? undefined) : undefined

            return (
              <motion.div
                key={member.name}
                variants={cardVariants}
                className="snap-start shrink-0 w-[280px]"
              >
                <AgentCard
                  member={member}
                  profile={profile ?? undefined}
                  loading={isLoading}
                  hasRecentActivity={hasRecentActivity(member)}
                  activeChains={getMemberActiveChains(member)}
                />
              </motion.div>
            )
          })}
        </motion.div>
      </div>

      {/* Desktop: grid layout — show skeleton cards while profiles load on first render */}
      {Object.keys(loadingMap).length > 0 && Object.values(loadingMap).every(Boolean) ? (
        <div className="hidden md:grid grid-cols-3 gap-4 lg:grid-cols-4">
          {AGENT_COUNCIL_MEMBERS.map((member) => (
            <SkeletonCard key={member.name} rows={2} />
          ))}
        </div>
      ) : (
      <motion.div
        className="hidden md:grid grid-cols-3 gap-4 lg:grid-cols-4"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        {AGENT_COUNCIL_MEMBERS.map((member) => {
          const isLoading = member.address ? (loadingMap[member.address] ?? false) : false
          const profile = member.address ? (profiles[member.address] ?? undefined) : undefined

          return (
            <motion.div key={member.name} variants={cardVariants}>
              <AgentCard
                member={member}
                profile={profile ?? undefined}
                loading={isLoading}
                hasRecentActivity={hasRecentActivity(member)}
                activeChains={getMemberActiveChains(member)}
              />
            </motion.div>
          )
        })}
      </motion.div>
      )}
    </section>
  )
}
