'use client'

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, AlertCircle, CheckCircle2 } from 'lucide-react'
import { cn } from '../lib/utils'
import { AGENT_COUNCIL_ADDRESS } from '../lib/constants'

// ── Helpers ──────────────────────────────────────────────────────────────────

function isValidEthAddress(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value)
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface SearchBarProps {
  onSearch: (address: string) => void
  className?: string
  /** If true, renders a compact single-line version */
  compact?: boolean
}

// ── Component ────────────────────────────────────────────────────────────────

export function SearchBar({ onSearch, className, compact = false }: SearchBarProps) {
  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const trimmed = value.trim()
  const isValid = isValidEthAddress(trimmed)
  const showError = touched && trimmed.length > 0 && !isValid
  const showSuccess = touched && isValid

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      setTouched(true)
      if (!isValid) return
      setSubmitted(true)
      onSearch(trimmed)
      // brief success flash then reset
      setTimeout(() => {
        setValue('')
        setTouched(false)
        setSubmitted(false)
      }, 800)
    },
    [isValid, trimmed, onSearch],
  )

  const handleClear = useCallback(() => {
    setValue('')
    setTouched(false)
    setSubmitted(false)
  }, [])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
    setTouched(false)
    setSubmitted(false)
  }, [])

  return (
    <motion.div
      className={cn('w-full', className)}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <form onSubmit={handleSubmit} className="relative">
        {/* Input row */}
        <div
          className={cn(
            'flex items-center overflow-hidden rounded-xl border transition-all duration-200',
            'bg-white dark:bg-dark-card',
            showError
              ? 'border-red-400 dark:border-red-500'
              : showSuccess
                ? 'border-green-400 dark:border-green-500'
                : 'border-gray-200 dark:border-dark-border',
            'focus-within:ring-2 focus-within:ring-lukso/30',
          )}
        >
          {/* Leading icon */}
          <div className="pointer-events-none flex h-10 w-10 shrink-0 items-center justify-center text-muted-foreground">
            <Search className="h-4 w-4" />
          </div>

          {/* Input */}
          <input
            type="text"
            value={value}
            onChange={handleChange}
            onBlur={() => setTouched(true)}
            placeholder={compact ? 'Search address…' : `Search address (e.g. ${AGENT_COUNCIL_ADDRESS.slice(0, 10)}…)`}
            spellCheck={false}
            autoComplete="off"
            className={cn(
              'min-w-0 flex-1 bg-transparent py-2 pr-2 text-sm outline-none',
              'placeholder:text-muted-foreground/50',
              'font-mono',
            )}
          />

          {/* Status icon */}
          <AnimatePresence mode="wait">
            {showSuccess && (
              <motion.span
                key="ok"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                className="mr-1 text-green-500"
              >
                <CheckCircle2 className="h-4 w-4" />
              </motion.span>
            )}
            {showError && (
              <motion.span
                key="err"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                className="mr-1 text-red-400"
              >
                <AlertCircle className="h-4 w-4" />
              </motion.span>
            )}
          </AnimatePresence>

          {/* Clear button */}
          <AnimatePresence>
            {value && (
              <motion.button
                type="button"
                onClick={handleClear}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.15 }}
                className="mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-gray-100 hover:text-foreground dark:hover:bg-dark-border"
                aria-label="Clear input"
              >
                <X className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Submit button */}
          <button
            type="submit"
            disabled={!isValid || submitted}
            className={cn(
              'mr-1.5 shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
              isValid && !submitted
                ? 'bg-lukso text-white hover:bg-lukso/90 active:scale-95'
                : 'cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-dark-border dark:text-muted-foreground',
            )}
          >
            {submitted ? '✓' : 'Go'}
          </button>
        </div>

        {/* Validation message */}
        <AnimatePresence>
          {showError && (
            <motion.p
              key="error-msg"
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 6 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              className="overflow-hidden text-xs text-red-500 dark:text-red-400"
            >
              Must be a valid Ethereum address (0x followed by 40 hex characters)
            </motion.p>
          )}
        </AnimatePresence>
      </form>
    </motion.div>
  )
}
