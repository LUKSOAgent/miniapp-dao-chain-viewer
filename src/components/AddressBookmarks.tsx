'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bookmark, BookmarkCheck, ChevronDown, Trash2, X, Check } from 'lucide-react'
import { cn } from '../lib/utils'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AddressBookmark {
  address: string
  nickname: string
  savedAt: number
}

// ── Storage helpers ───────────────────────────────────────────────────────────

const STORAGE_KEY = 'dao-viewer:address-bookmarks'
const MAX_BOOKMARKS = 20

function loadBookmarks(): AddressBookmark[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveBookmarks(bookmarks: AddressBookmark[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks.slice(0, MAX_BOOKMARKS)))
  } catch {
    // localStorage may be blocked in some environments
  }
}

function shortAddr(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

// ── Component ─────────────────────────────────────────────────────────────────

interface AddressBookmarksProps {
  /** Currently tracked address */
  currentAddress: string
  /** Called when user selects a bookmark */
  onSelect: (address: string) => void
  compact?: boolean
  className?: string
}

export function AddressBookmarks({
  currentAddress,
  onSelect,
  compact = false,
  className,
}: AddressBookmarksProps) {
  const [bookmarks, setBookmarks] = useState<AddressBookmark[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [nickname, setNickname] = useState('')
  const [saved, setSaved] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const nicknameInputRef = useRef<HTMLInputElement>(null)

  // Load bookmarks on mount
  useEffect(() => {
    setBookmarks(loadBookmarks())
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
        setIsAdding(false)
        setNickname('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Focus nickname input when adding
  useEffect(() => {
    if (isAdding && nicknameInputRef.current) {
      nicknameInputRef.current.focus()
    }
  }, [isAdding])

  const isCurrentBookmarked = bookmarks.some(
    (b) => b.address.toLowerCase() === currentAddress.toLowerCase()
  )

  const handleBookmarkToggle = useCallback(() => {
    if (isCurrentBookmarked) {
      // Remove bookmark
      const updated = bookmarks.filter(
        (b) => b.address.toLowerCase() !== currentAddress.toLowerCase()
      )
      setBookmarks(updated)
      saveBookmarks(updated)
    } else {
      // Start add flow
      setIsAdding(true)
      setIsOpen(true)
      // Pre-fill nickname with short address
      setNickname(shortAddr(currentAddress))
    }
  }, [isCurrentBookmarked, bookmarks, currentAddress])

  const handleSaveBookmark = useCallback(() => {
    const trimmedNickname = nickname.trim() || shortAddr(currentAddress)
    if (bookmarks.length >= MAX_BOOKMARKS) {
      // Drop oldest bookmark to make room
      const updated = [
        { address: currentAddress, nickname: trimmedNickname, savedAt: Date.now() },
        ...bookmarks.slice(0, MAX_BOOKMARKS - 1),
      ]
      setBookmarks(updated)
      saveBookmarks(updated)
    } else {
      const updated = [
        { address: currentAddress, nickname: trimmedNickname, savedAt: Date.now() },
        ...bookmarks,
      ]
      setBookmarks(updated)
      saveBookmarks(updated)
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
    setIsAdding(false)
    setNickname('')
  }, [nickname, currentAddress, bookmarks])

  const handleDeleteBookmark = useCallback(
    (address: string) => {
      const updated = bookmarks.filter(
        (b) => b.address.toLowerCase() !== address.toLowerCase()
      )
      setBookmarks(updated)
      saveBookmarks(updated)
    },
    [bookmarks]
  )

  const handleSelectBookmark = useCallback(
    (address: string) => {
      onSelect(address)
      setIsOpen(false)
    },
    [onSelect]
  )

  const iconSize = compact ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const buttonSize = compact ? 'h-8 w-8' : 'h-9 w-9'

  return (
    <div ref={containerRef} className={cn('relative flex items-center gap-1', className)}>
      {/* Bookmark toggle button */}
      <button
        type="button"
        onClick={handleBookmarkToggle}
        title={isCurrentBookmarked ? 'Remove bookmark' : 'Bookmark this address'}
        className={cn(
          'flex shrink-0 items-center justify-center rounded-xl border transition-all',
          buttonSize,
          isCurrentBookmarked
            ? 'border-lukso/40 bg-lukso/10 text-lukso hover:bg-lukso/20'
            : 'border-gray-200 bg-white text-muted-foreground hover:border-gray-300 hover:text-foreground dark:border-dark-border dark:bg-dark-card dark:hover:border-dark-border dark:hover:bg-dark-border',
        )}
      >
        <AnimatePresence mode="wait">
          {saved ? (
            <motion.span
              key="saved"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
            >
              <Check className={cn(iconSize, 'text-emerald-500')} />
            </motion.span>
          ) : isCurrentBookmarked ? (
            <motion.span
              key="bookmarked"
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
            >
              <BookmarkCheck className={iconSize} />
            </motion.span>
          ) : (
            <motion.span
              key="not-bookmarked"
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
            >
              <Bookmark className={iconSize} />
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Dropdown toggle (chevron) — only shown when there are bookmarks */}
      {bookmarks.length > 0 && (
        <button
          type="button"
          onClick={() => setIsOpen((o) => !o)}
          title="Saved bookmarks"
          className={cn(
            'flex shrink-0 items-center justify-center rounded-xl border transition-all',
            compact ? 'h-8 w-8' : 'h-9 w-9',
            isOpen
              ? 'border-lukso/40 bg-lukso/10 text-lukso'
              : 'border-gray-200 bg-white text-muted-foreground hover:border-gray-300 hover:text-foreground dark:border-dark-border dark:bg-dark-card dark:hover:bg-dark-border',
          )}
        >
          <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
          </motion.div>
        </button>
      )}

      {/* Dropdown panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'absolute right-0 top-full z-50 mt-1.5 min-w-[280px] max-w-[340px] overflow-hidden rounded-xl border shadow-lg',
              'border-gray-200 bg-white dark:border-dark-border dark:bg-dark-card',
            )}
          >
            {/* Nickname input for adding bookmark */}
            <AnimatePresence>
              {isAdding && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden border-b border-gray-100 dark:border-dark-border"
                >
                  <div className="px-3 py-2.5">
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      Save bookmark for{' '}
                      <span className="font-mono text-foreground">{shortAddr(currentAddress)}</span>
                    </p>
                    <div className="flex gap-1.5">
                      <input
                        ref={nicknameInputRef}
                        type="text"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveBookmark()
                          if (e.key === 'Escape') {
                            setIsAdding(false)
                            setNickname('')
                          }
                        }}
                        placeholder="Nickname (optional)"
                        maxLength={32}
                        className={cn(
                          'min-w-0 flex-1 rounded-lg border border-gray-200 bg-transparent px-2.5 py-1.5 text-xs outline-none',
                          'placeholder:text-muted-foreground/40',
                          'focus:border-lukso/50 focus:ring-2 focus:ring-lukso/10',
                          'dark:border-dark-border',
                        )}
                      />
                      <button
                        type="button"
                        onClick={handleSaveBookmark}
                        className="shrink-0 rounded-lg bg-lukso px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-lukso/90 active:scale-95"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => { setIsAdding(false); setNickname('') }}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-muted-foreground hover:bg-gray-100 dark:border-dark-border dark:hover:bg-dark-border"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bookmarks list */}
            {bookmarks.length > 0 ? (
              <div className="px-2 py-2">
                <p className="mb-1 px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Saved Addresses
                </p>
                <div className="max-h-64 overflow-y-auto space-y-0.5">
                  <AnimatePresence initial={false}>
                    {bookmarks.map((bm) => {
                      const isActive = bm.address.toLowerCase() === currentAddress.toLowerCase()
                      return (
                        <motion.div
                          key={bm.address}
                          layout
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 8 }}
                          className={cn(
                            'group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 transition-colors',
                            isActive
                              ? 'bg-lukso/10 text-lukso'
                              : 'hover:bg-gray-50 dark:hover:bg-dark-border',
                          )}
                          onClick={() => handleSelectBookmark(bm.address)}
                        >
                          <BookmarkCheck
                            className={cn(
                              'h-3.5 w-3.5 shrink-0',
                              isActive ? 'text-lukso' : 'text-muted-foreground/60',
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className={cn(
                              'truncate text-xs font-medium',
                              isActive ? 'text-lukso' : 'text-foreground',
                            )}>
                              {bm.nickname}
                            </p>
                            <p className="truncate font-mono text-[10px] text-muted-foreground">
                              {shortAddr(bm.address)}
                            </p>
                          </div>
                          {isActive && (
                            <span className="shrink-0 text-[10px] font-medium text-lukso">
                              active
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteBookmark(bm.address)
                            }}
                            className="hidden shrink-0 rounded p-0.5 text-muted-foreground hover:bg-red-100 hover:text-red-500 group-hover:block dark:hover:bg-red-900/20"
                            aria-label={`Delete bookmark for ${bm.nickname}`}
                            title="Delete bookmark"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              !isAdding && (
                <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                  No bookmarks yet. Click{' '}
                  <Bookmark className="inline h-3 w-3" /> to save the current address.
                </div>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
