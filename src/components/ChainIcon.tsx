'use client'

import type { ChainKey } from '../lib/constants'

interface ChainIconProps {
  chainKey: ChainKey
  /** Size in pixels — defaults to 16 */
  size?: number
  className?: string
}

/**
 * Renders an inline SVG logo for a given chain.
 *
 * Brand colours:
 *   LUKSO    #FE005B (pink/magenta)
 *   Ethereum #627EEA (purple-blue)
 *   Base     #0052FF (blue)
 */
export function ChainIcon({ chainKey, size = 16, className }: ChainIconProps) {
  const common = {
    width: size,
    height: size,
    className,
    xmlns: 'http://www.w3.org/2000/svg',
  } as const

  if (chainKey === 'lukso') {
    return (
      <svg {...common} viewBox="0 0 32 32" fill="none" aria-label="LUKSO" role="img">
        <title>LUKSO</title>
        <circle cx="16" cy="16" r="16" fill="#FE005B" />
        <path
          d="M16 8L10 13V19L16 24L22 19V13L16 8Z"
          fill="white"
          fillOpacity="0.9"
        />
      </svg>
    )
  }

  if (chainKey === 'ethereum') {
    return (
      <svg {...common} viewBox="0 0 32 32" fill="none" aria-label="Ethereum" role="img">
        <title>Ethereum</title>
        <circle cx="16" cy="16" r="16" fill="#627EEA" />
        <path d="M16 5L16 13.2L22.5 16.1L16 5Z" fill="white" fillOpacity="0.6" />
        <path d="M16 5L9.5 16.1L16 13.2L16 5Z" fill="white" />
        <path d="M16 21.9L16 27L22.5 17.5L16 21.9Z" fill="white" fillOpacity="0.6" />
        <path d="M16 27L16 21.9L9.5 17.5L16 27Z" fill="white" />
        <path d="M16 20.6L22.5 16.1L16 13.2L16 20.6Z" fill="white" fillOpacity="0.2" />
        <path d="M9.5 16.1L16 20.6L16 13.2L9.5 16.1Z" fill="white" fillOpacity="0.6" />
      </svg>
    )
  }

  if (chainKey === 'base') {
    return (
      <svg {...common} viewBox="0 0 32 32" fill="none" aria-label="Base" role="img">
        <title>Base</title>
        <circle cx="16" cy="16" r="16" fill="#0052FF" />
        <path
          d="M16 26C21.5228 26 26 21.5228 26 16C26 10.4772 21.5228 6 16 6C10.7533 6 6.44886 9.94668 6.04102 15H19V17H6.04102C6.44886 22.0533 10.7533 26 16 26Z"
          fill="white"
        />
      </svg>
    )
  }

  // Unknown chain — render nothing
  return null
}
