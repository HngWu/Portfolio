"use client"

import * as React from "react"
import type { ComputedArchitectureLayout } from "@/types/skills-architecture"

interface FigmaMinimapProps {
  layout: ComputedArchitectureLayout
  viewportWidth: number
  viewportHeight: number
  transform: { x: number; y: number; scale: number }
  selectedNodeId: string | null
  onJumpToCanvasPoint: (canvasX: number, canvasY: number) => void
}

const MINI_W = 168
const MINI_H = 108

export function FigmaMinimap({
  layout,
  viewportWidth,
  viewportHeight,
  transform,
  selectedNodeId,
  onJumpToCanvasPoint,
}: FigmaMinimapProps) {
  if (layout.width <= 0 || layout.height <= 0) return null

  const scale = Math.min((MINI_W - 12) / layout.width, (MINI_H - 12) / layout.height)
  const offsetX = (MINI_W - layout.width * scale) / 2
  const offsetY = (MINI_H - layout.height * scale) / 2

  // Compute current visible canvas rectangle inside minimap coords
  const viewX = (-transform.x / transform.scale) * scale + offsetX
  const viewY = (-transform.y / transform.scale) * scale + offsetY
  const viewW = Math.min(MINI_W, (viewportWidth / transform.scale) * scale)
  const viewH = Math.min(MINI_H, (viewportHeight / transform.scale) * scale)

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    const canvasX = (mx - offsetX) / scale
    const canvasY = (my - offsetY) / scale
    onJumpToCanvasPoint(canvasX, canvasY)
  }

  return (
    <div
      className="hidden @[760px]/canvas:block rounded-xl border border-white/12 bg-[#0f1118]/92 p-1 shadow-2xl backdrop-blur-xl"
      aria-label="Canvas minimap"
    >
      <svg
        width={MINI_W}
        height={MINI_H}
        viewBox={`0 0 ${MINI_W} ${MINI_H}`}
        onClick={handleClick}
        className="block h-[108px] w-[168px] 2xl:h-[132px] 2xl:w-[204px] cursor-crosshair rounded-lg bg-[#07080d]"
      >
        {layout.lanes.map((lane) => (
          <rect
            key={lane.id}
            x={offsetX + lane.x * scale}
            y={offsetY + lane.y * scale}
            width={lane.width * scale}
            height={lane.height * scale}
            rx={3}
            fill="rgba(255,255,255,0.03)"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth={0.75}
          />
        ))}
        {layout.nodes.map((node) => (
          <rect
            key={node.id}
            x={offsetX + node.x * scale}
            y={offsetY + node.y * scale}
            width={Math.max(4, node.width * scale)}
            height={Math.max(3, node.height * scale)}
            rx={1.5}
            fill={
              selectedNodeId === node.id
                ? "#4AFFB4"
                : node.layer === "client"
                  ? "rgba(74, 143, 255, 0.72)"
                  : node.layer === "app"
                    ? "rgba(251, 191, 36, 0.65)"
                    : "rgba(74, 255, 180, 0.65)"
            }
          />
        ))}
        {/* Current viewport indicator */}
        <rect
          x={viewX}
          y={viewY}
          width={Math.max(10, viewW)}
          height={Math.max(8, viewH)}
          rx={2}
          fill="rgba(255,255,255,0.06)"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth={1}
        />
      </svg>
    </div>
  )
}
