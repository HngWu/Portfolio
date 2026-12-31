"use client"

import * as React from "react"
import { useReducedMotion } from "framer-motion"
import { cn } from "@/lib/utils"
import type {
  ArchitectureEdge,
  ArchitectureLayerId,
  ArchitectureNode,
  ComputedArchitectureLayout,
} from "@/types/skills-architecture"
import type { FigmaToolMode } from "@/store/useSkillsMapStore"
import { getNodeNeighborhood, getTransitiveTrace } from "@/lib/skills/architecture-graph"
import { ArchitectureEdgeLayer } from "./ArchitectureEdgeLayer"
import { ArchitectureNodeCard, type NodeVisualState } from "./ArchitectureNodeCard"
import { FigmaMinimap } from "./FigmaMinimap"
import { ZoomIn, ZoomOut, Maximize2, Frame } from "lucide-react"

interface ArchitectureCanvasProps {
  layout: ComputedArchitectureLayout
  visibleNodes: ArchitectureNode[]
  visibleEdges: ArchitectureEdge[]
  selectedNodeId: string | null
  selectedEdgeId: string | null
  hoveredNodeId: string | null
  traceMode: "neighbors" | "trace"
  toolMode: FigmaToolMode
  showMinimap: boolean
  isDeep: boolean
  focusLayer: ArchitectureLayerId | "all"
  focusRequest: { nodeId: string; nonce: number } | null
  toolDockSlot?: React.ReactNode
  onSelectNode: (nodeId: string) => void
  onSelectEdge: (edgeId: string) => void
  onHoverNode: (nodeId: string | null) => void
  onClearSelection: () => void
  canvasActionsRef?: React.MutableRefObject<{
    zoomIn: () => void
    zoomOut: () => void
    fit: () => void
    zoomToSelection: () => void
  } | null>
}

const LAYER_ORDER: ArchitectureLayerId[] = ["client", "app", "data"]

