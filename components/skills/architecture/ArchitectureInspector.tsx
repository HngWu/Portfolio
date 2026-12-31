"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import type {
  ArchitectureEdge,
  ArchitectureNode,
  SkillsArchitectureDataset,
} from "@/types/skills-architecture"
import { getNodeNeighborhood } from "@/lib/skills/architecture-graph"
import { NodeKindIcon } from "./ArchitectureNodeCard"
import { usePageTransition } from "@/hooks/usePageTransition"
import {
  X,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  GitBranch,
  Scale,
  AlertTriangle,
  Compass,
  Ban,
} from "lucide-react"

interface ArchitectureInspectorProps {
  dataset: SkillsArchitectureDataset
  selectedNodeId: string | null
  selectedEdgeId: string | null
  traceMode: "neighbors" | "trace"
  isOpen: boolean
  isDeep: boolean
  onClose: () => void
  onSelectNode: (nodeId: string) => void
  onSelectSkill: (skillId: string) => void
  onSetTraceMode: (mode: "neighbors" | "trace") => void
}

export function ArchitectureInspector({
  dataset,
  selectedNodeId,
  selectedEdgeId,
  traceMode,
  isOpen,
  isDeep,
  onClose,
  onSelectNode,
  onSelectSkill,
  onSetTraceMode,
}: ArchitectureInspectorProps) {
  const { navigateWithTransition } = usePageTransition()
  const mobileDrawerRef = React.useRef<HTMLDivElement>(null)
  const previousFocusRef = React.useRef<HTMLElement | null>(null)

  const nodeMap = React.useMemo(
    () => new Map(dataset.nodes.map((n) => [n.id, n])),
    [dataset.nodes]
  )
  const skillMap = React.useMemo(
    () => new Map(dataset.skills.map((s) => [s.id, s])),
    [dataset.skills]
  )
  const layerMap = React.useMemo(
    () => new Map(dataset.layers.map((l) => [l.id, l])),
    [dataset.layers]
  )

  const selectedNode: ArchitectureNode | null = selectedNodeId
    ? nodeMap.get(selectedNodeId) ?? null
    : null
  const selectedEdge: ArchitectureEdge | null = selectedEdgeId
    ? dataset.edges.find((e) => e.id === selectedEdgeId) ?? null
    : null

  // Mobile bottom-sheet scroll lock & focus trap (only when an item is selected on narrow viewports)
  React.useEffect(() => {
    if (!isOpen || (!selectedNode && !selectedEdge)) return
    const isNarrow = typeof window !== "undefined" && window.innerWidth < 1024
    if (!isNarrow) return

    previousFocusRef.current = document.activeElement as HTMLElement | null
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const timer = setTimeout(() => {
      mobileDrawerRef.current?.focus()
    }, 30)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && mobileDrawerRef.current) {
        const focusable = mobileDrawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            document.activeElement === mobileDrawerRef.current
          ) {
            e.preventDefault()
            last.focus()
          }
        } else if (document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = originalOverflow
      previousFocusRef.current?.focus?.()
    }
  }, [isOpen, selectedNode, selectedEdge])

  const renderContent = () => {
    if (selectedEdge) {
      const fromNode = nodeMap.get(selectedEdge.from)
      const toNode = nodeMap.get(selectedEdge.to)
      return (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-white/55">
                <GitBranch className="size-3.5 text-lume-secondary" aria-hidden="true" />
                <span>Boundary {"//"} {selectedEdge.kind}</span>
              </div>
              <h2 className="text-lg font-semibold text-white">{selectedEdge.label}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className="flex size-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/60 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-md border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[11px] font-mono text-white/90">
              {selectedEdge.protocol}
            </span>
            <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-mono uppercase text-white/65">
              {selectedEdge.direction}
            </span>
            <span
              className={cn(
                "rounded-md border px-2 py-0.5 text-[11px] font-mono uppercase",
                selectedEdge.evidenceStatus === "verified"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              )}
            >
              {selectedEdge.evidenceStatus}
            </span>
          </div>

          {selectedEdge.judgment && (
            <div className="space-y-3 rounded-xl border border-lume-secondary/25 bg-lume-secondary/[0.06] p-3.5">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-lume-secondary">
                  <Scale className="size-3.5" aria-hidden="true" />
                  <span>Why This Boundary</span>
                </div>
                <p className="text-sm leading-relaxed text-white/85">
                  {selectedEdge.judgment.why}
                </p>
              </div>
              {selectedEdge.judgment.failureBehavior && (
                <div className="space-y-1 pt-2 border-t border-white/[0.08]">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-amber-300">
                    <AlertTriangle className="size-3.5" aria-hidden="true" />
                    <span>Failure Behavior</span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-white/80">
                    {selectedEdge.judgment.failureBehavior}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2 pt-3 border-t border-white/[0.08]">
            <div className="text-[11px] font-mono uppercase tracking-widest text-white/45">
              Endpoints
            </div>
            <div className="flex flex-col gap-1.5">
              {fromNode && (
                <button
                  type="button"
                  onClick={() => onSelectNode(fromNode.id)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-[13px] font-mono text-white/85 hover:border-white/25 hover:bg-white/[0.06] cursor-pointer"
                >
                  <span className="truncate">From: {fromNode.label}</span>
                  <ArrowRight className="size-3.5 text-white/45 shrink-0" aria-hidden="true" />
                </button>
              )}
              {toNode && (
                <button
                  type="button"
                  onClick={() => onSelectNode(toNode.id)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-[13px] font-mono text-white/85 hover:border-white/25 hover:bg-white/[0.06] cursor-pointer"
                >
                  <span className="truncate">To: {toNode.label}</span>
                  <ArrowRight className="size-3.5 text-white/45 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )
    }

    if (!selectedNode) {
      return (
        <div className="flex h-full flex-col justify-center gap-3 px-4 py-8 text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-white/40">
            <Scale className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-mono uppercase tracking-wider text-white/80">
              Architectural Judgments
            </p>
            <p className="text-[13px] leading-relaxed text-white/55">
              Select any component or connector on the canvas to read the decision, rationale,
              trade-offs accepted, rejected alternatives, and revisit trigger.
            </p>
          </div>
          <div className="mt-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-left text-xs font-mono text-white/55 space-y-1.5">
            <div><strong className="text-white/80">V / H</strong> — Select / Hand tool</div>
            <div><strong className="text-white/80">Space + Drag</strong> — Pan canvas</div>
            <div><strong className="text-white/80">Ctrl + Scroll</strong> — Zoom to cursor</div>
            <div><strong className="text-white/80">Shift + 1 / 2</strong> — Fit / Focus</div>
          </div>
        </div>
      )
    }

    const layer = layerMap.get(selectedNode.layer)
    const accentVar = `var(${layer?.accentToken ?? "--lume-primary"})`
    const { incomingEdges, outgoingEdges } = getNodeNeighborhood(dataset.edges, selectedNode.id)
    const { judgment } = selectedNode

    return (
      <div className="space-y-4 pb-2">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-white/55">
              <span
                className="flex size-5 shrink-0 items-center justify-center rounded border"
                style={{
                  borderColor: `color-mix(in srgb, ${accentVar} 45%, transparent)`,
                  backgroundColor: `color-mix(in srgb, ${accentVar} 12%, transparent)`,
                  color: accentVar,
                }}
              >
                <NodeKindIcon kind={selectedNode.kind} className="size-3" />
              </span>
              <span className="truncate">
                {layer?.shortLabel} {"//"} {selectedNode.kind}
              </span>
            </div>
            <h2 className="text-lg font-semibold text-white leading-snug">
              {selectedNode.label}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="flex size-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Status & Spec Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "rounded-md border px-2 py-0.5 text-[11px] font-mono uppercase",
              selectedNode.evidenceStatus === "verified"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-300"
            )}
          >
            {selectedNode.evidenceStatus}
          </span>
          {selectedNode.metricsNote && (
            <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-mono text-white/80">
              {selectedNode.metricsNote}
            </span>
          )}
        </div>

        {/* Summary */}
        <p className="text-sm leading-relaxed text-white/80">{selectedNode.summary}</p>

        {/* Primary Judgment Card: Decision & Rationale */}
        <div className="space-y-3 rounded-xl border border-lume-secondary/25 bg-lume-secondary/[0.06] p-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-lume-secondary">
              <Scale className="size-3.5" aria-hidden="true" />
              <span>Decision</span>
            </div>
            <p className="text-sm font-medium leading-relaxed text-white">
              {judgment.decision}
            </p>
          </div>

          <div className="space-y-1 pt-2 border-t border-white/[0.08]">
            <div className="text-[11px] font-mono uppercase tracking-widest text-white/50">
              Why This Choice
            </div>
            <p className="text-[13px] leading-relaxed text-white/80">
              {judgment.rationale}
            </p>
          </div>
        </div>

        {/* Trade-offs Accepted */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-white/50">
            <AlertTriangle className="size-3.5 text-amber-300" aria-hidden="true" />
            <span>Trade-offs Accepted</span>
          </div>
          <ul className="space-y-1.5">
            {judgment.tradeoffs.map((t, idx) => (
              <li
                key={idx}
                className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[13px] leading-snug text-white/80"
              >
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Alternatives Rejected */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-white/50">
            <Ban className="size-3.5 text-rose-300" aria-hidden="true" />
            <span>Alternatives Rejected</span>
          </div>
          <div className="space-y-1.5">
            {judgment.alternatives.map((alt) => (
              <div
                key={alt.option}
                className="rounded-lg border border-white/[0.07] bg-black/35 px-3 py-2 space-y-0.5"
              >
                <div className="text-[13px] font-semibold text-white/90">{alt.option}</div>
                <p className="text-xs leading-snug text-white/60">{alt.reason}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Revisit Trigger */}
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3.5 py-2.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-amber-300">
            <Compass className="size-3.5" aria-hidden="true" />
            <span>When to Revisit</span>
          </div>
          <p className="text-[13px] leading-snug text-amber-100/85">
            {judgment.revisitWhen}
          </p>
        </div>

        {/* Highlight Mode Toggle */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-white/50 pl-1">
            Trace
          </span>
          <div className="flex rounded-lg bg-black/50 p-0.5 border border-white/10">
            <button
              type="button"
              onClick={() => onSetTraceMode("neighbors")}
              aria-pressed={traceMode === "neighbors"}
              className={cn(
                "px-2.5 py-1 text-[11px] font-mono rounded-md transition-colors cursor-pointer",
                traceMode === "neighbors" ? "bg-white/15 text-white" : "text-white/50 hover:text-white"
              )}
            >
              Neighbors
            </button>
            <button
              type="button"
              onClick={() => onSetTraceMode("trace")}
              aria-pressed={traceMode === "trace"}
              className={cn(
                "px-2.5 py-1 text-[11px] font-mono rounded-md transition-colors cursor-pointer",
                traceMode === "trace"
                  ? "bg-lume-secondary/25 text-white"
                  : "text-white/50 hover:text-white"
              )}
            >
              Full Trace
            </button>
          </div>
        </div>

        {/* Skills Applied */}
        {selectedNode.skillIds.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-widest text-white/45">
              Skills Applied
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedNode.skillIds.map((sId) => {
                const skill = skillMap.get(sId)
                if (!skill) return null
                return (
                  <button
                    key={sId}
                    type="button"
                    onClick={() => onSelectSkill(sId)}
                    className="rounded-md border border-white/12 bg-white/[0.04] px-2.5 py-1 text-xs font-mono text-white/85 hover:border-lume-secondary/50 hover:text-white transition-colors cursor-pointer"
                  >
                    {skill.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Live Route Jump */}
        {selectedNode.relatedRoute && (
          <button
            type="button"
            onClick={() => navigateWithTransition(selectedNode.relatedRoute!)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-mode-accent/35 bg-mode-accent/15 px-3 py-2.5 text-[13px] font-mono text-mode-accent-bright hover:bg-mode-accent/25 transition-colors cursor-pointer"
          >
            <span>Open {selectedNode.relatedRoute}</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </button>
        )}

        {/* Connections */}
        {(incomingEdges.length > 0 || outgoingEdges.length > 0) && (
          <div className="space-y-2.5 pt-3 border-t border-white/[0.08]">
            {incomingEdges.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-widest text-white/45">
                  Upstream ({incomingEdges.length})
                </div>
                {incomingEdges.map((edge) => {
                  const fromNode = nodeMap.get(edge.from)
                  if (!fromNode) return null
                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => onSelectNode(fromNode.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-2 text-left text-[13px] font-mono text-white/80 hover:border-lume-primary/40 hover:text-white cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <ArrowLeft className="size-3.5 text-lume-primary shrink-0" aria-hidden="true" />
                        <span className="truncate">{fromNode.shortLabel}</span>
                      </span>
                      <span className={cn("text-[11px] text-white/45 shrink-0", isDeep && "text-white/65")}>
                        {edge.protocol}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {outgoingEdges.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-widest text-white/45">
                  Downstream ({outgoingEdges.length})
                </div>
                {outgoingEdges.map((edge) => {
                  const toNode = nodeMap.get(edge.to)
                  if (!toNode) return null
                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => onSelectNode(toNode.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-2 text-left text-[13px] font-mono text-white/80 hover:border-mode-accent-bright/40 hover:text-white cursor-pointer"
                    >
                      <span className="truncate">{toNode.shortLabel}</span>
                      <span className={cn("inline-flex items-center gap-1 text-[11px] text-white/45 shrink-0", isDeep && "text-white/65")}>
                        {edge.protocol}
                        <ArrowRight className="size-3.5 text-mode-accent-bright shrink-0" aria-hidden="true" />
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      {/* Desktop Docked Figma Right Properties Panel */}
      {isOpen && (
        <aside
          aria-label="Architectural Judgments Inspector"
          className="hidden lg:block h-full w-[300px] xl:w-[344px] 2xl:w-[392px] min-[2200px]:w-[428px] shrink-0 overflow-y-auto border-l border-white/[0.08] bg-[#101218]/96 p-4 scrollbar-custom"
        >
          {renderContent()}
        </aside>
      )}

      {/* Mobile / Tablet Focus-Trapped Bottom Sheet */}
      {isOpen && (selectedNode || selectedEdge) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Architectural Judgment Inspector"
          className="fixed inset-0 z-50 flex items-end lg:hidden"
        >
          <div
            aria-hidden="true"
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
          />
          <div
            ref={mobileDrawerRef}
            tabIndex={-1}
            className="relative z-10 w-full max-h-[84dvh] overflow-y-auto rounded-t-3xl border-t border-white/15 bg-[#101218] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl outline-none scrollbar-custom"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" aria-hidden="true" />
            {renderContent()}
          </div>
        </div>
      )}
    </>
  )
}
