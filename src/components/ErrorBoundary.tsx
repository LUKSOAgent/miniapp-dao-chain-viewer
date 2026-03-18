'use client'

import React from 'react'

interface Props {
  children: React.ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary] Caught render error:', error, info)
  }

  handleRetry = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4">
          <div className="glass-card w-full max-w-md rounded-2xl p-8 text-center">
            {/* Icon */}
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-lukso/10">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-8 w-8 text-lukso"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
            </div>

            {/* Heading */}
            <h2 className="mb-2 text-xl font-bold text-[var(--foreground)]">
              Something went wrong
            </h2>

            {/* Description */}
            <p className="mb-6 text-sm text-[var(--muted)]">
              An unexpected error occurred while rendering this page. You can try reloading to fix it.
            </p>

            {/* Error details (dev-friendly, collapsed) */}
            {this.state.error && (
              <details className="mb-6 rounded-lg border border-[var(--card-border)] bg-[var(--card)] p-3 text-left">
                <summary className="cursor-pointer text-xs font-medium text-[var(--muted)]">
                  Error details
                </summary>
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs text-red-500">
                  {this.state.error.message}
                </pre>
              </details>
            )}

            {/* Retry button */}
            <button
              onClick={this.handleRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-lukso px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-lukso/20 transition-all hover:bg-lukso/90 hover:shadow-lukso/30 active:scale-95"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Reload page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
