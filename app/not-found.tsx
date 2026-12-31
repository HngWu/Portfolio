import Link from "next/link"
import { ArrowLeft, FolderGit2 } from "lucide-react"
import { GlassCard } from "@/components/ui/GlassCard"

export default function NotFound() {
  return (
    <main className="min-h-[100dvh] flex items-center justify-center px-4 py-24 relative z-10">
      <div className="w-full max-w-lg">
        <GlassCard className="relative p-8 sm:p-10 text-center border-white/15 bg-[#0b0c10]/90 overflow-hidden">
          {/* Atmospheric code backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
          >
            <span className="text-[11rem] sm:text-[14rem] font-display font-black text-white/[0.03] leading-none tracking-tighter">
              404
            </span>
          </div>

          {/* Top accent beam */}
          <div
            aria-hidden="true"
            className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-mode-accent/50 to-transparent"
          />

          <div className="relative space-y-6">
            {/* Status badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-mode-accent/30 bg-mode-accent/10 text-[11px] font-mono uppercase tracking-widest text-mode-accent-bright">
              <span className="size-1.5 rounded-full bg-mode-accent-bright" aria-hidden="true" />
              <span>Signal Lost // HTTP 404</span>
            </div>

            {/* Heading + description */}
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
                Route Not Found
              </h1>
              <p className="text-sm text-white/60 leading-relaxed max-w-sm mx-auto">
                This coordinate doesn&apos;t exist in the portfolio matrix, or its path was updated.
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-mode-accent/20 border border-mode-accent/40 text-mode-accent-bright font-mono font-semibold text-xs uppercase tracking-wider hover:bg-mode-accent/30 transition-colors"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Return to Hub</span>
              </Link>
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white/60 hover:text-white/90 hover:border-white/20 transition-colors text-xs font-mono uppercase tracking-wider"
              >
                <FolderGit2 className="size-3.5" aria-hidden="true" />
                <span>Projects</span>
              </Link>
            </div>
          </div>
        </GlassCard>
      </div>
    </main>
  )
}
