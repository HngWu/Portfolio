"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react"
import { GlassCard } from "@/components/ui/GlassCard"

export default function AppError({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  reset: () => void
  unstable_retry?: () => void
}) {
  useEffect(() => {
    console.error("[AppError]", error)
  }, [error])

  const handleRetry = () => {
    if (unstable_retry) {
      unstable_retry()
    } else {
      reset()
    }
  }

  return (
    <main className="min-h-[100dvh] flex items-center justify-center px-4 py-24 relative z-10">
      <div className="w-full max-w-lg">
        <GlassCard
          interactive={false}
          className="relative p-8 sm:p-10 text-center border-amber-500/20 bg-[#0b0c10]/95 overflow-hidden"
        >
          {/* Atmospheric code backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
          >
            <span className="text-[11rem] sm:text-[14rem] font-display font-black text-white/[0.03] leading-none tracking-tighter">
              500
            </span>
          </div>

          {/* Top accent beam */}
          <div
            aria-hidden="true"
            className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-amber-400/50 to-transparent"
          />

          <div className="relative space-y-6">
            {/* Status badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-[11px] font-mono uppercase tracking-widest text-amber-400">
              <AlertTriangle className="size-3" aria-hidden="true" />
              <span>Runtime Error // HTTP 500</span>
            </div>

            {/* Heading + description */}
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
                Something went wrong
              </h1>
              <p className="text-sm text-white/60 leading-relaxed max-w-sm mx-auto">
                An unexpected error interrupted this view. You can retry or return to the portfolio hub.
              </p>
            </div>

            {/* Digest */}
            {error?.digest && (
              <p className="inline-block px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] font-mono text-white/40 tracking-wide">
                ref: {error.digest}
              </p>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono font-semibold text-xs uppercase tracking-wider hover:bg-amber-500/30 transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Try Again</span>
              </button>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white/60 hover:text-white/90 hover:border-white/20 transition-colors text-xs font-mono uppercase tracking-wider"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Return Home</span>
              </Link>
            </div>
          </div>
        </GlassCard>
      </div>
    </main>
  )
}
