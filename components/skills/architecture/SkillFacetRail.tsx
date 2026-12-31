"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import type {
  ArchitectureLayerId,
  CrossCuttingTag,
  SkillCategory,
  SkillsArchitectureDataset,
} from "@/types/skills-architecture"
import type { LeftRailTab } from "@/store/useSkillsMapStore"
import { countNodesBySkill } from "@/lib/skills/architecture-graph"
import { NodeKindIcon } from "./ArchitectureNodeCard"
import { ViewModeToggle } from "@/components/nav/ViewModeToggle"
import { PerformanceToggle } from "@/components/nav/PerformanceToggle"
import {
  Search,
  X,
  ChevronRight,
  ChevronDown,
  Frame,
  RotateCcw,
  Briefcase,
} from "lucide-react"

interface SkillFacetRailProps {
  dataset: SkillsArchitectureDataset
  leftTab: LeftRailTab
  activeLayer: ArchitectureLayerId | "all"
  activeSkillId: string | null
  activeTag: CrossCuttingTag | null
  selectedNodeId: string | null
  searchQuery: string
  hasActiveFilters: boolean
  showMobileControls?: boolean
  searchInputRef: React.RefObject<HTMLInputElement | null>
  onSetLeftTab: (tab: LeftRailTab) => void
  onSelectLayer: (layer: ArchitectureLayerId | "all") => void
  onSelectSkill: (skillId: string | null) => void
  onSelectTag: (tag: CrossCuttingTag | null) => void
  onSelectNode: (nodeId: string) => void
  onSearchChange: (q: string) => void
  onResetFilters: () => void
  onOpenExperienceStack: () => void
  onClose?: () => void
}

const CROSS_CUTTING_TAGS: CrossCuttingTag[] = [
  "security",
  "performance",
  "fallback",
  "motion",
  "a11y",
]

