"use client"

import * as React from "react"
import type { SpellData } from "@/lib/content/experienceSpells"

interface BookThumbTabsProps {
  spells: SpellData[]
  activeIndex: number
  targetIndex: number | null
  isTurning: boolean
  onSelectRole: (index: number) => void
}

export function BookThumbTabs({
  spells,
  activeIndex,
  targetIndex,
  isTurning,
  onSelectRole,
}: BookThumbTabsProps) {
  return (
    <div className="hidden lg:flex absolute -right-7 xl:-right-8.5 top-1/2 -translate-y-1/2 flex-col gap-2 z-40">
      {spells.map((spell, idx) => {
        const isActive = idx === activeIndex
        const isTarget = idx === targetIndex
        const label = spell.shortLabel || spell.realm.slice(0, 3).toUpperCase()

        return (
          <button
            key={spell.id || idx}
            type="button"
            onClick={() => onSelectRole(idx)}
            disabled={isTurning || isActive}
            aria-current={isActive ? "page" : undefined}
            aria-label={`Jump to chapter ${idx + 1}: ${spell.realm}`}
            className={`relative group/tab flex items-center justify-center w-7 xl:w-8 h-11 rounded-r-xl border border-l-0 text-[10px] font-mono font-bold transition-all duration-300 cursor-pointer select-none shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)] ${
              isActive
                ? "bg-[#0b101c]/90 border-[var(--mode-accent)] text-[var(--mode-accent-bright)] translate-x-1 shadow-[0_0_16px_rgba(var(--mode-glow-rgb),0.28)]"
                : isTarget
                ? "bg-[#0b101c]/90 border-[var(--mode-accent-bright)] text-[var(--mode-accent-bright)] animate-pulse"
                : "bg-[#070912]/80 border-white/15 text-white/50 hover:text-white hover:border-[var(--mode-accent)]/50 hover:translate-x-1 hover:bg-[#0c1222]/90"
            }`}
          >
            <span className="transform -rotate-90 tracking-tighter">
              {label}
            </span>

            {isActive && (
              <span className="absolute left-0.5 top-1/2 -translate-y-1/2 size-1 rounded-full bg-[var(--mode-accent)] shadow-[0_0_6px_var(--mode-accent)]" />
            )}

            <div className="absolute right-full mr-2 opacity-0 group-hover/tab:opacity-100 group-focus-visible/tab:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap bg-[#060a12]/95 border border-white/20 px-3 py-2 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.85)] z-50 text-left">
              <div className="text-[10px] font-mono text-[var(--mode-accent-bright)]">
                {String(idx + 1).padStart(2, "0")} · {spell.era}
              </div>
              <div className="text-xs font-serif font-bold text-white leading-tight mt-0.5">
                {spell.realm}
              </div>
              <div className="text-[10px] font-mono text-white/60 mt-0.5 max-w-[200px] truncate">
                {spell.spellName}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
