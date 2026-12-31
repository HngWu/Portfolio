"use client"

import * as React from "react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import type { SkillsArchitectureDataset } from "@/types/skills-architecture"
import {
  buildTextOutline,
  computeArchitectureLayout,
  getFilteredGraph,
} from "@/lib/skills/architecture-graph"
import { useSkillsMapStore } from "@/store/useSkillsMapStore"
import { useViewModeStore } from "@/store/useViewModeStore"
import { useNavigationStore } from "@/store/useNavigationStore"
import { FigmaTopBar } from "./FigmaTopBar"
import { FigmaToolDock } from "./FigmaToolDock"
import { SkillFacetRail } from "./SkillFacetRail"
import { ArchitectureCanvas } from "./ArchitectureCanvas"
import { ArchitectureInspector } from "./ArchitectureInspector"
import { ArchitectureTextView } from "./ArchitectureTextView"
import { ExperienceStackDrawer } from "./ExperienceStackDrawer"

interface ArchitectureExplorerProps {
  dataset: SkillsArchitectureDataset
}

export function ArchitectureExplorer({ dataset }: ArchitectureExplorerProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const viewModeSite = useViewModeStore((s) => s.mode)
  const isDeep = viewModeSite === "deep"

  const selectedNodeId = useSkillsMapStore((s) => s.selectedNodeId)
  const selectedEdgeId = useSkillsMapStore((s) => s.selectedEdgeId)
  const hoveredNodeId = useSkillsMapStore((s) => s.hoveredNodeId)
  const activeLayer = useSkillsMapStore((s) => s.activeLayer)
  const activeSkillId = useSkillsMapStore((s) => s.activeSkillId)
  const activePresetId = useSkillsMapStore((s) => s.activePresetId)
  const activeTag = useSkillsMapStore((s) => s.activeTag)
  const searchQuery = useSkillsMapStore((s) => s.searchQuery)
  const viewMode = useSkillsMapStore((s) => s.viewMode)
  const traceMode = useSkillsMapStore((s) => s.traceMode)
  const toolMode = useSkillsMapStore((s) => s.toolMode)
  const leftTab = useSkillsMapStore((s) => s.leftTab)
  const showMinimap = useSkillsMapStore((s) => s.showMinimap)
  const isStackOpen = useSkillsMapStore((s) => s.isStackOpen)
  const isRailOpen = useSkillsMapStore((s) => s.isRailOpen)
  const isInspectorOpen = useSkillsMapStore((s) => s.isInspectorOpen)
  const focusRequest = useSkillsMapStore((s) => s.focusRequest)

  const selectNode = useSkillsMapStore((s) => s.selectNode)
  const selectEdge = useSkillsMapStore((s) => s.selectEdge)
  const setHoveredNode = useSkillsMapStore((s) => s.setHoveredNode)
  const setActiveLayer = useSkillsMapStore((s) => s.setActiveLayer)
  const setActiveSkill = useSkillsMapStore((s) => s.setActiveSkill)
  const setActivePreset = useSkillsMapStore((s) => s.setActivePreset)
  const setActiveTag = useSkillsMapStore((s) => s.setActiveTag)
  const setSearchQuery = useSkillsMapStore((s) => s.setSearchQuery)
  const setViewMode = useSkillsMapStore((s) => s.setViewMode)
  const setTraceMode = useSkillsMapStore((s) => s.setTraceMode)
  const setToolMode = useSkillsMapStore((s) => s.setToolMode)
  const setLeftTab = useSkillsMapStore((s) => s.setLeftTab)
  const setShowMinimap = useSkillsMapStore((s) => s.setShowMinimap)
  const setStackOpen = useSkillsMapStore((s) => s.setStackOpen)
  const setRailOpen = useSkillsMapStore((s) => s.setRailOpen)
  const setInspectorOpen = useSkillsMapStore((s) => s.setInspectorOpen)
  const resetFilters = useSkillsMapStore((s) => s.resetFilters)
  const hydrateFromParams = useSkillsMapStore((s) => s.hydrateFromParams)

  const searchInputRef = React.useRef<HTMLInputElement | null>(null)
  const canvasActionsRef = React.useRef<{
    zoomIn: () => void
    zoomOut: () => void
    fit: () => void
    zoomToSelection: () => void
  } | null>(null)
  const didHydrateRef = React.useRef(false)
  const [mobileRailOpen, setMobileRailOpen] = React.useState(false)

  // Signal full-screen route ready so transition curtain lifts immediately (matches /education)
  React.useEffect(() => {
    useNavigationStore.getState().reportPageLoaded("/skills")
  }, [])

  // Collapse right inspector on initial small-laptop mount (< 1280px) unless URL selected an item
  React.useEffect(() => {
    if (typeof window === "undefined") return
    const hasSelected = Boolean(searchParams.get("node") || searchParams.get("edge"))
    if (window.innerWidth < 1280 && !hasSelected) {
      setInspectorOpen(false)
    }
    // Run only once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Hydrate state from URL query params on mount
  React.useEffect(() => {
    if (didHydrateRef.current) return
    didHydrateRef.current = true
    hydrateFromParams({
      layer: searchParams.get("layer"),
      node: searchParams.get("node"),
      edge: searchParams.get("edge"),
      skill: searchParams.get("skill"),
      preset: searchParams.get("preset"),
      tag: searchParams.get("tag"),
      q: searchParams.get("q"),
      view: searchParams.get("view"),
      stack: searchParams.get("stack"),
      trace: searchParams.get("trace"),
    })
  }, [searchParams, hydrateFromParams])

  // Sync state changes back to URL search params (preserving ?mode=deep etc.)
  React.useEffect(() => {
    if (!didHydrateRef.current) return
    const params = new URLSearchParams(searchParams.toString())

    const syncParam = (key: string, val: string | null, defaultVal?: string) => {
      if (!val || val === defaultVal) params.delete(key)
      else params.set(key, val)
    }

    syncParam("layer", activeLayer, "all")
    syncParam("node", selectedNodeId)
    syncParam("edge", selectedEdgeId)
    syncParam("skill", activeSkillId)
    syncParam("preset", activePresetId, "full-system")
    syncParam("tag", activeTag)
    syncParam("q", searchQuery.trim() || null)
    syncParam("view", viewMode, "map")
    syncParam("trace", traceMode, "neighbors")
    syncParam("stack", isStackOpen ? "open" : null)

    const nextQs = params.toString()
    const currentQs = searchParams.toString()
    if (nextQs !== currentQs) {
      router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, { scroll: false })
    }
  }, [
    activeLayer,
    selectedNodeId,
    selectedEdgeId,
    activeSkillId,
    activePresetId,
    activeTag,
    searchQuery,
    viewMode,
    traceMode,
    isStackOpen,
    pathname,
    router,
    searchParams,
  ])

  // Authentic Figma keyboard shortcuts
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditable =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)

      if (e.key === "Escape") {
        if (isStackOpen) {
          e.preventDefault()
          setStackOpen(false)
        } else if (mobileRailOpen) {
          e.preventDefault()
          setMobileRailOpen(false)
        } else if (selectedNodeId || selectedEdgeId) {
          e.preventDefault()
          selectNode(null)
          selectEdge(null)
        }
        return
      }

      if (isEditable) return

      if (e.key === "/") {
        e.preventDefault()
        if (window.innerWidth < 1024) {
          setMobileRailOpen(true)
        } else {
          setRailOpen(true)
        }
        setTimeout(() => searchInputRef.current?.focus(), 40)
      } else if (e.key === "v" || e.key === "V") {
        setToolMode("select")
      } else if (e.key === "h" || e.key === "H") {
        setToolMode("hand")
      } else if (e.shiftKey && (e.key === "!" || e.code === "Digit1")) {
        e.preventDefault()
        canvasActionsRef.current?.fit()
      } else if (e.shiftKey && (e.key === "@" || e.code === "Digit2")) {
        e.preventDefault()
        canvasActionsRef.current?.zoomToSelection()
      } else if (viewMode === "map" && (e.key === "+" || e.key === "=")) {
        e.preventDefault()
        canvasActionsRef.current?.zoomIn()
      } else if (viewMode === "map" && e.key === "-") {
        e.preventDefault()
        canvasActionsRef.current?.zoomOut()
      } else if (viewMode === "map" && e.key === "0") {
        e.preventDefault()
        canvasActionsRef.current?.fit()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [
    isStackOpen,
    mobileRailOpen,
    selectedNodeId,
    selectedEdgeId,
    setStackOpen,
    selectNode,
    selectEdge,
    setRailOpen,
    setToolMode,
    viewMode,
  ])

  const filtered = React.useMemo(
    () =>
      getFilteredGraph(dataset, {
        layer: activeLayer,
        skillId: activeSkillId,
        presetId: activePresetId,
        tag: activeTag,
        query: searchQuery,
      }),
    [dataset, activeLayer, activeSkillId, activePresetId, activeTag, searchQuery]
  )

  const layout = React.useMemo(
    () => computeArchitectureLayout(dataset, filtered.nodes, filtered.edges),
    [dataset, filtered.nodes, filtered.edges]
  )

  const textOutlineRows = React.useMemo(
    () => buildTextOutline(dataset, filtered.nodes, filtered.edges),
    [dataset, filtered.nodes, filtered.edges]
  )

  const hasActiveFilters =
    activeLayer !== "all" ||
    Boolean(activeSkillId) ||
    activePresetId !== "full-system" ||
    Boolean(activeTag) ||
    Boolean(searchQuery.trim())

  const toolDockNode = (
    <FigmaToolDock
      toolMode={toolMode}
      viewMode={viewMode}
      showMinimap={showMinimap}
      hasSelectedNode={Boolean(selectedNodeId)}
      experienceCount={dataset.additionalExperienceStack.length}
      onSetToolMode={setToolMode}
      onSetViewMode={setViewMode}
      onFitView={() => canvasActionsRef.current?.fit()}
      onZoomToSelection={() => canvasActionsRef.current?.zoomToSelection()}
      onToggleMinimap={() => setShowMinimap(!showMinimap)}
      onOpenExperienceStack={() => {
        setMobileRailOpen(false)
        setStackOpen(true)
      }}
    />
  )

  const handleToggleRail = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileRailOpen((prev) => !prev)
    } else {
      setRailOpen(!isRailOpen)
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#0a0c11]">
      {/* Slim Figma Top Bar */}
      <FigmaTopBar
        presets={dataset.viewPresets}
        activePresetId={activePresetId}
        isRailOpen={isRailOpen || mobileRailOpen}
        isInspectorOpen={isInspectorOpen}
        onSelectPreset={setActivePreset}
        onToggleRail={handleToggleRail}
        onToggleInspector={() => setInspectorOpen(!isInspectorOpen)}
      />

      {/* Mobile Viewpoint Strip (< md so phone users can switch viewpoints cleanly) */}
      <nav
        aria-label="Mobile Architecture Viewpoints"
        className="flex md:hidden h-10 shrink-0 items-center gap-1 overflow-x-auto border-b border-white/[0.08] bg-[#0e1016] px-2.5 scrollbar-none"
      >
        {dataset.viewPresets.map((preset) => {
          const isActive = activePresetId === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setActivePreset(preset.id)}
              aria-pressed={isActive}
              className={
                isActive
                  ? "shrink-0 rounded-lg bg-white/14 px-2.5 py-1 text-[11px] font-mono font-medium text-white whitespace-nowrap cursor-pointer"
                  : "shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-mono text-white/55 hover:text-white whitespace-nowrap cursor-pointer"
              }
            >
              {preset.label}
            </button>
          )
        })}
      </nav>

      {/* Full-Height 3-Pane Figma Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Collapsible Left Layers / Skills Rail (Desktop >= lg) */}
        {isRailOpen && (
          <div className="hidden lg:block h-full shrink-0">
            <SkillFacetRail
              dataset={dataset}
              leftTab={leftTab}
              activeLayer={activeLayer}
              activeSkillId={activeSkillId}
              activeTag={activeTag}
              selectedNodeId={selectedNodeId}
              searchQuery={searchQuery}
              hasActiveFilters={hasActiveFilters}
              searchInputRef={searchInputRef}
              onSetLeftTab={setLeftTab}
              onSelectLayer={setActiveLayer}
              onSelectSkill={setActiveSkill}
              onSelectTag={setActiveTag}
              onSelectNode={(id) => selectNode(id, { focus: true })}
              onSearchChange={setSearchQuery}
              onResetFilters={resetFilters}
              onOpenExperienceStack={() => setStackOpen(true)}
            />
          </div>
        )}

        {/* Mobile / Tablet Slide-Over Left Layers & Filters Drawer (< lg) */}
        {mobileRailOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Layers and Filters Drawer"
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div
              aria-hidden="true"
              onClick={() => setMobileRailOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm cursor-pointer"
            />
            <div className="relative z-10 h-full w-[min(86vw,304px)] shadow-2xl">
              <SkillFacetRail
                dataset={dataset}
                leftTab={leftTab}
                activeLayer={activeLayer}
                activeSkillId={activeSkillId}
                activeTag={activeTag}
                selectedNodeId={selectedNodeId}
                searchQuery={searchQuery}
                hasActiveFilters={hasActiveFilters}
                showMobileControls={true}
                searchInputRef={searchInputRef}
                onSetLeftTab={setLeftTab}
                onSelectLayer={setActiveLayer}
                onSelectSkill={setActiveSkill}
                onSelectTag={setActiveTag}
                onSelectNode={(id) => {
                  setMobileRailOpen(false)
                  selectNode(id, { focus: true })
                }}
                onSearchChange={setSearchQuery}
                onResetFilters={resetFilters}
                onOpenExperienceStack={() => {
                  setMobileRailOpen(false)
                  setStackOpen(true)
                }}
                onClose={() => setMobileRailOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Center Full-Bleed Canvas OR Scrollable Outline */}
        <div className="relative min-w-0 flex-1 overflow-hidden">
          {viewMode === "map" ? (
            filtered.nodes.length > 0 ? (
              <ArchitectureCanvas
                layout={layout}
                visibleNodes={filtered.nodes}
                visibleEdges={filtered.edges}
                selectedNodeId={selectedNodeId}
                selectedEdgeId={selectedEdgeId}
                hoveredNodeId={hoveredNodeId}
                traceMode={traceMode}
                toolMode={toolMode}
                showMinimap={showMinimap}
                isDeep={isDeep}
                focusLayer={activeLayer}
                focusRequest={focusRequest}
                toolDockSlot={toolDockNode}
                onSelectNode={(id) => selectNode(id)}
                onSelectEdge={selectEdge}
                onHoverNode={setHoveredNode}
                onClearSelection={() => {
                  selectNode(null)
                  selectEdge(null)
                }}
                canvasActionsRef={canvasActionsRef}
              />
            ) : (
              <div className="relative flex h-full flex-col items-center justify-center gap-3 p-8 pb-24 text-center">
                <p className="text-sm font-mono text-white/70">
                  No components match your current filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl border border-lume-secondary/40 bg-lume-secondary/15 px-4 py-2 text-xs font-mono text-white hover:bg-lume-secondary/25 transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center p-2.5 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  {toolDockNode}
                </div>
              </div>
            )
          ) : (
            <div className="relative h-full w-full">
              <ArchitectureTextView
                rows={textOutlineRows}
                selectedNodeId={selectedNodeId}
                onSelectNode={(id) => selectNode(id)}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center p-2.5 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                {toolDockNode}
              </div>
            </div>
          )}
        </div>

        {/* Right Figma Properties Inspector (Architectural Judgments) */}
        <ArchitectureInspector
          dataset={dataset}
          selectedNodeId={selectedNodeId}
          selectedEdgeId={selectedEdgeId}
          traceMode={traceMode}
          isOpen={isInspectorOpen}
          isDeep={isDeep}
          onClose={() => {
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              selectNode(null)
              selectEdge(null)
            } else {
              setInspectorOpen(false)
            }
          }}
          onSelectNode={(id) => selectNode(id, { focus: true })}
          onSelectSkill={(skillId) => {
            setLeftTab("skills")
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              setMobileRailOpen(true)
            } else {
              setRailOpen(true)
            }
            setActiveSkill(activeSkillId === skillId ? null : skillId)
          }}
          onSetTraceMode={setTraceMode}
        />
      </div>

      {/* Slide-Over Additional Experience Stack Drawer */}
      <ExperienceStackDrawer
        items={dataset.additionalExperienceStack}
        isOpen={isStackOpen}
        onClose={() => setStackOpen(false)}
      />
    </div>
  )
}
