export type ArchitectureLayerId = "client" | "app" | "data"

export type EvidenceStatus = "verified" | "inferred"

export type EdgePort = "top" | "bottom" | "left" | "right"

export type NodeKind =
  | "shell"
  | "route"
  | "component"
  | "engine"
  | "store"
  | "action"
  | "guard"
  | "service"
  | "database"
  | "asset"

export type EdgeKind = "render" | "data-flow" | "control" | "auth" | "fallback" | "event"

export type CrossCuttingTag = "security" | "performance" | "a11y" | "fallback" | "motion"

export type SkillCategory =
  | "Languages"
  | "Frameworks"
  | "Graphics & Motion"
  | "Data & Infra"
  | "Security & Auth"
  | "Tooling & Testing"

export interface ArchitectureLayerDef {
  id: ArchitectureLayerId
  order: 0 | 1 | 2 // 0 = Client (top), 1 = App (middle), 2 = Data (bottom)
  label: string
  shortLabel: string
  tagline: string
  accentToken: string
  tileBridgeLabel?: string
}

export interface ArchitectureGroupDef {
  id: string
  layer: ArchitectureLayerId
  label: string
  description: string
}

export interface ArchitectureSkill {
  id: string
  name: string
  category: SkillCategory
  shortSummary: string
}

export interface ExperienceStackEvidenceLink {
  label: string
  href: string
  sourceType: "experience" | "project"
  confirmed: boolean
}

export interface ExperienceStackItem {
  id: string
  name: string
  category: string
  summary: string
  evidenceLinks: ExperienceStackEvidenceLink[]
}

export interface ArchitecturalAlternative {
  option: string
  reason: string
}

export interface ArchitecturalJudgment {
  decision: string
  rationale: string
  tradeoffs: string[]
  alternatives: ArchitecturalAlternative[]
  revisitWhen: string
}

export interface ArchitectureNode {
  id: string
  label: string
  shortLabel: string
  layer: ArchitectureLayerId
  groupId: string
  kind: NodeKind
  summary: string
  judgment: ArchitecturalJudgment
  skillIds: string[]
  crossCuttingTags: CrossCuttingTag[]
  evidenceStatus: EvidenceStatus
  metricsNote?: string
  relatedRoute?: string
  grid: {
    col: number
    row: number
  }
}

export interface EdgeJudgment {
  why: string
  failureBehavior?: string
}

export interface ArchitectureEdge {
  id: string
  from: string
  to: string
  label: string
  protocol: string
  kind: EdgeKind
  direction: "unidirectional" | "bidirectional"
  evidenceStatus: EvidenceStatus
  description?: string
  judgment?: EdgeJudgment
  fromPort?: EdgePort
  toPort?: EdgePort
  channelOffset?: number
}

export interface ArchitectureViewPreset {
  id: string
  label: string
  description: string
  includedNodeIds?: string[]
  includedEdgeKinds?: EdgeKind[]
  focusLayer?: ArchitectureLayerId | "all"
  highlightTag?: CrossCuttingTag
}

export interface SkillsArchitectureDataset {
  version: string
  layers: ArchitectureLayerDef[]
  groups: ArchitectureGroupDef[]
  skills: ArchitectureSkill[]
  additionalExperienceStack: ExperienceStackItem[]
  nodes: ArchitectureNode[]
  edges: ArchitectureEdge[]
  viewPresets: ArchitectureViewPreset[]
}

export interface ArchitectureFilterState {
  layer: ArchitectureLayerId | "all"
  skillId: string | null
  presetId: string
  tag: CrossCuttingTag | null
  query: string
}

export interface PositionedArchitectureNode extends ArchitectureNode {
  x: number
  y: number
  width: number
  height: number
}

export interface ArchitectureLaneBounds {
  id: ArchitectureLayerId
  label: string
  shortLabel: string
  tagline: string
  accentToken: string
  bridgeLabel?: string
  x: number
  y: number
  width: number
  height: number
  nodeCount: number
}

export interface PositionedArchitectureEdge extends ArchitectureEdge {
  path: string
  startX: number
  startY: number
  endX: number
  endY: number
  labelX: number
  labelY: number
  fromNode: PositionedArchitectureNode
  toNode: PositionedArchitectureNode
}

export interface ComputedArchitectureLayout {
  width: number
  height: number
  lanes: ArchitectureLaneBounds[]
  nodes: PositionedArchitectureNode[]
  edges: PositionedArchitectureEdge[]
  nodeMap: Map<string, PositionedArchitectureNode>
  edgeMap: Map<string, PositionedArchitectureEdge>
}

export interface ArchitectureTextOutlineRow {
  layerId: ArchitectureLayerId
  layerLabel: string
  layerTagline: string
  accentToken: string
  nodes: Array<{
    node: ArchitectureNode
    skills: ArchitectureSkill[]
    upstream: Array<{ edge: ArchitectureEdge; node: ArchitectureNode }>
    downstream: Array<{ edge: ArchitectureEdge; node: ArchitectureNode }>
  }>
}

export interface TerminalSkillGroup {
  category: string
  items: string[]
}
