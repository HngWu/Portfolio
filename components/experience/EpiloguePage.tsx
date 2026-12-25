"use client"

import * as React from "react"
import type { SpellData } from "@/lib/content/experienceSpells"

interface EpiloguePageProps {
  spells?: SpellData[]
}

export function EpiloguePage({ spells = [] }: EpiloguePageProps) {
  const companies = spells.map((s) => s.realm).filter(Boolean)
  const summaryLine =
    companies.length > 1
      ? `${companies.slice(0, -1).join(", ")} and ${companies[companies.length - 1]}`
      : companies[0] || "production engineering"

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-[#0d1222]/85 via-[#070b16]/85 to-[#04060d]/90 rounded-l-3xl border-l border-y border-white/15 shadow-[15px_0_35px_rgba(0,0,0,0.75)]">
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-500"
        style={{
          background:
            "radial-gradient(circle at center, rgba(var(--mode-glow-rgb), 0.12) 0%, transparent 70%)",
        }}
      />

      <div className="absolute inset-4 border border-white/[0.08] rounded-2xl pointer-events-none" />
      <div className="absolute top-0 bottom-0 right-0 w-10 bg-gradient-to-l from-black/80 via-black/35 to-transparent pointer-events-none z-10" />

      <div className="relative z-10 p-6 sm:p-10 pr-8 sm:pr-12 flex flex-col justify-center h-full select-text">
        <span className="font-mono text-[11px] tracking-widest text-[var(--mode-accent-bright)] uppercase font-semibold mb-2">
          Epilogue
        </span>

        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white tracking-tight leading-tight mb-4">
          Built for production.
        </h2>

        <p className="text-sm text-white/75 leading-relaxed max-w-md">
          Across <span className="text-white font-medium">{summaryLine}</span>, every role reinforced the same standard: reliable data, automated delivery, and calm execution under load.
        </p>

        <blockquote className="mt-6 pl-4 border-l-2 border-[var(--mode-accent)]">
          <p className="font-serif italic text-[14px] text-white/90 leading-relaxed">
            &ldquo;Write systems that outlast the rush of shipping them.&rdquo;
          </p>
        </blockquote>
      </div>
    </div>
  )
}
