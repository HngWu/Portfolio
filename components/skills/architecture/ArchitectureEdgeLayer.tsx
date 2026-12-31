"use client"

import * as React from "react"
import type { EdgeKind, PositionedArchitectureEdge } from "@/types/skills-architecture"

interface ArchitectureEdgeLayerProps {
  width: number
  height: number
  edges: PositionedArchitectureEdge[]
  selectedEdgeId: string | null
  highlightedEdgeIds: Set<string>
  hasFocusContext: boolean
  isDeep: boolean
  prefersReducedMotion: boolean
  onSelectEdge: (edgeId: string) => void
}

function getEdgeColor(kind: EdgeKind, isHighlighted: boolean, isSelected: boolean): string {
  if (isSelected) return "#FFFFFF"
  switch (kind) {
    case "fallback":
      return isHighlighted ? "#FBBF24" : "rgba(251, 191, 36, 0.42)"
    case "auth":
      return isHighlighted ? "#FF6B9E" : "rgba(255, 74, 143, 0.38)"
    case "event":
      return isHighlighted ? "#C084FC" : "rgba(192, 132, 252, 0.36)"
    case "control":
      return isHighlighted ? "#6AFFFF" : "rgba(106, 255, 255, 0.32)"
    case "data-flow":
      return isHighlighted ? "#4AFFB4" : "rgba(74, 255, 180, 0.32)"
    case "render":
    default:
      return isHighlighted ? "#7BB2FF" : "rgba(74, 143, 255, 0.28)"
  }
}

function markerIdFor(kind: EdgeKind, active: boolean, uid: string): string {
  return `arch-arrow-${kind}-${active ? "active" : "base"}-${uid}`
}

export function ArchitectureEdgeLayer({
  width,
  height,
  edges,
  selectedEdgeId,
  highlightedEdgeIds,
  hasFocusContext,
  isDeep,
  prefersReducedMotion,
  onSelectEdge,
}: ArchitectureEdgeLayerProps) {
  const uid = React.useId().replace(/:/g, "")
  const kinds: EdgeKind[] = ["render", "data-flow", "control", "auth", "fallback", "event"]

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        {kinds.flatMap((kind) => [
          <marker
            key={`${kind}-base`}
            id={markerIdFor(kind, false, uid)}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.8 5 L 1 8.5 z" fill={getEdgeColor(kind, false, false)} />
          </marker>,
          <marker
            key={`${kind}-active`}
            id={markerIdFor(kind, true, uid)}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.8 5 L 1 8.5 z" fill={getEdgeColor(kind, true, false)} />
          </marker>,
        ])}
      </defs>

      {edges.map((edge) => {
        const isSelected = selectedEdgeId === edge.id
        const isHighlighted = isSelected || highlightedEdgeIds.has(edge.id)
        const isDimmed = hasFocusContext && !isHighlighted
        const isDashed = edge.kind === "fallback" || edge.evidenceStatus === "inferred"
        const strokeColor = getEdgeColor(edge.kind, isHighlighted, isSelected)
        const marker = `url(#${markerIdFor(edge.kind, isHighlighted, uid)})`
        const badgeText = isDeep ? edge.protocol : edge.label

        return (
          <g
            key={edge.id}
            style={{ opacity: isDimmed ? 0.1 : 1 }}
            className="transition-opacity duration-150"
          >
            {/* Rounded Orthogonal Connector */}
            <path
              d={edge.path}
              fill="none"
              stroke={strokeColor}
              strokeWidth={isSelected ? 2.6 : isHighlighted ? 2.1 : 1.35}
              strokeDasharray={isDashed ? "5 5" : undefined}
              markerEnd={marker}
              markerStart={edge.direction === "bidirectional" ? marker : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Subtle traveling pulse along highlighted edges only */}
            {isHighlighted && !prefersReducedMotion && (
              <path
                d={edge.path}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={1.6}
                strokeDasharray="5 16"
                strokeLinecap="round"
                opacity={0.75}
                className="animate-[archFlow_1.4s_linear_infinite]"
              />
            )}

            {/* Figma-style source anchor dot */}
            <circle
              cx={edge.startX}
              cy={edge.startY}
              r={isHighlighted ? 3.5 : 2.5}
              fill="#0b0d12"
              stroke={strokeColor}
              strokeWidth={1.5}
            />

            {/* Wide interactive click target */}
            <path
              d={edge.path}
              fill="none"
              stroke="transparent"
              strokeWidth={14}
              className="pointer-events-auto cursor-pointer"
              onClick={(e) => {
                e.stopPropagation()
                onSelectEdge(edge.id)
              }}
            />

            {/* Clean protocol pill shown only when highlighted or selected */}
            {(isHighlighted || isSelected) && (
              <g
                transform={`translate(${edge.labelX}, ${edge.labelY})`}
                className="pointer-events-auto cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectEdge(edge.id)
                }}
              >
                <rect
                  x={-Math.max(38, badgeText.length * 3.4 + 10)}
                  y={-10}
                  width={Math.max(76, badgeText.length * 6.8 + 20)}
                  height={20}
                  rx={6}
                  fill="#0b0d14"
                  fillOpacity={0.96}
                  stroke={strokeColor}
                  strokeWidth={1}
                />
                <text
                  x={0}
                  y={3.5}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="9.5"
                  fontFamily="var(--font-mono), monospace"
                >
                  {badgeText}
                </text>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}
