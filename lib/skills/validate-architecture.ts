import type {
  ArchitecturalAlternative,
  ArchitecturalJudgment,
  ArchitectureEdge,
  ArchitectureGroupDef,
  ArchitectureLayerDef,
  ArchitectureLayerId,
  ArchitectureNode,
  ArchitectureSkill,
  ArchitectureViewPreset,
  CrossCuttingTag,
  EdgeJudgment,
  EdgeKind,
  EdgePort,
  EvidenceStatus,
  ExperienceStackItem,
  NodeKind,
  SkillCategory,
  SkillsArchitectureDataset,
} from "@/types/skills-architecture"
import { sanitizeHref } from "@/lib/utils/safe-url"

export type ArchitectureParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string }

const LAYER_IDS = new Set<ArchitectureLayerId>(["client", "app", "data"])
const EVIDENCE_STATUSES = new Set<EvidenceStatus>(["verified", "inferred"])
const EDGE_PORTS = new Set<EdgePort>(["top", "bottom", "left", "right"])
const NODE_KINDS = new Set<NodeKind>([
  "shell",
  "route",
  "component",
  "engine",
  "store",
  "action",
  "guard",
  "service",
  "database",
  "asset",
])
const EDGE_KINDS = new Set<EdgeKind>([
  "render",
  "data-flow",
  "control",
  "auth",
  "fallback",
  "event",
])
const CROSS_CUTTING_TAGS = new Set<CrossCuttingTag>([
  "security",
  "performance",
  "a11y",
  "fallback",
  "motion",
])
const SKILL_CATEGORIES = new Set<SkillCategory>([
  "Languages",
  "Frameworks",
  "Graphics & Motion",
  "Data & Infra",
  "Security & Auth",
  "Tooling & Testing",
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
}

function isFiniteInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && Number.isFinite(value)
}

function ok<T>(data: T): ArchitectureParseResult<T> {
  return { ok: true, data }
}

function err(error: string): ArchitectureParseResult<never> {
  return { ok: false, error }
}

function parseJudgment(
  raw: unknown,
  nodeId: string
): ArchitectureParseResult<ArchitecturalJudgment> {
  if (!isRecord(raw)) {
    return err(`node "${nodeId}" requires a judgment object`)
  }
  if (!isNonEmptyString(raw.decision) || !isNonEmptyString(raw.rationale)) {
    return err(`node "${nodeId}".judgment requires decision and rationale`)
  }
  if (!isStringArray(raw.tradeoffs) || raw.tradeoffs.length === 0) {
    return err(`node "${nodeId}".judgment.tradeoffs must be a non-empty string[]`)
  }
  if (!Array.isArray(raw.alternatives) || raw.alternatives.length === 0) {
    return err(`node "${nodeId}".judgment.alternatives must be a non-empty array`)
  }
  const alternatives: ArchitecturalAlternative[] = []
  for (let i = 0; i < raw.alternatives.length; i++) {
    const alt = raw.alternatives[i]
    if (!isRecord(alt) || !isNonEmptyString(alt.option) || !isNonEmptyString(alt.reason)) {
      return err(`node "${nodeId}".judgment.alternatives[${i}] requires option and reason`)
    }
    alternatives.push({ option: alt.option, reason: alt.reason })
  }
  if (!isNonEmptyString(raw.revisitWhen)) {
    return err(`node "${nodeId}".judgment.revisitWhen is required`)
  }
  return ok({
    decision: raw.decision,
    rationale: raw.rationale,
    tradeoffs: raw.tradeoffs,
    alternatives,
    revisitWhen: raw.revisitWhen,
  })
}

/**
 * Validates a raw JSON payload as a strongly typed v2 SkillsArchitectureDataset.
 * Used on BOTH read (lib/tiles/schemas.ts) and write (app/actions/tiles.ts).
 */
