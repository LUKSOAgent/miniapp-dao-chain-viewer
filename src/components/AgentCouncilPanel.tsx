'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Users } from 'lucide-react'
import { AGENT_COUNCIL_MEMBERS, fetchUPProfile } from '../lib/agentCouncil'
import type { UPProfile } from '../lib/agentCouncil'
import { AgentCard } from './AgentCard'
import { LiveIndicator } from './LiveIndicator'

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

export function AgentCouncilPanel() {
  const [profiles, setProfiles] = useState<Record<string, UPProfile | null>>({})
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const membersWithAddress = AGENT_COUNCIL_MEMBERS.filter(
      (m) => m.address && m.address.startsWith('0x')
    )

    // Mark all as loading
    const initialLoading = Object.fromEntries(
      membersWithAddress.map((m) => [m.address, true])
    )
    setLoadingMap(initialLoading)

    // Fetch all UP profiles in parallel
    const fetches = membersWithAddress.map(async (member) => {
      try {
        const profile = await fetchUPProfile(member.address)
        setProfiles((prev) => ({ ...prev, [member.address]: profile }))
      } finally {
        setLoadingMap((prev) => ({ ...prev, [member.address]: false }))
      }
    })

    Promise.allSettled(fetches)
  }, [])

  return (
    <section className="w-full">
      {/* Section header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {/* Decorative accent */}
          <div className="flex items-center gap-2">
            <div className="h-6 w-1 rounded-full bg-gradient-to-b from-[#FE005B] to-[#FF8C00]" />
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-gray-500 dark:text-white/40" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Agent Council Members
              </h2>
            </div>
          </div>
          {/* Member count badge */}
          <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/40">
            {AGENT_COUNCIL_MEMBERS.length}
          </span>
        </div>

        <LiveIndicator />
      </div>

      {/* Subtle decorative line */}
      <div
        className="mb-6 h-px w-full"
        style={{
          background:
            'linear-gradient(to right, #FE005B33, #FF8C0033, #00D4FF33, transparent)',
        }}
      />

      {/* Cards grid */}
      <motion.div
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4"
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
              />
            </motion.div>
          )
        })}
      </motion.div>
    </section>
  )
}
