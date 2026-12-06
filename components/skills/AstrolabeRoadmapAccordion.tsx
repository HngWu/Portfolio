"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  ChevronDown,
  CheckCircle2,
  Sparkles,
  Lock,
  ArrowUpRight,
  Star,
} from "lucide-react"
import type { PositionedSkillNode, CelestialHouseDef, SkillCategoryDef, CelestialHouse } from "@/types/skill-tree"
import { GlassCard } from "@/components/ui/GlassCard"
import { playBrassClick } from "@/lib/skills/astrolabeAudio"
import { useViewModeStore } from "@/store/useViewModeStore"

export interface AstrolabeRoadmapAccordionProps {
  nodes: PositionedSkillNode[]
  houses: (CelestialHouseDef | SkillCategoryDef)[]
  onSelectNode: (nodeId: string) => void
  selectedHouse?: CelestialHouse | "all"
  onResetHouse?: () => void
  isMuted?: boolean
}

const TIER_TITLES: Record<number, string> = {
  1: "Foundational Core (Transmutation)",
  2: "Modern Architecture & Enterprise Systems (Thaumaturgy & Alchemy)",
  3: "Cloud Infrastructure & Creative 3D (Alchemy & Thaumaturgy)",
  4: "Distributed Systems & Agentic AI (Divination)",
  5: "Post-Quantum Cryptography & Frontier Research",
}

