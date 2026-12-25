"use client"

import * as React from "react"
import { motion } from "framer-motion"
import type { SpellData } from "@/lib/content/experienceSpells"
import { useViewModeStore } from "@/store/useViewModeStore"
import { Terminal, CheckCircle2, ArrowRight, Zap } from "lucide-react"

interface SpellPageRightProps {
  spell: SpellData
  pageNumber: number
  isLastPage: boolean
  onNextPage: () => void
  isRevealing?: boolean
}

export function SpellPageRight({
  spell,
  pageNumber,
  isLastPage,
  onNextPage,
  isRevealing = false,
}: SpellPageRightProps) {
  const mode = useViewModeStore((s) => s.mode)
  const isDeepDive = mode === "deep"
  const displayedIncantations = isDeepDive ? spell.incantation : spell.incantation.slice(0, 3)

  return (
    <motion.div
      className="relative flex flex-col justify-between h-full w-full p-5 sm:p-7 lg:p-9 overflow-hidden group/rightpage"
      initial={isRevealing ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: isRevealing ? 0.46 : 0, ease: "easeOut" }}
    >
      <div className="absolute inset-3 border border-white/[0.06] rounded-2xl pointer-events-none" />

      {/* Top-right dog-ear turn trigger */}
      <button
        type="button"
        onClick={onNextPage}
        title={isLastPage ? "Epilogue" : "Next chapter"}
        aria-label={isLastPage ? "Open epilogue" : "Turn to next chapter"}
        className="absolute top-0 right-0 w-12 h-12 flex items-start justify-end p-2 cursor-pointer z-30 group/dogear focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
      >
        <div className="relative w-6 h-6">
          <div className="absolute top-0 right-0 w-0 h-0 border-t-[22px] border-t-white/15 border-l-[22px] border-l-transparent group-hover/dogear:border-t-[var(--mode-accent)]/75 group-hover/dogear:scale-115 transition-all duration-300 drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]" />
          <div className="absolute top-0 right-0 w-0 h-0 border-b-[22px] border-b-black/50 border-r-[22px] border-r-transparent pointer-events-none" />
        </div>
      </button>

      {/* Header */}
      <div className="relative z-10 border-b border-white/10 pb-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          {isDeepDive ? (
            <Terminal className="size-3.5 text-[var(--mode-accent)]" />
          ) : (
            <CheckCircle2 className="size-3.5 text-[var(--mode-accent)]" />
          )}
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-white/80 font-semibold">
            {isDeepDive ? "Execution" : "Impact"}
          </h3>
        </div>
      </div>

      {/* Body: Impact-first in Quick-Pitch, Execution-first in Deep-Dive */}
      <div className="relative z-10 flex-1 flex flex-col justify-start py-4 min-h-0 overflow-y-auto custom-scrollbar pr-1 gap-5 select-text">
        {/* Highlights / Responsibilities */}
        <div className={`space-y-2.5 ${isDeepDive ? "order-1" : "order-2 border-t border-white/10 pt-4"}`}>
          {displayedIncantations.map((inc, i) => (
            <div
              key={i}
              className="flex items-start gap-2.5 p-1.5 rounded-lg hover:bg-white/[0.02] transition-colors"
            >
              <span className="shrink-0 size-5 mt-0.5 rounded bg-[#0a0d18] border border-white/15 text-[10px] font-mono font-bold text-[var(--mode-accent-bright)] flex items-center justify-center tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>

              <p className="min-w-0 flex-1 text-[13px] sm:text-[13.5px] leading-relaxed text-white/80">
                <span className="font-semibold text-[var(--mode-accent-bright)] mr-1.5">
                  {inc.lead}
                </span>
                {inc.verse}
              </p>
            </div>
          ))}
        </div>

        {/* Outcomes & Metrics */}
        <div className={`space-y-2 shrink-0 ${isDeepDive ? "order-2 border-t border-white/10 pt-4" : "order-1"}`}>
          {isDeepDive && (
            <div className="flex items-center gap-1.5 mb-2">
              <CheckCircle2 className="size-3.5 text-[var(--mode-accent)]" />
              <span className="font-mono text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                Outcomes
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2">
            {spell.effects.map((eff, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-[var(--mode-accent)]/45 transition-colors"
              >
                <span className="text-[12.5px] sm:text-[13px] text-white/85 leading-snug flex-1">
                  {eff.outcome}
                </span>

                {eff.metric && (
                  <span className="shrink-0 font-mono text-[10px] px-2 py-0.5 rounded-md bg-[var(--mode-accent)]/15 border border-[var(--mode-accent)]/35 text-[var(--mode-accent-bright)] font-semibold whitespace-nowrap inline-flex items-center gap-1">
                    <Zap className="size-2.5" />
                    {eff.metric}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 border-t border-white/10 pt-2.5 flex items-center justify-between text-[11px] font-mono text-white/40 shrink-0 tabular-nums">
        <span>{pageNumber * 2}</span>
        <button
          type="button"
          onClick={onNextPage}
          className="inline-flex items-center gap-1 text-[var(--mode-accent-bright)] hover:text-white transition-colors cursor-pointer font-medium group/btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)] rounded px-1"
        >
          <span>{isLastPage ? "Epilogue" : "Next"}</span>
          <ArrowRight className="size-3.5 transition-transform group-hover/btn:translate-x-0.5" />
        </button>
      </div>

      <div className="absolute right-0 top-3 bottom-3 w-[2px] border-r border-white/10 pointer-events-none opacity-50" />
    </motion.div>
  )
}