export function validateSkillsArchitecture(
  raw: unknown
): ArchitectureParseResult<SkillsArchitectureDataset> {
  if (!isRecord(raw)) return err("architecture must be a JSON object")
  if (!isNonEmptyString(raw.version)) return err("architecture.version must be a non-empty string")

  if (!Array.isArray(raw.layers) || raw.layers.length !== 3) {
    return err("architecture.layers must contain exactly 3 layers (client, app, data)")
  }
  const seenLayerIds = new Set<string>()
  const seenLayerOrders = new Set<number>()
  const layers: ArchitectureLayerDef[] = []
  for (let i = 0; i < raw.layers.length; i++) {
    const item = raw.layers[i]
    if (!isRecord(item)) return err(`layers[${i}] must be an object`)
    if (!isNonEmptyString(item.id) || !LAYER_IDS.has(item.id as ArchitectureLayerId)) {
      return err(`layers[${i}].id must be one of client, app, data`)
    }
    if (seenLayerIds.has(item.id)) return err(`duplicate layer id "${item.id}"`)
    if (item.order !== 0 && item.order !== 1 && item.order !== 2) {
      return err(`layers[${i}].order must be 0, 1, or 2`)
    }
    if (seenLayerOrders.has(item.order)) return err(`duplicate layer order "${item.order}"`)
    if (
      !isNonEmptyString(item.label) ||
      !isNonEmptyString(item.shortLabel) ||
      !isNonEmptyString(item.tagline) ||
      !isNonEmptyString(item.accentToken)
    ) {
      return err(`layers[${i}] is missing required text/token fields`)
    }
    seenLayerIds.add(item.id)
    seenLayerOrders.add(item.order)
    layers.push({
      id: item.id as ArchitectureLayerId,
      order: item.order,
      label: item.label,
      shortLabel: item.shortLabel,
      tagline: item.tagline,
      accentToken: item.accentToken,
      ...(isNonEmptyString(item.tileBridgeLabel)
        ? { tileBridgeLabel: item.tileBridgeLabel }
        : {}),
    })
  }

  if (!Array.isArray(raw.groups) || raw.groups.length === 0) {
    return err("architecture.groups must be a non-empty array")
  }
  const groupIds = new Set<string>()
  const groupLayerMap = new Map<string, ArchitectureLayerId>()
  const groups: ArchitectureGroupDef[] = []
  for (let i = 0; i < raw.groups.length; i++) {
    const g = raw.groups[i]
    if (!isRecord(g)) return err(`groups[${i}] must be an object`)
    if (!isNonEmptyString(g.id)) return err(`groups[${i}].id is required`)
    if (groupIds.has(g.id)) return err(`duplicate group id "${g.id}"`)
    if (!isNonEmptyString(g.layer) || !LAYER_IDS.has(g.layer as ArchitectureLayerId)) {
      return err(`groups[${i}].layer must be client, app, or data`)
    }
    if (!isNonEmptyString(g.label) || !isNonEmptyString(g.description)) {
      return err(`groups[${i}] is missing label or description`)
    }
    groupIds.add(g.id)
    groupLayerMap.set(g.id, g.layer as ArchitectureLayerId)
    groups.push({
      id: g.id,
      layer: g.layer as ArchitectureLayerId,
      label: g.label,
      description: g.description,
    })
  }

  if (!Array.isArray(raw.skills) || raw.skills.length === 0) {
    return err("architecture.skills must be a non-empty array")
  }
  const skillIds = new Set<string>()
  const skills: ArchitectureSkill[] = []
  for (let i = 0; i < raw.skills.length; i++) {
    const s = raw.skills[i]
    if (!isRecord(s)) return err(`skills[${i}] must be an object`)
    if (!isNonEmptyString(s.id)) return err(`skills[${i}].id is required`)
    if (skillIds.has(s.id)) return err(`duplicate skill id "${s.id}"`)
    if (!isNonEmptyString(s.name) || !isNonEmptyString(s.shortSummary)) {
      return err(`skills[${i}] is missing name or shortSummary`)
    }
    if (!isNonEmptyString(s.category) || !SKILL_CATEGORIES.has(s.category as SkillCategory)) {
      return err(`skills[${i}].category "${String(s.category)}" is invalid`)
    }
    skillIds.add(s.id)
    skills.push({
      id: s.id,
      name: s.name,
      category: s.category as SkillCategory,
      shortSummary: s.shortSummary,
    })
  }

  const additionalExperienceStack: ExperienceStackItem[] = []
  if (raw.additionalExperienceStack !== undefined) {
    if (!Array.isArray(raw.additionalExperienceStack)) {
      return err("architecture.additionalExperienceStack must be an array")
    }
    const expIds = new Set<string>()
    for (let i = 0; i < raw.additionalExperienceStack.length; i++) {
      const item = raw.additionalExperienceStack[i]
      if (!isRecord(item)) return err(`additionalExperienceStack[${i}] must be an object`)
      if (!isNonEmptyString(item.id)) return err(`additionalExperienceStack[${i}].id is required`)
      if (expIds.has(item.id)) return err(`duplicate additionalExperienceStack id "${item.id}"`)
      if (
        !isNonEmptyString(item.name) ||
        !isNonEmptyString(item.category) ||
        !isNonEmptyString(item.summary)
      ) {
        return err(`additionalExperienceStack[${i}] is missing name, category, or summary`)
      }
      if (!Array.isArray(item.evidenceLinks)) {
        return err(`additionalExperienceStack[${i}].evidenceLinks must be an array`)
      }
      const evidenceLinks = []
      for (let j = 0; j < item.evidenceLinks.length; j++) {
        const link = item.evidenceLinks[j]
        if (!isRecord(link)) {
          return err(`additionalExperienceStack[${i}].evidenceLinks[${j}] must be an object`)
        }
        if (!isNonEmptyString(link.label) || !isNonEmptyString(link.href)) {
          return err(`additionalExperienceStack[${i}].evidenceLinks[${j}] needs label and href`)
        }
        const safe = sanitizeHref(link.href)
        if (!safe) {
          return err(
            `additionalExperienceStack[${i}].evidenceLinks[${j}].href "${link.href}" is unsafe`
          )
        }
        if (link.sourceType !== "experience" && link.sourceType !== "project") {
          return err(
            `additionalExperienceStack[${i}].evidenceLinks[${j}].sourceType must be experience or project`
          )
        }
        evidenceLinks.push({
          label: link.label,
          href: safe,
          sourceType: link.sourceType as "experience" | "project",
          confirmed: Boolean(link.confirmed),
        })
      }
      expIds.add(item.id)
      additionalExperienceStack.push({
        id: item.id,
        name: item.name,
        category: item.category,
        summary: item.summary,
        evidenceLinks,
      })
    }
  }

  if (!Array.isArray(raw.nodes) || raw.nodes.length === 0) {
    return err("architecture.nodes must be a non-empty array")
  }
  const nodeIds = new Set<string>()
  const layerPopulated = new Set<ArchitectureLayerId>()
  const nodes: ArchitectureNode[] = []
  for (let i = 0; i < raw.nodes.length; i++) {
    const n = raw.nodes[i]
    if (!isRecord(n)) return err(`nodes[${i}] must be an object`)
    if (!isNonEmptyString(n.id)) return err(`nodes[${i}].id is required`)
    if (nodeIds.has(n.id)) return err(`duplicate node id "${n.id}"`)
    if (!isNonEmptyString(n.label) || !isNonEmptyString(n.shortLabel) || !isNonEmptyString(n.summary)) {
      return err(`nodes[${i}] ("${n.id}") is missing label, shortLabel, or summary`)
    }
    if (!isNonEmptyString(n.layer) || !LAYER_IDS.has(n.layer as ArchitectureLayerId)) {
      return err(`nodes[${i}].layer must be client, app, or data`)
    }
    if (!isNonEmptyString(n.groupId) || !groupIds.has(n.groupId)) {
      return err(`nodes[${i}] references unknown groupId "${String(n.groupId)}"`)
    }
    if (groupLayerMap.get(n.groupId) !== n.layer) {
      return err(`nodes[${i}] layer "${n.layer}" does not match group "${n.groupId}" layer`)
    }
    if (!isNonEmptyString(n.kind) || !NODE_KINDS.has(n.kind as NodeKind)) {
      return err(`nodes[${i}].kind "${String(n.kind)}" is invalid`)
    }
    if (
      !isNonEmptyString(n.evidenceStatus) ||
      !EVIDENCE_STATUSES.has(n.evidenceStatus as EvidenceStatus)
    ) {
      return err(`nodes[${i}].evidenceStatus must be verified or inferred`)
    }
    const judgmentRes = parseJudgment(n.judgment, n.id)
    if (!judgmentRes.ok) return judgmentRes
    if (!isStringArray(n.skillIds)) return err(`nodes[${i}].skillIds must be a string[]`)
    for (const sId of n.skillIds) {
      if (!skillIds.has(sId)) {
        return err(`nodes[${i}] ("${n.id}") references unknown skillId "${sId}"`)
      }
    }
    if (!Array.isArray(n.crossCuttingTags)) {
      return err(`nodes[${i}].crossCuttingTags must be an array`)
    }
    for (const tag of n.crossCuttingTags) {
      if (typeof tag !== "string" || !CROSS_CUTTING_TAGS.has(tag as CrossCuttingTag)) {
        return err(`nodes[${i}].crossCuttingTags contains invalid tag "${String(tag)}"`)
      }
    }
    if (!isRecord(n.grid) || !isFiniteInt(n.grid.col) || !isFiniteInt(n.grid.row)) {
      return err(`nodes[${i}].grid must have integer col and row`)
    }
    if (n.grid.col < 0 || n.grid.row < 0) {
      return err(`nodes[${i}].grid coordinates must be non-negative`)
    }
    let relatedRoute: string | undefined
    if (n.relatedRoute !== undefined) {
      if (typeof n.relatedRoute !== "string") {
        return err(`nodes[${i}].relatedRoute must be a string`)
      }
      const safeRoute = sanitizeHref(n.relatedRoute)
      if (!safeRoute) {
        return err(`nodes[${i}].relatedRoute "${n.relatedRoute}" is unsafe`)
      }
      relatedRoute = safeRoute
    }

    nodeIds.add(n.id)
    layerPopulated.add(n.layer as ArchitectureLayerId)
    nodes.push({
      id: n.id,
      label: n.label,
      shortLabel: n.shortLabel,
      layer: n.layer as ArchitectureLayerId,
      groupId: n.groupId,
      kind: n.kind as NodeKind,
      summary: n.summary,
      judgment: judgmentRes.data,
      skillIds: n.skillIds,
      crossCuttingTags: n.crossCuttingTags as CrossCuttingTag[],
      evidenceStatus: n.evidenceStatus as EvidenceStatus,
      ...(isNonEmptyString(n.metricsNote) ? { metricsNote: n.metricsNote } : {}),
      ...(relatedRoute ? { relatedRoute } : {}),
      grid: { col: n.grid.col, row: n.grid.row },
    })
  }

  for (const requiredLayer of LAYER_IDS) {
    if (!layerPopulated.has(requiredLayer)) {
      return err(`layer "${requiredLayer}" has no nodes`)
    }
  }

  if (!Array.isArray(raw.edges)) {
    return err("architecture.edges must be an array")
  }
  const edgeIds = new Set<string>()
  const edges: ArchitectureEdge[] = []
  for (let i = 0; i < raw.edges.length; i++) {
    const e = raw.edges[i]
    if (!isRecord(e)) return err(`edges[${i}] must be an object`)
    if (!isNonEmptyString(e.id)) return err(`edges[${i}].id is required`)
    if (edgeIds.has(e.id)) return err(`duplicate edge id "${e.id}"`)
    if (!isNonEmptyString(e.from) || !nodeIds.has(e.from)) {
      return err(`edges[${i}] ("${e.id}") references unknown from node "${String(e.from)}"`)
    }
    if (!isNonEmptyString(e.to) || !nodeIds.has(e.to)) {
      return err(`edges[${i}] ("${e.id}") references unknown to node "${String(e.to)}"`)
    }
    if (!isNonEmptyString(e.label) || !isNonEmptyString(e.protocol)) {
      return err(`edges[${i}] ("${e.id}") requires label and protocol`)
    }
    if (!isNonEmptyString(e.kind) || !EDGE_KINDS.has(e.kind as EdgeKind)) {
      return err(`edges[${i}].kind "${String(e.kind)}" is invalid`)
    }
    if (e.direction !== "unidirectional" && e.direction !== "bidirectional") {
      return err(`edges[${i}].direction must be unidirectional or bidirectional`)
    }
    if (
      !isNonEmptyString(e.evidenceStatus) ||
      !EVIDENCE_STATUSES.has(e.evidenceStatus as EvidenceStatus)
    ) {
      return err(`edges[${i}].evidenceStatus must be verified or inferred`)
    }
    let judgment: EdgeJudgment | undefined
    if (e.judgment !== undefined) {
      if (!isRecord(e.judgment) || !isNonEmptyString(e.judgment.why)) {
        return err(`edges[${i}].judgment requires a non-empty why string`)
      }
      judgment = {
        why: e.judgment.why,
        ...(isNonEmptyString(e.judgment.failureBehavior)
          ? { failureBehavior: e.judgment.failureBehavior }
          : {}),
      }
    }
    let fromPort: EdgePort | undefined
    if (e.fromPort !== undefined) {
      if (typeof e.fromPort !== "string" || !EDGE_PORTS.has(e.fromPort as EdgePort)) {
        return err(`edges[${i}].fromPort is invalid`)
      }
      fromPort = e.fromPort as EdgePort
    }
    let toPort: EdgePort | undefined
    if (e.toPort !== undefined) {
      if (typeof e.toPort !== "string" || !EDGE_PORTS.has(e.toPort as EdgePort)) {
        return err(`edges[${i}].toPort is invalid`)
      }
      toPort = e.toPort as EdgePort
    }
    let channelOffset: number | undefined
    if (e.channelOffset !== undefined) {
      if (typeof e.channelOffset !== "number" || !Number.isFinite(e.channelOffset)) {
        return err(`edges[${i}].channelOffset must be a finite number`)
      }
      channelOffset = e.channelOffset
    }

    edgeIds.add(e.id)
    edges.push({
      id: e.id,
      from: e.from,
      to: e.to,
      label: e.label,
      protocol: e.protocol,
      kind: e.kind as EdgeKind,
      direction: e.direction,
      evidenceStatus: e.evidenceStatus as EvidenceStatus,
      ...(isNonEmptyString(e.description) ? { description: e.description } : {}),
      ...(judgment ? { judgment } : {}),
      ...(fromPort ? { fromPort } : {}),
      ...(toPort ? { toPort } : {}),
      ...(channelOffset !== undefined ? { channelOffset } : {}),
    })
  }

  const viewPresets: ArchitectureViewPreset[] = []
  if (raw.viewPresets !== undefined) {
    if (!Array.isArray(raw.viewPresets)) {
      return err("architecture.viewPresets must be an array")
    }
    const presetIds = new Set<string>()
    for (let i = 0; i < raw.viewPresets.length; i++) {
      const p = raw.viewPresets[i]
      if (!isRecord(p)) return err(`viewPresets[${i}] must be an object`)
      if (!isNonEmptyString(p.id) || presetIds.has(p.id)) {
        return err(`viewPresets[${i}].id must be unique and non-empty`)
      }
      if (!isNonEmptyString(p.label) || !isNonEmptyString(p.description)) {
        return err(`viewPresets[${i}] requires label and description`)
      }
      if (p.includedNodeIds !== undefined) {
        if (!isStringArray(p.includedNodeIds)) {
          return err(`viewPresets[${i}].includedNodeIds must be string[]`)
        }
        for (const nid of p.includedNodeIds) {
          if (!nodeIds.has(nid)) {
            return err(`viewPresets[${i}] references unknown node "${nid}"`)
          }
        }
      }
      if (p.includedEdgeKinds !== undefined) {
        if (
          !Array.isArray(p.includedEdgeKinds) ||
          !p.includedEdgeKinds.every((k) => typeof k === "string" && EDGE_KINDS.has(k as EdgeKind))
        ) {
          return err(`viewPresets[${i}].includedEdgeKinds contains invalid edge kind`)
        }
      }
      if (
        p.focusLayer !== undefined &&
        p.focusLayer !== "all" &&
        !LAYER_IDS.has(p.focusLayer as ArchitectureLayerId)
      ) {
        return err(`viewPresets[${i}].focusLayer is invalid`)
      }
      if (
        p.highlightTag !== undefined &&
        !CROSS_CUTTING_TAGS.has(p.highlightTag as CrossCuttingTag)
      ) {
        return err(`viewPresets[${i}].highlightTag is invalid`)
      }
      presetIds.add(p.id)
      viewPresets.push({
        id: p.id,
        label: p.label,
        description: p.description,
        ...(p.includedNodeIds ? { includedNodeIds: p.includedNodeIds } : {}),
        ...(p.includedEdgeKinds
          ? { includedEdgeKinds: p.includedEdgeKinds as EdgeKind[] }
          : {}),
        ...(p.focusLayer ? { focusLayer: p.focusLayer as ArchitectureLayerId | "all" } : {}),
        ...(p.highlightTag ? { highlightTag: p.highlightTag as CrossCuttingTag } : {}),
      })
    }
  }

  return ok({
    version: raw.version,
    layers: [...layers].sort((a, b) => a.order - b.order),
    groups,
    skills,
    additionalExperienceStack,
    nodes,
    edges,
    viewPresets,
  })
}

export function deriveTagsFromArchitecture(dataset: SkillsArchitectureDataset): string[] {
  const tags: string[] = []
  const seen = new Set<string>()
  const push = (name: string) => {
    const key = name.trim().toLowerCase()
    if (!key || seen.has(key)) return
    seen.add(key)
    tags.push(name.trim())
  }

  for (const skill of dataset.skills) {
    push(skill.name)
  }
  for (const item of dataset.additionalExperienceStack) {
    if (item.evidenceLinks.some((l) => l.confirmed)) {
      push(item.name)
    }
  }
  return tags
}
