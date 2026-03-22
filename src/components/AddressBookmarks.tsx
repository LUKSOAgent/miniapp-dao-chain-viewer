'use client'

import { Plus, X } from 'lucide-react'
import { cn } from '../lib/utils'
import type { WatchlistEntry } from '../hooks/useAddressWatchlist'

function shortAddr(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

interface AddressBookmarksProps {
  currentAddress: string
  onSelect: (address: string) => void
  watchlist: WatchlistEntry[]
  onAddCurrent: () => void
  onRemove: (address: string) => void
  compact?: boolean
  className?: string
  maxWatchlist?: number
}

export function AddressBookmarks({
  currentAddress,
  onSelect,
  watchlist,
  onAddCurrent,
  onRemove,
  compact = false,
  className,
  maxWatchlist = 10,
}: AddressBookmarksProps) {
  const isCurrentSaved = watchlist.some((entry) => entry.address.toLowerCase() === currentAddress.toLowerCase())

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Watchlist
          </p>
          <p className="text-[11px] text-muted-foreground">
            {watchlist.length}/{maxWatchlist} saved
          </p>
        </div>

        <button
          type="button"
          onClick={onAddCurrent}
          disabled={isCurrentSaved || watchlist.length >= maxWatchlist}
          className={cn(
            'inline-flex shrink-0 items-center justify-center gap-1 rounded-full border text-[11px] font-semibold transition-all',
            compact ? 'h-7 w-7' : 'h-8 px-2.5 py-1',
            isCurrentSaved || watchlist.length >= maxWatchlist
              ? 'cursor-not-allowed border-gray-200 bg-gray-100 text-muted-foreground dark:border-dark-border dark:bg-dark-card'
              : 'border-lukso/30 bg-lukso/10 text-lukso hover:bg-lukso/15',
          )}
          title={isCurrentSaved ? 'Current address is already in the watchlist' : 'Add current address to watchlist'}
        >
          <Plus className="h-3.5 w-3.5" />
          {!compact && <span>Add current</span>}
        </button>
      </div>

      {watchlist.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {watchlist.map((entry) => {
            const isActive = entry.address.toLowerCase() === currentAddress.toLowerCase()

            return (
              <div
                key={entry.address}
                className={cn(
                  'group inline-flex shrink-0 items-center gap-1 rounded-full border pr-1 text-xs transition-all',
                  isActive
                    ? 'border-lukso/40 bg-lukso/12 text-lukso shadow-sm shadow-lukso/10'
                    : 'border-gray-200 bg-white text-foreground hover:border-gray-300 hover:bg-gray-50 dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(entry.address)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5"
                >
                  <span className={cn('max-w-[112px] truncate font-medium', compact && 'max-w-[88px]')}>
                    {entry.nickname || shortAddr(entry.address)}
                  </span>
                  {isActive && <span className="text-[10px] font-semibold uppercase tracking-wide">Live</span>}
                  {/* Only show address separately when there's a nickname — avoids duplicate display */}
                  {entry.nickname && (
                    <span className="font-mono text-[10px] text-muted-foreground">{shortAddr(entry.address)}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(entry.address)}
                  className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-red-100 hover:text-red-500 dark:hover:bg-red-900/20"
                  aria-label={`Remove ${entry.nickname || shortAddr(entry.address)} from watchlist`}
                  title="Remove from watchlist"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-200 px-3 py-2 text-xs text-muted-foreground dark:border-dark-border">
          No saved addresses yet. Tap + to add the current one.
        </div>
      )}
    </div>
  )
}
