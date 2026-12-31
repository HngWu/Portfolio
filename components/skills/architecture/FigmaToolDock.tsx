"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import type { FigmaToolMode, SkillsMapViewMode } from "@/store/useSkillsMapStore"
import {
  MousePointer2,
  Hand,
  Maximize2,
  Focus,
  Map as MapIcon,
  Table2,
  Briefcase,
  Compass,
} from "lucide-react"

interface FigmaToolDockProps {
  toolMode: FigmaToolMode
  viewMode: SkillsMapViewMode
  showMinimap: boolean
  hasSelectedNode: boolean
  experienceCount: number
  className?: string
  onSetToolMode: (mode: FigmaToolMode) => void
  onSetViewMode: (mode: SkillsMapViewMode) => void
  onFitView: () => void
  onZoomToSelection: () => void
  onToggleMinimap: () => void
  onOpenExperienceStack: () => void
}

export function FigmaToolDock({
  toolMode,
  viewMode,
  showMinimap,
  hasSelectedNode,
  experienceCount,
  className,
  onSetToolMode,
  onSetViewMode,
  onFitView,
  onZoomToSelection,
  onToggleMinimap,
  onOpenExperienceStack,
}: FigmaToolDockProps) {
  return (
    <div
      role="toolbar"
      aria-label="Canvas Tool Dock"
      className={cn(
        "pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-white/12 bg-[#12141c]/94 p-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl scrollbar-none",
        className
      )}
    >
      {/* Select / Hand tools (Map view only) */}
      {viewMode === "map" && (
        <div className="hidden md:flex items-center gap-0.5 pr-1.5 border-r border-white/10">
          <button
            type="button"
            onClick={() => onSetToolMode("select")}
            aria-pressed={toolMode === "select"}
            title="Select Tool (V)"
            aria-label="Select tool"
            className={cn(
              "flex size-8 items-center justify-center rounded-xl transition-colors cursor-pointer",
              toolMode === "select"
                ? "bg-lume-secondary/25 text-white border border-lume-secondary/50"
                : "text-white/60 hover:bg-white/10 hover:text-white border border-transparent"
            )}
          >
            <MousePointer2 className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSetToolMode("hand")}
            aria-pressed={toolMode === "hand"}
            title="Hand / Pan Tool (H or hold Space)"
            aria-label="Hand pan tool"
            className={cn(
              "flex size-8 items-center justify-center rounded-xl transition-colors cursor-pointer",
              toolMode === "hand"
                ? "bg-lume-secondary/25 text-white border border-lume-secondary/50"
                : "text-white/60 hover:bg-white/10 hover:text-white border border-transparent"
            )}
          >
            <Hand className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Fit / Focus shortcuts */}
      {viewMode === "map" && (
        <div className="hidden md:flex items-center gap-0.5 pr-1.5 border-r border-white/10">
          <button
            type="button"
            onClick={onFitView}
            title="Fit All Frames (Shift+1)"
            aria-label="Fit all frames"
            className="flex size-8 items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <Maximize2 className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onZoomToSelection}
            disabled={!hasSelectedNode}
            title="Zoom to Selection (Shift+2)"
            aria-label="Zoom to selection"
            className="flex size-8 items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
          >
            <Focus className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleMinimap}
            aria-pressed={showMinimap}
            title="Toggle Minimap"
            aria-label="Toggle minimap"
            className={cn(
              "hidden @[760px]/canvas:flex size-8 items-center justify-center rounded-xl transition-colors cursor-pointer",
              showMinimap
                ? "bg-white/12 text-white"
                : "text-white/50 hover:bg-white/10 hover:text-white"
            )}
          >
            <Compass className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Canvas vs Text Outline toggle */}
      <div className="flex items-center gap-0.5 rounded-xl bg-black/40 p-0.5 border border-white/[0.06]">
        <button
          type="button"
          onClick={() => onSetViewMode("map")}
          aria-pressed={viewMode === "map"}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap",
            viewMode === "map" ? "bg-white/14 text-white" : "text-white/50 hover:text-white"
          )}
        >
          <MapIcon className="size-3.5" aria-hidden="true" />
          <span>Canvas</span>
        </button>
        <button
          type="button"
          onClick={() => onSetViewMode("text")}
          aria-pressed={viewMode === "text"}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap",
            viewMode === "text" ? "bg-white/14 text-white" : "text-white/50 hover:text-white"
          )}
        >
          <Table2 className="size-3.5" aria-hidden="true" />
          <span>Outline</span>
        </button>
      </div>

      {/* Off-site Experience Stack Slide-over Trigger */}
      <button
        type="button"
        onClick={onOpenExperienceStack}
        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-[11px] font-mono text-amber-200 hover:bg-amber-400/20 hover:text-white transition-colors cursor-pointer whitespace-nowrap ml-0.5"
      >
        <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline @[760px]/canvas:hidden">Stack</span>
        <span className="hidden @[760px]/canvas:inline">Experience Stack</span>
        <span className="rounded bg-black/40 px-1 py-0.5 text-[9.5px] tabular-nums">
          {experienceCount}
        </span>
      </button>
    </div>
  )
}
