"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import type { SpellData } from "@/lib/content/experienceSpells"
import { SpellIngredientIcon } from "./SpellIngredientIcon"
import { X, Calendar, ArrowUpRight, Zap } from "lucide-react"

interface ExperienceOverviewProps {
  isOpen: boolean
  spells: SpellData[]
  activeIndex: number
  onClose: () => void
  onSelect: (index: number) => void
}

export function ExperienceOverview({
  isOpen,
  spells,
  activeIndex,
  onClose,
  onSelect,
}: ExperienceOverviewProps) {
  React.useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener("keydown", handleKey, true)
    return () => window.removeEventListener("keydown", handleKey, true)
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Experience overview"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="relative w-full max-w-4xl max-h-[82dvh] flex flex-col rounded-2xl bg-[#090d16]/88 border border-white/15 backdrop-blur-2xl shadow-[0_30px_80px_rgba(0,0,0,0.85)] overflow-hidden"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="size-2 rounded-full bg-[var(--mode-accent)] shadow-[0_0_10px_var(--mode-accent)]" />
                <h2 className="font-serif text-lg sm:text-xl font-bold text-white tracking-tight">
                  Experience
                </h2>
                <span className="font-mono text-xs text-white/40">
                  {String(spells.length).padStart(2, "0")}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close overview"
                className="p-2 rounded-xl bg-white/[0.04] border border-white/10 text-white/60 hover:text-white hover:border-[var(--mode-accent)]/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Cards Grid */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {spells.map((spell, idx) => {
                const isActive = idx === activeIndex
                return (
                  <button
                    key={spell.id || idx}
                    type="button"
                    onClick={() => {
                      onSelect(idx)
                      onClose()
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={`group text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)] ${
                      isActive
                        ? "bg-white/[0.06] border-[var(--mode-accent)]/70 shadow-[0_0_24px_rgba(var(--mode-glow-rgb),0.14)]"
                        : "bg-white/[0.025] border-white/10 hover:bg-white/[0.05] hover:border-[var(--mode-accent)]/40"
                    }`}
                  >
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-[11px] font-semibold text-[var(--mode-accent-bright)]">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-white/50">
                            <Calendar className="size-3 text-[var(--mode-accent)]" />
                            {spell.era}
                          </span>
                        </div>
                        <h3 className="font-serif text-base sm:text-lg font-bold text-white leading-snug">
                          {spell.spellName}
                        </h3>
                        <p className="font-mono text-xs text-white/60 mt-0.5 truncate">
                          {spell.realm}
                        </p>
                      </div>

                      <ArrowUpRight className="size-4 shrink-0 text-white/30 group-hover:text-[var(--mode-accent-bright)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>

                    {/* Metrics */}
                    {spell.effects.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {spell.effects.slice(0, 3).map((eff, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-[var(--mode-accent)]/12 border border-[var(--mode-accent)]/30 text-[var(--mode-accent-bright)]"
                          >
                            <Zap className="size-2.5 shrink-0" />
                            {eff.metric || "Impact"}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Stack */}
                    <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                      {spell.ingredients.slice(0, 4).map((ing, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 text-[11px] text-white/70 px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/10"
                        >
                          <SpellIngredientIcon
                            iconKey={ing.iconKey}
                            name={ing.name}
                            className="size-3 text-[var(--mode-accent)]"
                          />
                          <span className="truncate max-w-[140px]">{ing.name}</span>
                        </span>
                      ))}
                    </div>
                  </button>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
