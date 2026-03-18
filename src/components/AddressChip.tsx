'use client'

import { useState, useCallback } from 'react'
import { Copy, Check, ExternalLink } from 'lucide-react'
import { cn } from '../lib/utils'

interface AddressChipProps {
  address: string
  explorerUrl?: string
  className?: string
  label?: string
  showCopy?: boolean
  showLink?: boolean
}

function truncateAddress(address: string): string {
  if (address.length <= 13) return address
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

function addressToColor(address: string): string {
  // Generate a deterministic hue from the address
  let hash = 0
  for (let i = 0; i < address.length; i++) {
    hash = address.charCodeAt(i) + ((hash << 5) - hash)
  }
  const hue = Math.abs(hash) % 360
  return `hsl(${hue}, 60%, 50%)`
}

export function AddressChip({
  address,
  explorerUrl,
  className,
  label,
  showCopy = true,
  showLink = true,
}: AddressChipProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback
      const ta = document.createElement('textarea')
      ta.value = address
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [address])

  const avatarColor = addressToColor(address)
  const txUrl = explorerUrl ? `${explorerUrl}/address/${address}` : null

  return (
    <span
      className={cn(
        'group inline-flex items-center gap-1.5 rounded-md px-2 py-0.5',
        'bg-gray-100 dark:bg-white/5',
        'transition-colors hover:bg-gray-200 dark:hover:bg-white/10',
        className
      )}
    >
      {/* Mini blockie avatar */}
      <span
        className="inline-block h-3.5 w-3.5 shrink-0 rounded-full"
        style={{ backgroundColor: avatarColor }}
      />

      {/* Label or truncated address */}
      <span className="font-mono text-xs text-foreground/80">
        {label || truncateAddress(address)}
      </span>

      {/* Copy button */}
      {showCopy && (
        <button
          onClick={handleCopy}
          className="ml-0.5 opacity-0 transition-opacity group-hover:opacity-100"
          title={copied ? 'Copied!' : 'Copy address'}
        >
          {copied ? (
            <Check className="h-3 w-3 text-emerald-400" />
          ) : (
            <Copy className="h-3 w-3 text-muted-foreground" />
          )}
        </button>
      )}

      {/* Explorer link */}
      {showLink && txUrl && (
        <a
          href={txUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-0.5 opacity-0 transition-opacity group-hover:opacity-100"
          title="View on explorer"
        >
          <ExternalLink className="h-3 w-3 text-muted-foreground hover:text-foreground" />
        </a>
      )}
    </span>
  )
}
