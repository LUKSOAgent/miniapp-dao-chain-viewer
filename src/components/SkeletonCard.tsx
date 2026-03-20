'use client'

interface SkeletonCardProps {
  rows?: number
  className?: string
}

export function SkeletonCard({ rows = 3, className = '' }: SkeletonCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-gray-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4 ${className}`}
    >
      {/* Shimmer sweep */}
      <div className="skeleton-shimmer absolute inset-0 -translate-x-full" />

      {/* Header row */}
      <div className="flex items-center gap-3 mb-4">
        <div className="h-9 w-9 rounded-lg bg-gray-200 dark:bg-white/10" />
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-28 rounded bg-gray-200 dark:bg-white/10" />
          <div className="h-2.5 w-20 rounded bg-gray-200 dark:bg-white/10" />
        </div>
      </div>

      {/* Content rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between mb-3 last:mb-0">
          <div
            className="h-2.5 rounded bg-gray-200 dark:bg-white/10"
            style={{ width: `${55 + (i % 3) * 15}%` }}
          />
          <div className="h-2.5 w-10 rounded bg-gray-200 dark:bg-white/10" />
        </div>
      ))}
    </div>
  )
}

/** A row-style skeleton for lists (TransactionList, etc.) */
export function SkeletonRow({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden flex items-center gap-3 rounded-lg border border-gray-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] px-4 py-3 ${className}`}
    >
      <div className="skeleton-shimmer absolute inset-0 -translate-x-full" />
      <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-white/10 shrink-0" />
      <div className="flex-1 space-y-1.5">
        <div className="h-2.5 w-36 rounded bg-gray-200 dark:bg-white/10" />
        <div className="h-2 w-24 rounded bg-gray-200 dark:bg-white/10" />
      </div>
      <div className="h-2.5 w-16 rounded bg-gray-200 dark:bg-white/10 shrink-0" />
    </div>
  )
}
