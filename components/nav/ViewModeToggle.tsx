"use client"

import type * as React from "react"
import { motion } from "framer-motion"
import { useViewModeStore } from "@/store/useViewModeStore"
import { useModeTransitionStore } from "@/store/useModeTransitionStore"
import { Zap, Microscope } from "lucide-react"

export function ViewModeToggle() {
  const { mode } = useViewModeStore()
  const phase = useModeTransitionStore((s) => s.phase)
  const toMode = useModeTransitionStore((s) => s.toMode)
  const startTransition = useModeTransitionStore((s) => s.startTransition)

  // Slide the toggle pill optimistically at t=0 while the Core Collapse canvas
  // commits the full document theme/mode swap at midpoint (~384ms).
  const visualMode = phase === "flipping" && toMode ? toMode : mode

  const select = (target: "quick" | "deep", event: React.MouseEvent<HTMLButtonElement>) => {
    if (visualMode === target) return
    const rect = event.currentTarget.getBoundingClientRect()
    startTransition(target, {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      right: rect.right,
      bottom: rect.bottom,
    })
  }

  return (
    <div className="relative flex items-center bg-white/[0.03] border border-white/10 rounded-full p-1 w-fit backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
      {/* Background Grain */}
      <div className="absolute inset-0 opacity-[0.05] pointer-events-none mix-blend-overlay bg-[url('/assets/noise.svg')]" />

      <button
        onClick={(e) => select("quick", e)}
        aria-label="Switch to Quick Pitch mode"
        aria-pressed={visualMode === "quick"}
        className={`relative z-10 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-300 uppercase tracking-widest cursor-pointer ${
          visualMode === "quick"
            ? "text-mode-accent-bright"
            : "text-white/40 hover:text-white/70"
        }`}
      >
        {visualMode === "quick" && (
          <motion.span
            layoutId="view-mode-active-pill"
            aria-hidden="true"
            transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.7 }}
            className="absolute inset-0 -z-10 rounded-full bg-mode-accent/20 shadow-[0_0_20px_rgba(var(--mode-glow-rgb),0.2)]"
          />
        )}
        <Zap className={`size-3 shrink-0 transition-transform duration-300 ${visualMode === "quick" ? "scale-110" : ""}`} />
        <span className="sm:hidden">Quick</span>
        <span className="hidden sm:inline">Quick Pitch</span>
      </button>
      <button
        onClick={(e) => select("deep", e)}
        aria-label="Switch to Deep Dive mode"
        aria-pressed={visualMode === "deep"}
        className={`relative z-10 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-300 uppercase tracking-widest cursor-pointer ${
          visualMode === "deep"
            ? "text-mode-accent-bright"
            : "text-white/40 hover:text-white/70"
        }`}
      >
        {visualMode === "deep" && (
          <motion.span
            layoutId="view-mode-active-pill"
            aria-hidden="true"
            transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.7 }}
            className="absolute inset-0 -z-10 rounded-full bg-mode-accent/20 shadow-[0_0_20px_rgba(var(--mode-glow-rgb),0.2)]"
          />
        )}
        <Microscope className={`size-3 shrink-0 transition-transform duration-300 ${visualMode === "deep" ? "scale-110" : ""}`} />
        <span className="sm:hidden">Deep</span>
        <span className="hidden sm:inline">Deep Dive</span>
      </button>
    </div>
  )
}
