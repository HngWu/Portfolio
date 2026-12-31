import { create } from "zustand"
import type {
  ArchitectureLayerId,
  CrossCuttingTag,
} from "@/types/skills-architecture"

export type SkillsMapViewMode = "map" | "text"
export type SkillsTraceMode = "neighbors" | "trace"
export type FigmaToolMode = "select" | "hand"
export type LeftRailTab = "layers" | "skills"

interface SkillsMapState {
  selectedNodeId: string | null
  selectedEdgeId: string | null
  hoveredNodeId: string | null
  activeLayer: ArchitectureLayerId | "all"
  activeSkillId: string | null
  activePresetId: string
  activeTag: CrossCuttingTag | null
  searchQuery: string
  viewMode: SkillsMapViewMode
  traceMode: SkillsTraceMode
  toolMode: FigmaToolMode
  leftTab: LeftRailTab
  showMinimap: boolean
  isStackOpen: boolean
  isRailOpen: boolean
  isInspectorOpen: boolean
  focusRequest: { nodeId: string; nonce: number } | null

  selectNode: (nodeId: string | null, opts?: { focus?: boolean }) => void
  selectEdge: (edgeId: string | null) => void
  setHoveredNode: (nodeId: string | null) => void
  setActiveLayer: (layer: ArchitectureLayerId | "all") => void
  setActiveSkill: (skillId: string | null) => void
  setActivePreset: (presetId: string) => void
  setActiveTag: (tag: CrossCuttingTag | null) => void
  setSearchQuery: (query: string) => void
  setViewMode: (mode: SkillsMapViewMode) => void
  setTraceMode: (mode: SkillsTraceMode) => void
  setToolMode: (mode: FigmaToolMode) => void
  setLeftTab: (tab: LeftRailTab) => void
  setShowMinimap: (show: boolean) => void
  setStackOpen: (open: boolean) => void
  setRailOpen: (open: boolean) => void
  setInspectorOpen: (open: boolean) => void
  requestFocusNode: (nodeId: string) => void
  resetFilters: () => void
  hydrateFromParams: (params: {
    layer?: string | null
    node?: string | null
    edge?: string | null
    skill?: string | null
    preset?: string | null
    tag?: string | null
    q?: string | null
    view?: string | null
    stack?: string | null
    trace?: string | null
  }) => void
}

const VALID_LAYERS = new Set<string>(["all", "client", "app", "data"])
const VALID_TAGS = new Set<string>(["security", "performance", "a11y", "fallback", "motion"])

export const useSkillsMapStore = create<SkillsMapState>((set) => ({
  selectedNodeId: null,
  selectedEdgeId: null,
  hoveredNodeId: null,
  activeLayer: "all",
  activeSkillId: null,
  activePresetId: "full-system",
  activeTag: null,
  searchQuery: "",
  viewMode: "map",
  traceMode: "neighbors",
  toolMode: "select",
  leftTab: "layers",
  showMinimap: true,
  isStackOpen: false,
  isRailOpen: true,
  isInspectorOpen: true,
  focusRequest: null,

  selectNode: (nodeId, opts) =>
    set((state) => ({
      selectedNodeId: nodeId,
      selectedEdgeId: null,
      isInspectorOpen: nodeId ? true : state.isInspectorOpen,
      focusRequest:
        nodeId && opts?.focus
          ? { nodeId, nonce: (state.focusRequest?.nonce ?? 0) + 1 }
          : state.focusRequest,
    })),

  selectEdge: (edgeId) =>
    set((state) => ({
      selectedEdgeId: edgeId,
      selectedNodeId: null,
      isInspectorOpen: edgeId ? true : state.isInspectorOpen,
    })),

  setHoveredNode: (hoveredNodeId) => set({ hoveredNodeId }),
  setActiveLayer: (activeLayer) => set({ activeLayer }),
  setActiveSkill: (activeSkillId) => set({ activeSkillId }),
  setActivePreset: (activePresetId) =>
    set({
      activePresetId,
      activeLayer: "all",
      activeSkillId: null,
      activeTag: null,
    }),
  setActiveTag: (activeTag) => set({ activeTag }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setViewMode: (viewMode) => set({ viewMode }),
  setTraceMode: (traceMode) => set({ traceMode }),
  setToolMode: (toolMode) => set({ toolMode }),
  setLeftTab: (leftTab) => set({ leftTab }),
  setShowMinimap: (showMinimap) => set({ showMinimap }),
  setStackOpen: (isStackOpen) => set({ isStackOpen }),
  setRailOpen: (isRailOpen) => set({ isRailOpen }),
  setInspectorOpen: (isInspectorOpen) => set({ isInspectorOpen }),
  requestFocusNode: (nodeId) =>
    set((state) => ({
      focusRequest: { nodeId, nonce: (state.focusRequest?.nonce ?? 0) + 1 },
    })),

  resetFilters: () =>
    set({
      activeLayer: "all",
      activeSkillId: null,
      activePresetId: "full-system",
      activeTag: null,
      searchQuery: "",
      selectedNodeId: null,
      selectedEdgeId: null,
    }),

  hydrateFromParams: (params) => {
    const layer =
      params.layer && VALID_LAYERS.has(params.layer)
        ? (params.layer as ArchitectureLayerId | "all")
        : "all"
    const tag =
      params.tag && VALID_TAGS.has(params.tag)
        ? (params.tag as CrossCuttingTag)
        : null
    const viewMode: SkillsMapViewMode = params.view === "text" ? "text" : "map"
    const traceMode: SkillsTraceMode = params.trace === "trace" ? "trace" : "neighbors"
    const selectedNodeId = params.node || null
    const selectedEdgeId = !selectedNodeId && params.edge ? params.edge : null

    set({
      activeLayer: layer,
      selectedNodeId,
      selectedEdgeId,
      activeSkillId: params.skill || null,
      activePresetId: params.preset || "full-system",
      activeTag: tag,
      searchQuery: params.q || "",
      viewMode,
      traceMode,
      isStackOpen: params.stack === "open",
      isInspectorOpen: Boolean(selectedNodeId || selectedEdgeId) || true,
    })
  },
}))
