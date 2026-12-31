"use client"

import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import type { ArchitectureViewPreset } from "@/types/skills-architecture"
import { ViewModeToggle } from "@/components/nav/ViewModeToggle"
import { PerformanceToggle } from "@/components/nav/PerformanceToggle"
import { SearchButton } from "@/components/nav/SearchButton"
import { usePageTransition } from "@/hooks/usePageTransition"
import { ArrowLeft, PanelLeft, PanelRight, ChevronRight } from "lucide-react"

interface FigmaTopBarProps {
  version: string
  presets: ArchitectureViewPreset[]
  activePresetId: string
  isRailOpen: boolean
  isInspectorOpen: boolean
  onSelectPreset: (presetId: string) => void
  onToggleRail: () => void
  onToggleInspector: () => void
}

export function FigmaTopBar({
  version,
  presets,
  activePresetId,
  isRailOpen,
  isInspectorOpen,
  onSelectPreset,
  onToggleRail,
  onToggleInspector,
}: FigmaTopBarProps) {
  const { navigateWithTransition } = usePageTransition()

  return (
    <header
      aria-label="Architecture Workspace Header"
      className="relative z-40 flex h-12 w-full shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[#101218]/95 px-2.5 sm:px-3.5 backdrop-blur-xl select-none"
    >
      {/* Left: Back to Home + Breadcrumb + Left Rail Toggle */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <Link
          href="/"
          onClick={(e) => {
            e.preventDefault()
            navigateWithTransition("/")
          }}
          aria-label="Back to home"
          title="Back to home"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:bg-white/[0.08] hover:text-white transition-colors"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={onToggleRail}
          aria-pressed={isRailOpen}
          aria-label={isRailOpen ? "Hide layers sidebar" : "Show layers sidebar"}
          title="Toggle Left Panel"
          className={cn(
            "hidden lg:flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer",
            isRailOpen
              ? "border-mode-accent/50 bg-mode-accent/15 text-mode-accent-bright"
              : "border-white/10 bg-white/[0.03] text-white/55 hover:text-white"
          )}
        >
          <PanelLeft className="size-3.5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1 min-w-0 text-xs">
          <span className="hidden sm:inline text-white/40 font-mono">Portfolio</span>
          <ChevronRight className="hidden sm:inline size-3 text-white/25 shrink-0" aria-hidden="true" />
          <h1 className="truncate font-semibold text-white/95 tracking-tight">
            Architecture
          </h1>
          <span className="hidden md:inline-flex items-center rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9.5px] font-mono text-white/50 shrink-0">
            v{version}
          </span>
        </div>
      </div>

      {/* Center: Compact Figma-Style Viewpoint Tabs */}
      <nav
        aria-label="Architecture Viewpoints"
        className="hidden md:flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-black/40 p-0.5 overflow-x-auto max-w-[44vw] scrollbar-none"
      >
        {presets.map((preset) => {
          const isActive = activePresetId === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-pressed={isActive}
              title={preset.description}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap transition-colors cursor-pointer",
                isActive
                  ? "bg-white/12 text-white font-medium shadow-sm"
                  : "text-white/50 hover:text-white/85"
              )}
            >
              {preset.label}
            </button>
          )
        })}
      </nav>

      {/* Right: Integrated Global Controls + Inspector Toggle */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="hidden sm:flex items-center gap-1.5 scale-[0.88] origin-right">
          <SearchButton />
          <PerformanceToggle />
          <ViewModeToggle />
        </div>
        <div className="flex sm:hidden items-center gap-1">
          <SearchButton />
        </div>

        <button
          type="button"
          onClick={onToggleInspector}
          aria-pressed={isInspectorOpen}
          aria-label={isInspectorOpen ? "Hide properties inspector" : "Show properties inspector"}
          title="Toggle Properties Panel"
          className={cn(
            "hidden lg:flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer",
            isInspectorOpen
              ? "border-mode-accent/50 bg-mode-accent/15 text-mode-accent-bright"
              : "border-white/10 bg-white/[0.03] text-white/55 hover:text-white"
          )}
        >
          <PanelRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
