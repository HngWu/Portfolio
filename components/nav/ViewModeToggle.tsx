"use client"

import { useViewModeStore } from "@/store/useViewModeStore"
import { useModeTransitionStore } from "@/store/useModeTransitionStore"
import { Zap, Microscope } from "lucide-react"

export function ViewModeToggle() {
  const { mode } = useViewModeStore()
  const startTransition = useModeTransitionStore((s) => s.startTransition)

  const select = (target: "quick" | "deep") => {
    if (mode === target) return
    startTransition(target)
  }

  return (
    <div className="relative flex items-center bg-white/[0.03] border border-white/10 rounded-full p-1 w-fit backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
      {/* Background Grain */}
      <div className="absolute inset-0 opacity-[0.05] pointer-events-none mix-blend-overlay bg-[url('/assets/noise.svg')]" />

      <button
        onClick={() => select("quick")}
        aria-label="Switch to Quick Pitch mode"
        aria-pressed={mode === "quick"}
        className={`relative z-10 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-500 uppercase tracking-widest ${
          mode === "quick"
            ? "bg-mode-accent/20 text-mode-accent-bright shadow-[0_0_20px_rgba(var(--mode-glow-rgb),0.2)]"
            : "text-white/40 hover:text-white/70"
        }`}
      >
        <Zap className={`size-3 shrink-0 transition-transform duration-500 ${mode === "quick" ? "scale-110" : ""}`} />
        <span className="sm:hidden">Quick</span>
        <span className="hidden sm:inline">Quick Pitch</span>
      </button>
      <button
        onClick={() => select("deep")}
        aria-label="Switch to Deep Dive mode"
        aria-pressed={mode === "deep"}
        className={`relative z-10 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-500 uppercase tracking-widest ${
          mode === "deep"
            ? "bg-mode-accent/20 text-mode-accent-bright shadow-[0_0_20px_rgba(var(--mode-glow-rgb),0.2)]"
            : "text-white/40 hover:text-white/70"
        }`}
      >
        <Microscope className={`size-3 shrink-0 transition-transform duration-500 ${mode === "deep" ? "scale-110" : ""}`} />
        <span className="sm:hidden">Deep</span>
        <span className="hidden sm:inline">Deep Dive</span>
      </button>
    </div>
  )
}