export function ArchitectureCanvas({
  layout,
  visibleNodes,
  visibleEdges,
  selectedNodeId,
  selectedEdgeId,
  hoveredNodeId,
  traceMode,
  toolMode,
  showMinimap,
  isDeep,
  focusLayer,
  focusRequest,
  toolDockSlot,
  onSelectNode,
  onSelectEdge,
  onHoverNode,
  onClearSelection,
  canvasActionsRef,
}: ArchitectureCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion())
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const [viewportSize, setViewportSize] = React.useState({ w: 960, h: 640 })
  const [transform, setTransform] = React.useState({ x: 32, y: 44, scale: 0.85 })
  const [isPanning, setIsPanning] = React.useState(false)
  const [isSpaceHeld, setIsSpaceHeld] = React.useState(false)
  const [showMobileDiagram, setShowMobileDiagram] = React.useState(false)

  const panStartRef = React.useRef<{ x: number; y: number; startX: number; startY: number } | null>(
    null
  )
  const pinchStartRef = React.useRef<{ dist: number; scale: number } | null>(null)
  const hasUserTransformedRef = React.useRef(false)

  const clampPan = React.useCallback(
    (x: number, y: number, scale: number) => ({
      x: Math.max(-layout.width * scale * 0.85, Math.min(viewportSize.w * 0.85, x)),
      y: Math.max(-layout.height * scale * 0.85, Math.min(viewportSize.h * 0.85, y)),
    }),
    [layout.width, layout.height, viewportSize.w, viewportSize.h]
  )

  const fitToViewport = React.useCallback(
    (opts?: { resetUserTransform?: boolean }) => {
      if (opts?.resetUserTransform) hasUserTransformedRef.current = false
      const el = viewportRef.current
      if (!el || layout.width === 0 || layout.height === 0) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      setViewportSize({ w: rect.width, h: rect.height })
      const topPad = 44
      const bottomPad = rect.width < 640 ? 124 : 84
      const sidePad = rect.width < 640 ? 24 : 48
      const availableW = Math.max(120, rect.width - sidePad)
      const availableH = Math.max(120, rect.height - topPad - bottomPad)
      const minScale = rect.width < 768 ? 0.26 : 0.42
      const maxScale = rect.width >= 1500 ? 1.28 : 1.05
      const scale = Math.max(
        minScale,
        Math.min(maxScale, Math.min(availableW / layout.width, availableH / layout.height))
      )
      const x = Math.round((rect.width - layout.width * scale) / 2)
      const y = Math.round(topPad + Math.max(0, (availableH - layout.height * scale) / 2))
      setTransform({ x, y, scale })
    },
    [layout.width, layout.height]
  )

  const zoomAt = React.useCallback(
    (nextScale: number, anchorX?: number, anchorY?: number) => {
      hasUserTransformedRef.current = true
      setTransform((prev) => {
        const clamped = Math.max(0.24, Math.min(1.85, Math.round(nextScale * 100) / 100))
        const cx = anchorX ?? viewportSize.w / 2
        const cy = anchorY ?? viewportSize.h / 2
        const canvasX = (cx - prev.x) / prev.scale
        const canvasY = (cy - prev.y) / prev.scale
        return {
          scale: clamped,
          x: Math.round(cx - canvasX * clamped),
          y: Math.round(cy - canvasY * clamped),
        }
      })
    },
    [viewportSize.w, viewportSize.h]
  )

  const zoomIn = React.useCallback(() => zoomAt(transform.scale + 0.14), [zoomAt, transform.scale])
  const zoomOut = React.useCallback(() => zoomAt(transform.scale - 0.14), [zoomAt, transform.scale])

  const focusNode = React.useCallback(
    (nodeId: string) => {
      const node = layout.nodeMap.get(nodeId)
      if (!node || !viewportRef.current) return
      const rect = viewportRef.current.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      hasUserTransformedRef.current = true
      const scale = Math.max(0.85, Math.min(1.2, transform.scale))
      const x = Math.round(rect.width / 2 - (node.x + node.width / 2) * scale)
      const y = Math.round((rect.height - 72) / 2 - (node.y + node.height / 2) * scale)
      setTransform({ x, y, scale })
    },
    [layout.nodeMap, transform.scale]
  )

  const zoomToSelection = React.useCallback(() => {
    if (selectedNodeId) focusNode(selectedNodeId)
  }, [selectedNodeId, focusNode])

  // Track viewport size with ResizeObserver and refit automatically until user pans/zooms
  React.useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    let raf = 0
    const update = () => {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        setViewportSize({ w: r.width, h: r.height })
        if (!hasUserTransformedRef.current) {
          cancelAnimationFrame(raf)
          raf = requestAnimationFrame(() => fitToViewport())
        }
      }
    }
    update()
    const obs = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null
    obs?.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      obs?.disconnect()
    }
  }, [fitToViewport])

  React.useEffect(() => {
    const raf = requestAnimationFrame(() => fitToViewport({ resetUserTransform: true }))
    return () => cancelAnimationFrame(raf)
  }, [fitToViewport])

  // Refit immediately when switching to Full Diagram on mobile
  React.useEffect(() => {
    if (!showMobileDiagram) return
    const raf = requestAnimationFrame(() => fitToViewport({ resetUserTransform: true }))
    return () => cancelAnimationFrame(raf)
  }, [showMobileDiagram, fitToViewport])

  React.useEffect(() => {
    if (focusRequest?.nodeId) {
      focusNode(focusRequest.nodeId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest?.nonce])

  React.useEffect(() => {
    if (canvasActionsRef) {
      canvasActionsRef.current = {
        zoomIn,
        zoomOut,
        fit: () => fitToViewport({ resetUserTransform: true }),
        zoomToSelection,
      }
    }
  }, [canvasActionsRef, zoomIn, zoomOut, fitToViewport, zoomToSelection])

  // Hold Space to pan (classic Figma interaction)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault()
        setIsSpaceHeld(true)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setIsSpaceHeld(false)
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
    }
  }, [])

  // Figma wheel convention: Ctrl/Cmd + Wheel zooms toward cursor; plain Wheel pans!
  React.useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      hasUserTransformedRef.current = true
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect()
        const cursorX = e.clientX - rect.left
        const cursorY = e.clientY - rect.top
        const factor = e.deltaY < 0 ? 1.09 : 0.92
        setTransform((prev) => {
          const nextScale = Math.max(0.24, Math.min(1.85, prev.scale * factor))
          const canvasX = (cursorX - prev.x) / prev.scale
          const canvasY = (cursorY - prev.y) / prev.scale
          return {
            scale: nextScale,
            x: cursorX - canvasX * nextScale,
            y: cursorY - canvasY * nextScale,
          }
        })
      } else {
        setTransform((prev) => {
          const next = clampPan(prev.x - e.deltaX, prev.y - e.deltaY, prev.scale)
          return { ...prev, x: next.x, y: next.y }
        })
      }
    }
    el.addEventListener("wheel", handleWheel, { passive: false })
    return () => el.removeEventListener("wheel", handleWheel)
  }, [clampPan])

  const focusNodeId = hoveredNodeId ?? selectedNodeId
  const { visualStates, highlightedEdgeIds, hasFocusContext } = React.useMemo(() => {
    const states = new Map<string, NodeVisualState>()
    const edgeSet = new Set<string>()

    if (selectedEdgeId) {
      const edge = visibleEdges.find((e) => e.id === selectedEdgeId)
      if (edge) {
        edgeSet.add(edge.id)
        for (const n of visibleNodes) {
          if (n.id === edge.from) states.set(n.id, "upstream")
          else if (n.id === edge.to) states.set(n.id, "downstream")
          else states.set(n.id, "dimmed")
        }
        return { visualStates: states, highlightedEdgeIds: edgeSet, hasFocusContext: true }
      }
    }

    if (!focusNodeId) {
      for (const n of visibleNodes) states.set(n.id, "default")
      return { visualStates: states, highlightedEdgeIds: edgeSet, hasFocusContext: false }
    }

    if (traceMode === "trace") {
      const trace = getTransitiveTrace(visibleEdges, focusNodeId)
      for (const id of trace.highlightedEdgeIds) edgeSet.add(id)
      for (const n of visibleNodes) {
        if (n.id === selectedNodeId) states.set(n.id, "selected")
        else if (n.id === hoveredNodeId) states.set(n.id, "hovered")
        else if (trace.upstreamNodeIds.has(n.id)) states.set(n.id, "upstream")
        else if (trace.downstreamNodeIds.has(n.id)) states.set(n.id, "downstream")
        else states.set(n.id, "dimmed")
      }
    } else {
      const { incomingEdges, outgoingEdges, neighborIds } = getNodeNeighborhood(
        visibleEdges,
        focusNodeId
      )
      for (const e of [...incomingEdges, ...outgoingEdges]) edgeSet.add(e.id)
      for (const n of visibleNodes) {
        if (n.id === selectedNodeId) states.set(n.id, "selected")
        else if (n.id === hoveredNodeId) states.set(n.id, "hovered")
        else if (neighborIds.has(n.id)) states.set(n.id, "neighbor")
        else states.set(n.id, "dimmed")
      }
    }

    return { visualStates: states, highlightedEdgeIds: edgeSet, hasFocusContext: true }
  }, [focusNodeId, hoveredNodeId, selectedNodeId, selectedEdgeId, traceMode, visibleEdges, visibleNodes])

  const effectivePanMode = toolMode === "hand" || isSpaceHeld

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!effectivePanMode && (e.target as HTMLElement).closest("[data-arch-node]")) return
    if (e.button !== 0 && e.button !== 1 && e.pointerType === "mouse") return
    setIsPanning(true)
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startX: transform.x,
      startY: transform.y,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panStartRef.current) return
    hasUserTransformedRef.current = true
    const next = clampPan(
      panStartRef.current.startX + (e.clientX - panStartRef.current.x),
      panStartRef.current.startY + (e.clientY - panStartRef.current.y),
      transform.scale
    )
    setTransform((prev) => ({ ...prev, x: next.x, y: next.y }))
  }

  const handlePointerUp = () => {
    setIsPanning(false)
    panStartRef.current = null
  }

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      pinchStartRef.current = { dist: Math.hypot(dx, dy), scale: transform.scale }
      setIsPanning(false)
    }
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current && pinchStartRef.current.dist > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      const dist = Math.hypot(dx, dy)
      zoomAt(pinchStartRef.current.scale * (dist / pinchStartRef.current.dist))
    }
  }

  const handleTouchEnd = () => {
    pinchStartRef.current = null
  }

  const handleJumpFromMinimap = (canvasX: number, canvasY: number) => {
    setTransform((prev) => ({
      ...prev,
      x: Math.round(viewportSize.w / 2 - canvasX * prev.scale),
      y: Math.round((viewportSize.h - 48) / 2 - canvasY * prev.scale),
    }))
  }

  const mobileLaneGroups = React.useMemo(() => {
    return LAYER_ORDER.map((id) => {
      const lane = layout.lanes.find((l) => l.id === id)
      const nodes = layout.nodes
        .filter((n) => n.layer === id)
        .sort((a, b) => a.grid.row - b.grid.row || a.grid.col - b.grid.col)
      return { id, lane, nodes }
    }).filter((g) => g.lane && g.nodes.length > 0)
  }, [layout.lanes, layout.nodes])

  const zoomPill = (
    <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-white/12 bg-[#12141c]/94 p-1 shadow-xl backdrop-blur-xl">
      <button
        type="button"
        onClick={zoomOut}
        aria-label="Zoom out canvas"
        className="flex size-7 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
      >
        <ZoomOut className="size-3.5" aria-hidden="true" />
      </button>
      <span
        className="min-w-[42px] text-center text-[10.5px] font-mono text-white/80 tabular-nums"
        aria-live="polite"
      >
        {Math.round(transform.scale * 100)}%
      </span>
      <button
        type="button"
        onClick={zoomIn}
        aria-label="Zoom in canvas"
        className="flex size-7 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
      >
        <ZoomIn className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => fitToViewport({ resetUserTransform: true })}
        aria-label="Fit canvas to screen"
        title="Fit All (Shift+1)"
        className="flex size-7 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer border-l border-white/10 ml-0.5"
      >
        <Maximize2 className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  )

  return (
    <div className="relative h-full w-full flex-1 overflow-hidden bg-[#0a0c11] @container/canvas">
      <style>{`
        @keyframes archFlow {
          from { stroke-dashoffset: 42; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>

      {/* Mobile View Switcher Banner */}
      <div className="flex md:hidden items-center justify-between border-b border-white/[0.08] bg-[#101218] px-3 py-2 shrink-0">
        <span className="text-[11px] font-mono text-white/55">
          {showMobileDiagram ? "Pinch/drag canvas" : "Layer cards"}
        </span>
        <button
          type="button"
          onClick={() => setShowMobileDiagram((prev) => !prev)}
          className="rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] font-mono text-white/85 cursor-pointer"
        >
          {showMobileDiagram ? "Stacked Cards" : "Full Diagram"}
        </button>
      </div>

      {/* Mobile Scrollable Layer Cards (default < 768px) */}
      {!showMobileDiagram && (
        <div className="flex h-[calc(100%-44px)] flex-col gap-4 overflow-y-auto p-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:hidden scrollbar-custom">
          {mobileLaneGroups.map(({ id, lane, nodes }) => {
            if (!lane) return null
            const accentVar = `var(${lane.accentToken})`
            return (
              <section
                key={id}
                aria-label={lane.label}
                className="rounded-2xl border border-white/10 bg-[#101218]/90 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <Frame className="size-3.5" style={{ color: accentVar }} aria-hidden="true" />
                    <h2 className="text-xs font-semibold text-white">{lane.label}</h2>
                  </div>
                  <span className="text-[10px] font-mono text-white/40">{nodes.length}</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {nodes.map((node) => (
                    <ArchitectureNodeCard
                      key={node.id}
                      node={node}
                      accentToken={lane.accentToken}
                      isDeep={isDeep}
                      visualState={visualStates.get(node.id) ?? "default"}
                      skillCount={node.skillIds.length}
                      onSelect={onSelectNode}
                      onHover={onHoverNode}
                      positioned={false}
                    />
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}

      {/* Full-Bleed Figma Infinite Dot-Grid Canvas */}
      <div
        ref={viewportRef}
        role="region"
        aria-label="Full-Screen Architecture Canvas"
        onClick={onClearSelection}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={cn(
          "relative w-full overflow-hidden select-none touch-none",
          showMobileDiagram ? "block h-[calc(100%-44px)]" : "hidden md:block h-full",
          isPanning ? "cursor-grabbing" : effectivePanMode ? "cursor-grab" : "cursor-default"
        )}
        style={{
          backgroundImage: isDeep
            ? "radial-gradient(circle at 1px 1px, rgba(106, 255, 255, 0.14) 1px, transparent 0)"
            : "radial-gradient(circle at 1px 1px, rgba(255, 255, 255, 0.11) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      >
        {/* Transformed Infinite Stage */}
        <div
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
            transformOrigin: "0 0",
            transition:
              isPanning || prefersReducedMotion
                ? "none"
                : "transform 160ms cubic-bezier(0.22,1,0.36,1)",
          }}
          className="relative"
        >
          {/* Floating Figma Artboard Frames */}
          {layout.lanes.map((lane) => {
            const accentVar = `var(${lane.accentToken})`
            const isLayerFocused = focusLayer === lane.id
            return (
              <div
                key={lane.id}
                data-arch-lane={lane.id}
                style={{
                  left: lane.x,
                  top: lane.y,
                  width: lane.width,
                  height: lane.height,
                  borderColor: isLayerFocused
                    ? `color-mix(in srgb, ${accentVar} 72%, transparent)`
                    : "rgba(255,255,255,0.09)",
                  backgroundColor: isDeep
                    ? "rgba(10, 14, 24, 0.56)"
                    : "rgba(18, 20, 27, 0.56)",
                }}
                className="pointer-events-none absolute rounded-2xl border transition-colors duration-200"
              >
                {/* Authentic Figma Artboard Label sitting cleanly ABOVE the frame */}
                <div className="absolute -top-6 left-1 flex items-center gap-2 whitespace-nowrap">
                  <Frame className="size-3" style={{ color: accentVar }} aria-hidden="true" />
                  <span
                    className="text-[11px] font-mono font-semibold tracking-wide"
                    style={{ color: isLayerFocused ? accentVar : "rgba(255,255,255,0.68)" }}
                  >
                    {lane.label}
                  </span>
                  <span className="text-[10px] font-mono text-white/35">
                    · {lane.nodeCount}
                  </span>
                </div>
              </div>
            )
          })}

          {/* Orthogonal Rounded SVG Edges */}
          <ArchitectureEdgeLayer
            width={layout.width}
            height={layout.height}
            edges={layout.edges}
            selectedEdgeId={selectedEdgeId}
            highlightedEdgeIds={highlightedEdgeIds}
            hasFocusContext={hasFocusContext}
            isDeep={isDeep}
            prefersReducedMotion={prefersReducedMotion}
            onSelectEdge={onSelectEdge}
          />

          {/* Interactive Semantic HTML Component Cards */}
          {layout.nodes.map((node) => {
            const lane = layout.lanes.find((l) => l.id === node.layer)
            return (
              <ArchitectureNodeCard
                key={node.id}
                node={node}
                accentToken={lane?.accentToken ?? "--lume-primary"}
                isDeep={isDeep}
                visualState={visualStates.get(node.id) ?? "default"}
                skillCount={node.skillIds.length}
                onSelect={(id) => {
                  if (!effectivePanMode) onSelectNode(id)
                }}
                onHover={onHoverNode}
                positioned={true}
              />
            )
          })}
        </div>
      </div>

      {/* Unified Non-Overlapping Bottom HUD (scoped to actual center canvas pane) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 p-2.5 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] @[640px]/canvas:flex-row @[640px]/canvas:items-end @[640px]/canvas:justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Stacked Zoom Pill for narrow canvas / mobile Full Diagram */}
        <div
          className={cn(
            "justify-end @[640px]/canvas:hidden",
            showMobileDiagram ? "flex" : "hidden md:flex"
          )}
        >
          {zoomPill}
        </div>

        {/* Left: Compact Legend (only shown when actual canvas pane >= 920px) */}
        <div className="hidden @[920px]/canvas:flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-white/10 bg-[#101218]/90 px-3 py-2 text-[9.5px] font-mono text-white/55 backdrop-blur-xl">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-lume-primary" /> data
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-lume-secondary" /> render
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-lume-tertiary" /> auth
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 border-t border-dashed border-amber-400" /> fallback
          </span>
        </div>

        {/* Center: Figma Tool Dock */}
        <div className="flex min-w-0 justify-center @[640px]/canvas:flex-1">
          {toolDockSlot}
        </div>

        {/* Right: Minimap (canvas >= 760px) + Zoom Pill (canvas >= 640px) */}
        <div className="hidden @[640px]/canvas:flex shrink-0 flex-col items-end gap-2">
          {showMinimap && (
            <FigmaMinimap
              layout={layout}
              viewportWidth={viewportSize.w}
              viewportHeight={viewportSize.h}
              transform={transform}
              selectedNodeId={selectedNodeId}
              onJumpToCanvasPoint={handleJumpFromMinimap}
            />
          )}
          {zoomPill}
        </div>
      </div>
    </div>
  )
}
