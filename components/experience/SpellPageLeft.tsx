"use client"

import * as React from "react"
import Image from "next/image"
import { SpellSigil } from "./SpellSigil"
import { SpellIngredientIcon } from "./SpellIngredientIcon"
import type { SpellData } from "@/lib/content/experienceSpells"
import { useViewModeStore } from "@/store/useViewModeStore"
import { Calendar, Cpu, Building2, Terminal, Code2 } from "lucide-react"
import { motion } from "framer-motion"

interface SpellPageLeftProps {
  spell: SpellData
  pageNumber: number
  totalSpells: number
  isRevealing?: boolean
}

function CompanyLogoEmblem({
  logoType,
  realm,
  logoUrl,
}: {
  logoType?: "dbs" | "ttp" | "default"
  realm: string
  logoUrl?: string
}) {
  const normRealm = realm.toLowerCase()
  const isDbs = logoType === "dbs" || normRealm.includes("dbs") || normRealm.includes("bank")
  const isTtp = logoType === "ttp" || normRealm.includes("point") || normRealm.includes("ttp")

  if (isDbs) {
    return (
      <div
        title="DBS Bank"
        className="relative shrink-0 h-10 px-3 py-1 rounded-xl bg-white border border-white/60 flex items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.45)]"
      >
        <Image
          src={logoUrl || "/images/experience/dbs-bank.svg"}
          alt="DBS Bank logo"
          width={85}
          height={24}
          unoptimized
          className="h-5 sm:h-6 w-auto max-w-[85px] object-contain"
        />
      </div>
    )
  }

  if (isTtp) {
    return (
      <div
        title="To The Point"
        className="relative shrink-0 h-10 px-2.5 rounded-xl bg-[#333399] border border-[#333399] flex items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.4)]"
      >
        <Image
          src={logoUrl || "/images/experience/to-the-point.png"}
          alt="To The Point logo"
          width={95}
          height={24}
          unoptimized
          className="h-5 sm:h-6 w-auto max-w-[95px] object-contain rounded-sm"
        />
      </div>
    )
  }

  if (logoUrl) {
    return (
      <div className="relative shrink-0 h-10 px-2.5 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center backdrop-blur-md">
        <Image
          src={logoUrl}
          alt={`${realm} logo`}
          width={90}
          height={24}
          unoptimized
          className="h-5 sm:h-6 w-auto max-w-[90px] object-contain rounded"
        />
      </div>
    )
  }

  return (
    <div
      title={realm}
      className="relative shrink-0 size-10 rounded-xl bg-white/[0.04] border border-white/15 p-1 flex items-center justify-center backdrop-blur-md"
    >
      <span className="font-mono text-xs font-bold text-white tracking-tight">
        {realm.slice(0, 2).toUpperCase()}
      </span>
    </div>
  )
}

function getCompanyIcon(realm: string) {
  const r = realm.toLowerCase()
  if (r.includes("dbs") || r.includes("bank")) {
    return <Building2 className="size-3.5 text-[var(--mode-accent)]" />
  }
  if (r.includes("point") || r.includes("ttp")) {
    return <Terminal className="size-3.5 text-[var(--mode-accent)]" />
  }
  return <Code2 className="size-3.5 text-[var(--mode-accent)]" />
}

export function SpellPageLeft({ spell, pageNumber, totalSpells, isRevealing = false }: SpellPageLeftProps) {
  const companyIcon = getCompanyIcon(spell.realm)
  const mode = useViewModeStore((s) => s.mode)
  const isDeepDive = mode === "deep"
  const displayedIngredients = isDeepDive ? spell.ingredients : spell.ingredients.slice(0, 4)

  return (
    <motion.div
      className="relative flex flex-col justify-between h-full w-full p-5 sm:p-7 lg:p-9 overflow-hidden group/leftpage"
      initial={isRevealing ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: isRevealing ? 0.4 : 0, ease: "easeOut" }}
    >
      <div className="absolute inset-3 border border-white/[0.06] rounded-2xl pointer-events-none" />

      {/* Subtle watermark */}
      <div className="absolute right-3 top-8 opacity-[0.05] pointer-events-none transition-opacity group-hover/leftpage:opacity-[0.08]">
        <SpellSigil type={spell.sigilType} size={240} />
      </div>

      {/* Header */}
      <div className="relative z-10 space-y-3 border-b border-white/10 pb-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-[var(--mode-accent-bright)] uppercase tracking-wider flex items-center gap-1.5 font-medium tabular-nums">
            <span className="size-1.5 rounded-full bg-[var(--mode-accent)]" />
            {String(pageNumber).padStart(2, "0")} / {String(totalSpells).padStart(2, "0")}
          </span>

          <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-white/70 flex items-center gap-1.5 select-text">
            <Calendar className="size-3 text-[var(--mode-accent)]" />
            {spell.era}
          </span>
        </div>

        <div className="select-text">
          <span className="inline-block text-[10px] font-mono text-[var(--mode-accent-bright)] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-[var(--mode-accent)]/12 border border-[var(--mode-accent)]/25 mb-2">
            {spell.school}
          </span>

          <h2 className="text-2xl lg:text-3xl font-serif font-bold tracking-tight text-white leading-tight">
            {spell.spellName}
          </h2>

          <div className="mt-3 flex items-center gap-3">
            <CompanyLogoEmblem
              logoType={spell.logoType}
              realm={spell.realm}
              logoUrl={spell.logoUrl}
            />
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs sm:text-[13px] font-mono text-white/90 font-medium">
              {companyIcon}
              <span className="truncate">{spell.realm}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tech Stack */}
      <div className="relative z-10 flex-1 flex flex-col justify-start py-5 min-h-0 overflow-y-auto custom-scrollbar pr-1">
        <div className="flex items-center gap-1.5 mb-3 shrink-0">
          <Cpu className="size-3.5 text-[var(--mode-accent)]" />
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-white/75 font-semibold">
            Stack
          </h3>
        </div>

        {isDeepDive ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {displayedIngredients.map((ing, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.03] border border-white/10 hover:border-[var(--mode-accent)]/50 hover:bg-white/[0.05] transition-all select-text"
              >
                <span className="shrink-0 size-8 rounded-lg bg-[var(--mode-accent)]/10 border border-[var(--mode-accent)]/25 flex items-center justify-center">
                  <SpellIngredientIcon
                    iconKey={ing.iconKey}
                    name={ing.name}
                    className="size-4 text-[var(--mode-accent-bright)]"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-[13px] font-medium text-white/95 truncate block">
                    {ing.name}
                  </span>
                  <span className="text-[10px] font-mono text-white/45 uppercase block tracking-tight">
                    {ing.category}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {displayedIngredients.map((ing, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.035] border border-white/10 hover:border-[var(--mode-accent)]/50 transition-colors text-[13px] font-medium text-white/90 select-text"
              >
                <SpellIngredientIcon
                  iconKey={ing.iconKey}
                  name={ing.name}
                  className="size-3.5 text-[var(--mode-accent-bright)]"
                />
                {ing.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="relative z-10 border-t border-white/10 pt-2.5 flex items-center justify-between text-[11px] font-mono text-white/40 shrink-0 tabular-nums">
        <span>{pageNumber * 2 - 1}</span>
      </div>

      <div className="absolute left-0 top-3 bottom-3 w-[2px] border-l border-white/10 pointer-events-none opacity-50" />
    </motion.div>
  )
}
