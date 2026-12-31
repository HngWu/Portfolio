"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import type { NodeKind, PositionedArchitectureNode } from "@/types/skills-architecture"
import {
  AppWindow,
  Box,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  HardDrive,
  Lock,
  Route,
  Server,
  Shield,
} from "lucide-react"

export function NodeKindIcon({ kind, className }: { kind: NodeKind; className?: string }) {
  switch (kind) {
    case "shell":
      return <AppWindow className={className} aria-hidden="true" />
    case "route":
      return <Route className={className} aria-hidden="true" />
    case "component":
      return <Box className={className} aria-hidden="true" />
    case "engine":
      return <Cpu className={className} aria-hidden="true" />
    case "store":
      return <GitBranch className={className} aria-hidden="true" />
    case "action":
      return <Server className={className} aria-hidden="true" />
    case "guard":
      return <Shield className={className} aria-hidden="true" />
    case "service":
      return <FileCode2 className={className} aria-hidden="true" />
    case "database":
      return <Database className={className} aria-hidden="true" />
    case "asset":
      return <HardDrive className={className} aria-hidden="true" />
    default:
      return <Lock className={className} aria-hidden="true" />
  }
}

export type NodeVisualState =
  | "default"
  | "selected"
  | "hovered"
  | "upstream"
  | "downstream"
  | "neighbor"
  | "dimmed"

interface ArchitectureNodeCardProps {
  node: PositionedArchitectureNode
  accentToken: string
  isDeep: boolean
  visualState: NodeVisualState
  skillCount: number
  onSelect: (nodeId: string) => void
  onHover: (nodeId: string | null) => void
  positioned?: boolean
}

export function ArchitectureNodeCard({
  node,
  accentToken,
  isDeep,
  visualState,
  skillCount,
  onSelect,
  onHover,
  positioned = true,
}: ArchitectureNodeCardProps) {
  const accentVar = `var(${accentToken})`
  const isSelected = visualState === "selected"
  const isUpstream = visualState === "upstream"
  const isDownstream = visualState === "downstream"
  const isNeighbor = visualState === "neighbor"
  const isHovered = visualState === "hovered"
  const isDimmed = visualState === "dimmed"

  const highlightColor = isSelected
    ? "#4A8FFF"
    : isUpstream
      ? "var(--lume-primary)"
      : isDownstream
        ? "var(--mode-accent-bright)"
        : accentVar

  const borderStyle =
    isSelected || isHovered || isUpstream || isDownstream || isNeighbor
      ? `color-mix(in srgb, ${highlightColor} ${isSelected ? "100%" : "68%"}, transparent)`
      : "rgba(255,255,255,0.12)"

  const shadowStyle = isSelected
    ? "0 0 0 1px #4A8FFF, 0 10px 28px rgba(0,0,0,0.52)"
    : isHovered || isUpstream || isDownstream
      ? `0 0 16px color-mix(in srgb, ${highlightColor} 22%, transparent), 0 8px 20px rgba(0,0,0,0.42)`
      : "0 4px 14px rgba(0,0,0,0.34)"

  return (
    <button
      type="button"
      data-arch-node={node.id}
      data-layer={node.layer}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(node.id)
      }}
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(node.id)}
      onBlur={() => onHover(null)}
      aria-pressed={isSelected}
      aria-label={`${node.label} (${node.layer} layer). Decision: ${node.judgment.decision}`}
      style={
        positioned
          ? {
              left: node.x,
              top: node.y,
              width: node.width,
              height: node.height,
              borderColor: borderStyle,
              boxShadow: shadowStyle,
            }
          : {
              borderColor: borderStyle,
              boxShadow: shadowStyle,
            }
      }
      className={cn(
        positioned ? "absolute" : "relative w-full min-h-[86px]",
        "group/node flex flex-col justify-between rounded-xl border px-3.5 py-2.5 text-left outline-none cursor-pointer transition-[opacity,border-color,box-shadow] duration-150 select-none",
        isDeep ? "bg-[#0c121f]" : "bg-[#15171f]",
        "focus-visible:ring-2 focus-visible:ring-lume-secondary focus-visible:ring-offset-1 focus-visible:ring-offset-[#0b0d12]",
        isDimmed ? "opacity-25" : "opacity-100"
      )}
    >
      {/* Subtle Figma-style 4 corner selection handles when selected */}
      {isSelected && positioned && (
        <>
          <span aria-hidden="true" className="pointer-events-none absolute -top-1 -left-1 size-2 rounded-[2px] border border-[#4A8FFF] bg-white" />
          <span aria-hidden="true" className="pointer-events-none absolute -top-1 -right-1 size-2 rounded-[2px] border border-[#4A8FFF] bg-white" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 -left-1 size-2 rounded-[2px] border border-[#4A8FFF] bg-white" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 -right-1 size-2 rounded-[2px] border border-[#4A8FFF] bg-white" />
        </>
      )}

      {/* Row 1: Icon + Short Label + Evidence Status dot */}
      <div className="flex items-start justify-between gap-2 w-full">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-md border"
            style={{
              borderColor: `color-mix(in srgb, ${accentVar} 40%, rgba(255,255,255,0.1))`,
              backgroundColor: `color-mix(in srgb, ${accentVar} 12%, transparent)`,
              color: accentVar,
            }}
          >
            <NodeKindIcon kind={node.kind} className="size-3.5" />
          </span>
          <span
            className={cn(
              "text-xs font-semibold leading-tight text-white truncate",
              isDeep && "font-mono text-[11px] tracking-tight"
            )}
          >
            {node.shortLabel}
          </span>
        </div>

        <span
          title={
            node.evidenceStatus === "verified"
              ? "Verified in active architecture"
              : "External/runtime dependency"
          }
          className={cn(
            "mt-1 size-1.5 shrink-0 rounded-full",
            node.evidenceStatus === "verified" ? "bg-emerald-400" : "bg-amber-400"
          )}
          aria-hidden="true"
        />
      </div>

      {/* Row 2: Judgment snippet (Quick-Pitch) or Constraint/Spec (Deep Dive) */}
      {isDeep ? (
        <div className="mt-1 flex items-center justify-between gap-2 text-[9.5px] font-mono text-white/55 w-full">
          <span className="truncate uppercase tracking-wider">
            {node.metricsNote ?? `${node.judgment.alternatives.length} alts weighed`}
          </span>
          <span className="shrink-0 tabular-nums text-white/70">{skillCount}s</span>
        </div>
      ) : (
        <p className="mt-1 text-[10.5px] leading-snug text-white/60 line-clamp-2 w-full">
          {node.judgment.decision}
        </p>
      )}

      {/* Trace direction pill */}
      {(isUpstream || isDownstream) && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -top-2.5 right-2 rounded px-1.5 py-[1px] text-[8.5px] font-mono uppercase tracking-wider border",
            isUpstream
              ? "bg-[#061c14] border-lume-primary/60 text-lume-primary"
              : "bg-[#091529] border-mode-accent-bright/60 text-mode-accent-bright"
          )}
        >
          {isUpstream ? "upstream" : "downstream"}
        </span>
      )}
    </button>
  )
}
