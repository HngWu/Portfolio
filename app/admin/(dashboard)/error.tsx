"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertTriangle, RotateCcw, ArrowLeft } from "lucide-react"

export default function AdminDashboardError({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  reset: () => void
  unstable_retry?: () => void
}) {
  useEffect(() => {
    console.error("[AdminDashboardError]", error)
  }, [error])

  const handleRetry = () => {
    if (unstable_retry) {
      unstable_retry()
    } else {
      reset()
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-3xl border border-red-500/25 bg-[#0e0f12] p-8 text-center space-y-5 shadow-2xl">
        <div className="mx-auto size-12 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-400 flex items-center justify-center">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-white">Failed to load admin telemetry</h1>
          <p className="text-sm text-white/65 leading-relaxed">
            Database or session data could not be retrieved. Retry the request or verify database configuration.
          </p>
          {error?.digest && (
            <p className="text-xs font-mono text-white/45">Digest: {error.digest}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lume-primary text-black text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all cursor-pointer"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/80 hover:text-white text-xs font-mono uppercase tracking-wider"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Public Site</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
