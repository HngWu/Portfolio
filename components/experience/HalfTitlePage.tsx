"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { ChevronRight } from "lucide-react"

export interface HalfTitlePageProps {
  onTurnPage: () => void
}

export function HalfTitlePage({ onTurnPage }: HalfTitlePageProps) {
  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-[#0d1222]/85 via-[#070b16]/85 to-[#04060d]/90 rounded-r-3xl border-r border-y border-white/15 shadow-[-15px_0_35px_rgba(0,0,0,0.75)]">
      {/* Mode-aware ambient radial glow */}
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-500"
        style={{
          background:
            "radial-gradient(circle at center, rgba(var(--mode-glow-rgb), 0.14) 0%, transparent 68%)",
        }}
      />

      {/* Subtle blueprint grid */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Inner frame */}
      <div className="absolute inset-4 border border-white/[0.08] rounded-2xl pointer-events-none" />

      {/* Spine crease */}
      <div className="absolute top-0 bottom-0 left-0 w-10 bg-gradient-to-r from-black/80 via-black/35 to-transparent pointer-events-none z-10" />

      <div className="relative z-10 p-6 sm:p-10 pl-8 sm:pl-12 flex flex-col items-center justify-center text-center h-full">
        {/* Rotating Geometric Crest */}
        <div className="relative size-24 sm:size-28 flex items-center justify-center mb-6">
          <motion.div
            className="absolute inset-0 rounded-full border border-dashed border-[var(--mode-accent)]/55"
            animate={{ rotate: 360 }}
            transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="absolute inset-3 border border-dotted border-[var(--mode-accent-bright)]/50"
            animate={{ rotate: -360 }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          />
          <div className="relative z-10 flex items-center justify-center size-14 rounded-2xl bg-white/[0.04] border border-white/15 shadow-[0_0_24px_rgba(var(--mode-glow-rgb),0.18)]">
            <span className="font-mono font-bold text-xl text-white tracking-tight">
              HW
            </span>
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white tracking-tight">
          Experience
        </h1>

        <p className="text-xs sm:text-sm font-mono text-white/55 mt-2 tracking-wide">
          Tan Hng Wu
        </p>

        <button
          type="button"
          onClick={onTurnPage}
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--mode-accent)]/15 border border-[var(--mode-accent)]/50 text-white hover:bg-[var(--mode-accent)]/25 hover:border-[var(--mode-accent-bright)] transition-all shadow-[0_0_24px_rgba(var(--mode-glow-rgb),0.2)] active:scale-95 cursor-pointer font-mono text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)] group"
        >
          <span>Open</span>
          <ChevronRight className="size-4 text-[var(--mode-accent-bright)] transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  )
}