export function SkillFacetRail({
  dataset,
  leftTab,
  activeLayer,
  activeSkillId,
  activeTag,
  selectedNodeId,
  searchQuery,
  hasActiveFilters,
  showMobileControls = false,
  searchInputRef,
  onSetLeftTab,
  onSelectLayer,
  onSelectSkill,
  onSelectTag,
  onSelectNode,
  onSearchChange,
  onResetFilters,
  onOpenExperienceStack,
  onClose,
}: SkillFacetRailProps) {
  const skillCounts = React.useMemo(() => countNodesBySkill(dataset), [dataset])
  const [openFrames, setOpenFrames] = React.useState<Record<ArchitectureLayerId, boolean>>({
    client: true,
    app: true,
    data: true,
  })

  const groupedSkills = React.useMemo(() => {
    const map = new Map<SkillCategory, typeof dataset.skills>()
    for (const s of dataset.skills) {
      const list = map.get(s.category) ?? []
      list.push(s)
      map.set(s.category, list)
    }
    return Array.from(map.entries())
  }, [dataset])

  return (
    <aside
      aria-label="Architecture Layers and Skills"
      className="flex h-full w-full lg:w-[232px] xl:w-[256px] 2xl:w-[284px] min-[2200px]:w-[308px] shrink-0 flex-col border-r border-white/[0.08] bg-[#101218]/96 select-none overflow-hidden"
    >
      {/* Panel Tab Switcher (Figma Layers / Skills style) */}
      <div className="flex items-center justify-between border-b border-white/[0.08] px-2.5 h-10 shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSetLeftTab("layers")}
            aria-pressed={leftTab === "layers"}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
              leftTab === "layers"
                ? "bg-white/10 text-white"
                : "text-white/45 hover:text-white/80"
            )}
          >
            Layers
          </button>
          <button
            type="button"
            onClick={() => onSetLeftTab("skills")}
            aria-pressed={leftTab === "skills"}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
              leftTab === "skills"
                ? "bg-white/10 text-white"
                : "text-white/45 hover:text-white/80"
            )}
          >
            Skills
          </button>
        </div>

        <div className="flex items-center gap-1">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              title="Reset all filters"
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-mono text-white/55 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="size-2.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close layers and filters drawer"
              className="flex size-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile-only site controls (Quick/Deep + Performance FX) */}
      {showMobileControls && (
        <div className="flex sm:hidden items-center justify-between gap-2 border-b border-white/[0.06] px-2.5 py-2 shrink-0">
          <PerformanceToggle />
          <ViewModeToggle />
        </div>
      )}

      {/* Inline Search */}
      <div className="p-2.5 border-b border-white/[0.06] shrink-0">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-white/35"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Find decision, skill... (/)"
            aria-label="Search nodes, decisions, or skills"
            className="w-full h-9 rounded-lg border border-white/[0.08] bg-black/40 pl-7 pr-7 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-lume-secondary/60"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto scrollbar-custom p-2 space-y-3">
        {leftTab === "layers" ? (
          <>
            {/* Figma Artboard Tree */}
            <div className="space-y-1">
              {dataset.layers.map((layer) => {
                const layerNodes = dataset.nodes
                  .filter((n) => n.layer === layer.id)
                  .sort((a, b) => a.grid.row - b.grid.row || a.grid.col - b.grid.col)
                const isOpen = openFrames[layer.id]
                const isFocused = activeLayer === layer.id
                const accentVar = `var(${layer.accentToken})`

                return (
                  <div key={layer.id} className="space-y-0.5">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFrames((prev) => ({ ...prev, [layer.id]: !prev[layer.id] }))
                        }
                        aria-label={`${isOpen ? "Collapse" : "Expand"} ${layer.label}`}
                        className="flex size-5 items-center justify-center rounded text-white/40 hover:text-white cursor-pointer shrink-0"
                      >
                        {isOpen ? (
                          <ChevronDown className="size-3" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="size-3" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectLayer(isFocused ? "all" : layer.id)}
                        aria-pressed={isFocused}
                        className={cn(
                          "flex flex-1 items-center justify-between gap-2 rounded-md px-1.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer min-w-0",
                          isFocused
                            ? "bg-white/10 text-white"
                            : "text-white/80 hover:bg-white/[0.05]"
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Frame
                            className="size-3.5 shrink-0"
                            style={{ color: accentVar }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{layer.shortLabel} Layer</span>
                        </span>
                        <span className="text-[11px] font-mono text-white/40 tabular-nums">
                          {layerNodes.length}
                        </span>
                      </button>
                    </div>

                    {isOpen && (
                      <div className="pl-5 space-y-0.5">
                        {layerNodes.map((node) => {
                          const isSelected = selectedNodeId === node.id
                          return (
                            <button
                              key={node.id}
                              type="button"
                              onClick={() => onSelectNode(node.id)}
                              aria-pressed={isSelected}
                              className={cn(
                                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors cursor-pointer",
                                isSelected
                                  ? "bg-lume-secondary/20 text-white border border-lume-secondary/45"
                                  : "text-white/65 hover:bg-white/[0.05] hover:text-white border border-transparent"
                              )}
                            >
                              <NodeKindIcon
                                kind={node.kind}
                                className={cn(
                                  "size-3.5 shrink-0",
                                  isSelected ? "text-lume-secondary" : "text-white/45"
                                )}
                              />
                              <span className="truncate">{node.shortLabel}</span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Cross-Cutting Concern Filter Chips */}
            <div className="pt-2 border-t border-white/[0.06] space-y-2 px-1">
              <div className="text-[11px] font-mono uppercase tracking-widest text-white/40">
                Concern Lens
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CROSS_CUTTING_TAGS.map((tag) => {
                  const isSelected = activeTag === tag
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onSelectTag(isSelected ? null : tag)}
                      aria-pressed={isSelected}
                      className={cn(
                        "rounded-md border px-2 py-1 text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer",
                        isSelected
                          ? "border-lume-primary/60 bg-lume-primary/15 text-lume-primary"
                          : "border-white/[0.08] bg-white/[0.02] text-white/55 hover:text-white hover:border-white/20"
                      )}
                    >
                      {tag}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-3 px-0.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-mono uppercase tracking-widest text-white/45">
                Site Stack ({dataset.skills.length})
              </span>
              {activeSkillId && (
                <button
                  type="button"
                  onClick={() => onSelectSkill(null)}
                  className="text-[11px] font-mono text-lume-primary hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {groupedSkills.map(([category, skills]) => (
              <div key={category} className="space-y-0.5">
                <div className="px-1.5 pb-0.5 text-[10.5px] font-mono uppercase tracking-wider text-white/40">
                  {category}
                </div>
                {skills.map((skill) => {
                  const isSelected = activeSkillId === skill.id
                  const count = skillCounts.get(skill.id) ?? 0
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => onSelectSkill(isSelected ? null : skill.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs font-mono transition-colors cursor-pointer border",
                        isSelected
                          ? "border-lume-secondary/50 bg-lume-secondary/15 text-white"
                          : "border-transparent text-white/70 hover:bg-white/[0.05] hover:text-white"
                      )}
                    >
                      <span className="truncate">{skill.name}</span>
                      <span className="text-[11px] text-white/40 tabular-nums shrink-0">
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Link to Off-Site Experience Stack Drawer */}
      <div className="p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={onOpenExperienceStack}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.08] px-3 py-2 text-xs font-mono text-amber-200 hover:bg-amber-400/15 hover:text-white transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Experience Stack</span>
          </span>
          <span className="text-[11px] tabular-nums opacity-75">
            {dataset.additionalExperienceStack.length}
          </span>
        </button>
      </div>
    </aside>
  )
}
