'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, Clock, Trash2, CheckCircle2, AlertCircle, ChevronDown, Loader2, User } from 'lucide-react'
import { cn } from '../lib/utils'
import { AGENT_COUNCIL_ADDRESS, CHAINS } from '../lib/constants'

// ── Constants ─────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'dao-viewer:recent-addresses'
const MAX_RECENT = 8
const ENVIO_ENDPOINT = 'https://envio.lukso-mainnet.universal.tech/v1/graphql'
const DEBOUNCE_MS = 300

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AddressSearchProps {
  /** Called when user confirms an address to track */
  onAddressChange: (address: string) => void
  /** Currently tracked address */
  currentAddress?: string
  className?: string
}

interface EnvioProfile {
  id: string
  name: string
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function isValidEthAddress(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value)
}

function shortAddr(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

function loadRecent(): string[] {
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

function saveRecent(addresses: string[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(addresses.slice(0, MAX_RECENT)))
  } catch {
    // localStorage may be blocked in some environments
  }
}

function addToRecent(address: string, current: string[]): string[] {
  const filtered = current.filter((a) => a.toLowerCase() !== address.toLowerCase())
  return [address, ...filtered].slice(0, MAX_RECENT)
}

async function searchEnvioProfiles(query: string, signal: AbortSignal): Promise<EnvioProfile[]> {
  const res = await fetch(ENVIO_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `query { Profile(where: {name: {_ilike: "%${query.replace(/"/g, '')}%"}}, limit: 5) { id name } }`,
    }),
    signal,
  })
  if (!res.ok) throw new Error(`Envio responded ${res.status}`)
  const json = (await res.json()) as { data?: { Profile?: EnvioProfile[] } }
  return json.data?.Profile ?? []
}

// ── Sub-components ───────────────────────────────────────────────────────────

function RecentItem({
  address,
  isCurrent,
  onClick,
  onRemove,
}: {
  address: string
  isCurrent: boolean
  onClick: () => void
  onRemove: () => void
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      className={cn(
        'group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 transition-colors',
        isCurrent
          ? 'bg-lukso/10 text-lukso'
          : 'hover:bg-gray-50 dark:hover:bg-dark-border',
      )}
      onClick={onClick}
    >
      <Clock className="h-3.5 w-3.5 shrink-0 opacity-60" />
      <span className="min-w-0 flex-1 truncate font-mono text-xs">{address}</span>
      {isCurrent && <span className="shrink-0 text-xs font-medium text-lukso">current</span>}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onRemove()
        }}
        className="hidden shrink-0 rounded p-0.5 text-muted-foreground hover:bg-gray-200 hover:text-foreground group-hover:block dark:hover:bg-dark-border"
        aria-label={`Remove ${shortAddr(address)} from history`}
      >
        <X className="h-3 w-3" />
      </button>
    </motion.div>
  )
}

