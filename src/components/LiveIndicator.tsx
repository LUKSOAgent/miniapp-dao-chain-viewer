'use client'

interface LiveIndicatorProps {
  className?: string
  label?: string
}

export function LiveIndicator({ className = '', label = 'LIVE' }: LiveIndicatorProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {/* Pulsing dot */}
      <span className="relative flex h-2 w-2">
        <span
          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
          style={{ backgroundColor: '#22c55e' }}
        />
        <span
          className="relative inline-flex h-2 w-2 rounded-full"
          style={{ backgroundColor: '#22c55e' }}
        />
      </span>
      <span
        className="text-xs font-semibold tracking-widest uppercase"
        style={{ color: '#22c55e' }}
      >
        {label}
      </span>
    </span>
  )
}