export function AstrolabeRoadmapAccordion({
  nodes,
  houses,
  onSelectNode,
  selectedHouse = "all",
  onResetHouse,
  isMuted = false,
}: AstrolabeRoadmapAccordionProps) {
  const mode = useViewModeStore((s) => s.mode)
  const isDeepDive = mode === "deep"

  const visibleNodes = React.useMemo(() => {
    if (!selectedHouse || selectedHouse === "all") return nodes
    return nodes.filter((n) => n.category === selectedHouse)
  }, [nodes, selectedHouse])

  // Memoized grouping of nodes by tier
  const { tiersMap, sortedTiers } = React.useMemo(() => {
    const map = new Map<number, PositionedSkillNode[]>()
    for (const node of visibleNodes) {
      if (!map.has(node.tier)) {
        map.set(node.tier, [])
      }
      map.get(node.tier)!.push(node)
    }
    const sorted = Array.from(map.keys()).sort((a, b) => a - b)
    return { tiersMap: map, sortedTiers: sorted }
  }, [visibleNodes])

  const [openTiers, setOpenTiers] = React.useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
  })

  const toggleTier = (tier: number) => {
    playBrassClick(isMuted)
    setOpenTiers((prev) => ({ ...prev, [tier]: !prev[tier] }))
  }

  const handleNodeClick = (nodeId: string) => {
    // Delegate chime playback to parent selection handler so audio plays only once
    onSelectNode(nodeId)
  }

  if (sortedTiers.length === 0) {
    return (
      <GlassCard className="p-8 text-center flex flex-col items-center gap-3 border-white/10">
        <Sparkles className="size-6 text-white/40" />
        <p className="text-sm font-medium text-white/75">
          No constellation skills found in this celestial house.
        </p>
        {onResetHouse && (
          <button
            type="button"
            onClick={onResetHouse}
            className="px-4 py-2 rounded-xl bg-mode-accent/15 hover:bg-mode-accent/25 border border-mode-accent/35 text-xs font-mono text-mode-accent-bright transition-colors cursor-pointer"
          >
            Show All Houses
          </button>
        )}
      </GlassCard>
    )
  }

  return (
    <div className="w-full space-y-4">
      <div className="space-y-4" role="list" aria-label="Celestial Constellation Tiers">
        {sortedTiers.map((tier) => {
          const tierNodes = tiersMap.get(tier) || []
          const tierTitle = TIER_TITLES[tier] || `Tier ${tier} Constellations`
          const isOpen = !!openTiers[tier]
          const headerId = `astrolabe-tier-header-${tier}`
          const panelId = `astrolabe-tier-panel-${tier}`
          const masteredCount = tierNodes.filter((n) => n.status === "mastered").length

          return (
            <div key={tier} role="listitem">
              <GlassCard
                interactive={false}
                className="overflow-hidden border border-white/10 transition-colors"
              >
                <button
                  type="button"
                  id={headerId}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleTier(tier)}
                  className="w-full min-h-[52px] flex items-center justify-between gap-4 p-4 md:p-5 text-left transition-colors hover:bg-white/[0.03] focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-white/10 text-white/90 border border-white/10 shadow-sm">
                      TIER {tier}
                    </span>
                    <span className="text-sm md:text-base font-semibold text-white tracking-tight">
                      {tierTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-mono text-white/50 shrink-0">
                    <span className="hidden sm:inline">
                      {masteredCount} / {tierNodes.length} Mastered
                    </span>
                    <ChevronDown
                      className={`size-4 text-white/60 transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={headerId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 pt-0 md:p-5 md:pt-0 grid grid-cols-1 gap-3 border-t border-white/5">
                        {tierNodes.map((node) => {
                          const houseDef = houses.find((h) => h.id === node.category)
                          const houseColor = houseDef?.color || "#4AFFB4"

                          return (
                            <button
                              key={node.id}
                              type="button"
                              onClick={() => handleNodeClick(node.id)}
                              className="w-full text-left p-4 min-h-[48px] rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.08] hover:border-white/20 transition-all duration-200 cursor-pointer space-y-3 focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60"
                              aria-label={`Inspect ${node.label}, ${node.status}`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="size-2 rounded-full inline-block shrink-0"
                                      style={{
                                        backgroundColor: houseColor,
                                        boxShadow: `0 0 6px ${houseColor}`,
                                      }}
                                      aria-hidden="true"
                                    />
                                    <span className="text-[10px] font-mono uppercase tracking-wider text-white/60">
                                      {houseDef?.label || node.category}
                                    </span>
                                    {node.magnitude && (
                                      <span className="inline-flex items-center gap-0.5 text-[9px] font-mono text-amber-300/80 px-1.5 py-0.5 rounded bg-amber-500/10">
                                        <Star className="size-2.5 fill-amber-400 text-amber-400" />
                                        <span>Mag {node.magnitude}</span>
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="text-base font-semibold text-white">
                                    {node.label}
                                  </h4>
                                </div>

                                <div className="shrink-0 flex items-center gap-2">
                                  {isDeepDive && node.masteryPercentage !== undefined && (
                                    <span className="text-[10px] font-mono text-mode-accent-bright px-2 py-0.5 rounded bg-mode-accent/10 border border-mode-accent/25">
                                      {node.masteryPercentage}%
                                    </span>
                                  )}
                                  {node.status === "mastered" && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                                      <CheckCircle2 className="size-3" /> Mastered
                                    </span>
                                  )}
                                  {node.status === "in-progress" && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-[0_0_8px_rgba(245,158,11,0.2)]">
                                      <Sparkles className="size-3" /> In Progress
                                    </span>
                                  )}
                                  {node.status === "locked" && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/5 text-white/40 border border-white/10">
                                      <Lock className="size-3" /> Locked
                                    </span>
                                  )}
                                </div>
                              </div>

                              <p className={`text-xs text-white/70 leading-relaxed ${isDeepDive ? "" : "line-clamp-2"}`}>
                                {node.description}
                              </p>

                              {isDeepDive && node.skills && node.skills.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {node.skills.slice(0, 6).map((sk) => (
                                    <span
                                      key={sk}
                                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.04] border border-white/10 text-white/65"
                                    >
                                      {sk}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {node.linkedProject && (
                                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs font-mono text-amber-300">
                                  <span>Project Sigil: {node.linkedProject.title}</span>
                                  <ArrowUpRight className="size-3.5" />
                                </div>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </GlassCard>
            </div>
          )
        })}
      </div>
    </div>
  )
}