function EnvioSuggestionItem({
  profile,
  onClick,
}: {
  profile: EnvioProfile
  onClick: () => void
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      className="group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 transition-colors hover:bg-lukso/5 dark:hover:bg-lukso/10"
      onClick={onClick}
    >
      <User className="h-3.5 w-3.5 shrink-0 text-lukso opacity-70" />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{profile.name}</span>
      <span className="shrink-0 font-mono text-xs text-muted-foreground">{shortAddr(profile.id)}</span>
    </motion.div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export function AddressSearch({ onAddressChange, currentAddress, className }: AddressSearchProps) {
  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [recentAddresses, setRecentAddresses] = useState<string[]>([])
  const [envioSuggestions, setEnvioSuggestions] = useState<EnvioProfile[]>([])
  const [envioError, setEnvioError] = useState<string | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Load recent from localStorage on mount
  useEffect(() => {
    setRecentAddresses(loadRecent())
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const trimmed = value.trim()
  const isRawAddress = trimmed.startsWith('0x')
  const isValid = isValidEthAddress(trimmed)
  const showError = touched && trimmed.length > 0 && isRawAddress && !isValid
  const showSuccess = touched && isValid

  // Envio name search: debounced, only when input is non-empty and not a raw address
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!trimmed || isRawAddress) {
      setEnvioSuggestions([])
      setEnvioError(null)
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    setEnvioError(null)
    debounceRef.current = setTimeout(async () => {
      // Abort any in-flight request before starting a new one
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      try {
        const results = await searchEnvioProfiles(trimmed, controller.signal)
        setEnvioSuggestions(results)
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') {
          // Silently ignore aborted requests — a newer search is already in flight
          return
        }
        setEnvioSuggestions([])
        setEnvioError('Search unavailable — try a 0x address')
      } finally {
        setIsSearching(false)
      }
    }, DEBOUNCE_MS)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [trimmed, isRawAddress])

  const confirmAddress = useCallback(
    (addr: string) => {
      const updated = addToRecent(addr, recentAddresses)
      setRecentAddresses(updated)
      saveRecent(updated)
      onAddressChange(addr)
      setValue('')
      setTouched(false)
      setIsOpen(false)
      setEnvioSuggestions([])
      setEnvioError(null)
    },
    [recentAddresses, onAddressChange],
  )

  const handleSelectSuggestion = useCallback(
    (profile: EnvioProfile) => {
      confirmAddress(profile.id)
    },
    [confirmAddress],
  )

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      setTouched(true)
      if (!isValid) return
      confirmAddress(trimmed)
    },
    [isValid, trimmed, confirmAddress],
  )

  const handleRemoveRecent = useCallback(
    (addr: string) => {
      const updated = recentAddresses.filter((a) => a.toLowerCase() !== addr.toLowerCase())
      setRecentAddresses(updated)
      saveRecent(updated)
    },
    [recentAddresses],
  )

  const handleClearAll = useCallback(() => {
    setRecentAddresses([])
    saveRecent([])
  }, [])

  // Preset quick-select addresses
  const quickAddresses = [
    { label: 'Agent Council', address: AGENT_COUNCIL_ADDRESS, color: CHAINS.lukso.color },
  ]

  // Whether to show Envio suggestions section
  const showEnvioSuggestions = !isRawAddress && trimmed.length > 0 && (isSearching || envioSuggestions.length > 0 || envioError !== null)

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {/* Input form */}
      <form onSubmit={handleSubmit}>
        <div
          className={cn(
            'flex items-center overflow-hidden rounded-xl border transition-all duration-200',
            'bg-white dark:bg-dark-card',
            showError
              ? 'border-red-400 dark:border-red-500'
              : showSuccess
                ? 'border-green-400 dark:border-green-500'
                : isOpen
                  ? 'border-lukso/50 dark:border-lukso/50'
                  : 'border-gray-200 dark:border-dark-border',
            'focus-within:ring-2 focus-within:ring-lukso/20',
          )}
        >
          {/* Search icon */}
          <div className="pointer-events-none flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground">
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin text-lukso/70" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </div>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setTouched(false)
              if (e.target.value.length > 0) setIsOpen(true)
            }}
            onFocus={() => setIsOpen(true)}
            onBlur={() => setTouched(true)}
            placeholder="Track address or search by UP name…"
            spellCheck={false}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-2.5 pr-2 font-mono text-sm outline-none placeholder:font-sans placeholder:text-muted-foreground/40"
          />

          {/* Validation icon */}
          <AnimatePresence mode="wait">
            {showSuccess && (
              <motion.span key="ok" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="mr-1 text-green-500">
                <CheckCircle2 className="h-4 w-4" />
              </motion.span>
            )}
            {showError && (
              <motion.span key="err" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="mr-1 text-red-400">
                <AlertCircle className="h-4 w-4" />
              </motion.span>
            )}
          </AnimatePresence>

          {/* Clear */}
          <AnimatePresence>
            {value && (
              <motion.button
                type="button"
                onClick={() => { setValue(''); setTouched(false); setEnvioSuggestions([]); setEnvioError(null) }}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                className="mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-gray-100 dark:hover:bg-dark-border"
                aria-label="Clear"
              >
                <X className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Dropdown toggle */}
          <button
            type="button"
            onClick={() => setIsOpen((o) => !o)}
            className="mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-gray-100 dark:hover:bg-dark-border"
            aria-label="Toggle recent addresses"
          >
            <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown className="h-4 w-4" />
            </motion.div>
          </button>

          {/* Submit — only enabled for valid 0x addresses */}
          <button
            type="submit"
            disabled={!isValid}
            className={cn(
              'mr-1.5 shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all',
              isValid
                ? 'bg-lukso text-white hover:bg-lukso/90 active:scale-95'
                : 'cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-dark-border dark:text-muted-foreground',
            )}
          >
            Track
          </button>
        </div>

        {/* Error message */}
        <AnimatePresence>
          {showError && (
            <motion.p
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 6 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              className="overflow-hidden text-xs text-red-500"
            >
              Enter a valid Ethereum address (0x + 40 hex chars)
            </motion.p>
          )}
        </AnimatePresence>
      </form>

      {/* Dropdown panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border shadow-lg',
              'border-gray-200 bg-white dark:border-dark-border dark:bg-dark-card',
            )}
          >
            {/* Envio UP name suggestions */}
            {showEnvioSuggestions && (
              <div className="border-b border-gray-100 px-3 py-2 dark:border-dark-border">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  Universal Profiles
                </p>
                {isSearching && envioSuggestions.length === 0 ? (
                  <div className="flex items-center gap-2 px-1 py-1.5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Searching…
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <AnimatePresence initial={false}>
                      {envioSuggestions.map((profile) => (
                        <EnvioSuggestionItem
                          key={profile.id}
                          profile={profile}
                          onClick={() => handleSelectSuggestion(profile)}
                        />
                      ))}
                    </AnimatePresence>
                    {!isSearching && envioError !== null ? (
                      <p className="px-1 py-1.5 text-xs text-amber-500">{envioError}</p>
                    ) : !isSearching && envioSuggestions.length === 0 ? (
                      <p className="px-1 py-1.5 text-xs text-muted-foreground">No profiles found</p>
                    ) : null}
                  </div>
                )}
              </div>
            )}

            {/* Quick picks */}
            <div className="border-b border-gray-100 px-3 py-2 dark:border-dark-border">
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Quick Pick</p>
              {quickAddresses.map(({ label, address, color }) => (
                <button
                  key={address}
                  type="button"
                  onClick={() => confirmAddress(address)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors',
                    'hover:bg-gray-50 dark:hover:bg-dark-border',
                    currentAddress?.toLowerCase() === address.toLowerCase() &&
                      'bg-lukso/5 font-medium',
                  )}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-xs font-medium">{label}</span>
                  <span className="font-mono text-xs text-muted-foreground">{shortAddr(address)}</span>
                  {currentAddress?.toLowerCase() === address.toLowerCase() && (
                    <span className="ml-auto text-xs text-lukso">active</span>
                  )}
                </button>
              ))}
            </div>

            {/* Recent addresses */}
            {recentAddresses.length > 0 ? (
              <div className="px-3 py-2">
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">Recent</p>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-gray-100 hover:text-foreground dark:hover:bg-dark-border"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear all
                  </button>
                </div>
                <div className="space-y-0.5">
                  <AnimatePresence initial={false}>
                    {recentAddresses.map((addr) => (
                      <RecentItem
                        key={addr}
                        address={addr}
                        isCurrent={currentAddress?.toLowerCase() === addr.toLowerCase()}
                        onClick={() => confirmAddress(addr)}
                        onRemove={() => handleRemoveRecent(addr)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                No recent searches
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
