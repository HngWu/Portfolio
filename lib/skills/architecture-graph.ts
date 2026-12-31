import type {
  ArchitectureEdge,
  ArchitectureFilterState,
  ArchitectureLaneBounds,
  ArchitectureLayerId,
  ArchitectureNode,
  ArchitectureSkill,
  ArchitectureTextOutlineRow,
  ComputedArchitectureLayout,
  EdgePort,
  PositionedArchitectureEdge,
  PositionedArchitectureNode,
  SkillsArchitectureDataset,
  TerminalSkillGroup,
} from "@/types/skills-architecture"

export const DEFAULT_FILTERS: ArchitectureFilterState = {
  layer: "all",
  skillId: null,
  presetId: "full-system",
  tag: null,
  query: "",
}

const NODE_WIDTH = 224
const NODE_HEIGHT = 92
const COL_GAP = 64
const ROW_GAP = 62
const LANE_PAD_X = 36
const LANE_PAD_TOP = 32
const LANE_PAD_BOTTOM = 32
const LANE_GAP = 104
const CANVAS_PAD_X = 56
const CANVAS_PAD_TOP = 64
const CANVAS_PAD_BOTTOM = 72
const MIN_COLS = 4

export function getSortedLayers(dataset: SkillsArchitectureDataset) {
  return [...dataset.layers].sort((a, b) => a.order - b.order)
}

export function getFilteredGraph(
  dataset: SkillsArchitectureDataset,
  filters: ArchitectureFilterState
): {
  nodes: ArchitectureNode[]
  edges: ArchitectureEdge[]
  matchingNodeIds: Set<string>
  presetMatchedIds: Set<string> | null
  activePreset: SkillsArchitectureDataset["viewPresets"][number] | null
} {
  const skillById = new Map(dataset.skills.map((s) => [s.id, s]))
  const q = filters.query.trim().toLowerCase()
  const activePreset =
    filters.presetId && filters.presetId !== "full-system"
      ? dataset.viewPresets.find((p) => p.id === filters.presetId) ?? null
      : null

  const presetNodeSet =
    activePreset?.includedNodeIds && activePreset.includedNodeIds.length > 0
      ? new Set(activePreset.includedNodeIds)
      : null

  const effectiveTag = filters.tag ?? activePreset?.highlightTag ?? null

  const nodes = dataset.nodes.filter((node) => {
    if (filters.layer !== "all" && node.layer !== filters.layer) return false
    if (presetNodeSet && !presetNodeSet.has(node.id)) return false
    if (filters.skillId && !node.skillIds.includes(filters.skillId)) return false
    if (effectiveTag && !node.crossCuttingTags.includes(effectiveTag)) return false
    if (q) {
      const skillText = node.skillIds
        .map((id) => skillById.get(id)?.name ?? "")
        .join(" ")
      const haystack = [
        node.id,
        node.label,
        node.shortLabel,
        node.summary,
        node.judgment.decision,
        node.judgment.rationale,
        node.judgment.tradeoffs.join(" "),
        node.judgment.alternatives.map((a) => `${a.option} ${a.reason}`).join(" "),
        node.metricsNote ?? "",
        skillText,
      ]
        .join(" ")
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })

  const matchingNodeIds = new Set(nodes.map((n) => n.id))
  const presetEdgeKinds =
    activePreset?.includedEdgeKinds && activePreset.includedEdgeKinds.length > 0
      ? new Set(activePreset.includedEdgeKinds)
      : null

  const edges = dataset.edges.filter((edge) => {
    if (!matchingNodeIds.has(edge.from) || !matchingNodeIds.has(edge.to)) return false
    if (presetEdgeKinds && !presetEdgeKinds.has(edge.kind)) return false
    return true
  })

  return {
    nodes,
    edges,
    matchingNodeIds,
    presetMatchedIds: presetNodeSet,
    activePreset,
  }
}

export function getNodeNeighborhood(
  edges: ArchitectureEdge[],
  nodeId: string
): {
  incomingEdges: ArchitectureEdge[]
  outgoingEdges: ArchitectureEdge[]
  neighborIds: Set<string>
} {
  const incomingEdges: ArchitectureEdge[] = []
  const outgoingEdges: ArchitectureEdge[] = []
  const neighborIds = new Set<string>()

  for (const edge of edges) {
    if (edge.to === nodeId) {
      incomingEdges.push(edge)
      neighborIds.add(edge.from)
    }
    if (edge.from === nodeId) {
      outgoingEdges.push(edge)
      neighborIds.add(edge.to)
    }
  }
  return { incomingEdges, outgoingEdges, neighborIds }
}

export function getTransitiveTrace(
  edges: ArchitectureEdge[],
  nodeId: string
): {
  upstreamNodeIds: Set<string>
  downstreamNodeIds: Set<string>
  highlightedEdgeIds: Set<string>
} {
  const incomingMap = new Map<string, ArchitectureEdge[]>()
  const outgoingMap = new Map<string, ArchitectureEdge[]>()

  for (const edge of edges) {
    const out = outgoingMap.get(edge.from) ?? []
    out.push(edge)
    outgoingMap.set(edge.from, out)

    const inc = incomingMap.get(edge.to) ?? []
    inc.push(edge)
    incomingMap.set(edge.to, inc)
  }

  const upstreamNodeIds = new Set<string>()
  const downstreamNodeIds = new Set<string>()
  const highlightedEdgeIds = new Set<string>()

  const upQueue = [nodeId]
  while (upQueue.length > 0) {
    const current = upQueue.shift()!
    for (const edge of incomingMap.get(current) ?? []) {
      highlightedEdgeIds.add(edge.id)
      if (!upstreamNodeIds.has(edge.from) && edge.from !== nodeId) {
        upstreamNodeIds.add(edge.from)
        upQueue.push(edge.from)
      }
    }
  }

  const downQueue = [nodeId]
  while (downQueue.length > 0) {
    const current = downQueue.shift()!
    for (const edge of outgoingMap.get(current) ?? []) {
      highlightedEdgeIds.add(edge.id)
      if (!downstreamNodeIds.has(edge.to) && edge.to !== nodeId) {
        downstreamNodeIds.add(edge.to)
        downQueue.push(edge.to)
      }
    }
  }

  return { upstreamNodeIds, downstreamNodeIds, highlightedEdgeIds }
}

function getPortPoint(
  node: PositionedArchitectureNode,
  port: EdgePort,
  offset = 0
): { x: number; y: number } {
  switch (port) {
    case "top":
      return { x: node.x + node.width / 2 + offset, y: node.y }
    case "bottom":
      return { x: node.x + node.width / 2 + offset, y: node.y + node.height }
    case "left":
      return { x: node.x, y: node.y + node.height / 2 + offset }
    case "right":
      return { x: node.x + node.width, y: node.y + node.height / 2 + offset }
  }
}

/**
 * Generates a rounded orthogonal polyline SVG path (Figma/FigJam style)
 * using quadratic corners so lines turn smoothly around cards.
 */
function buildRoundedOrthogonalPath(
  points: Array<{ x: number; y: number }>,
  cornerRadius = 10
): string {
  if (points.length < 2) return ""
  const clean: Array<{ x: number; y: number }> = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const prev = clean[clean.length - 1]
    const curr = points[i]
    if (Math.hypot(curr.x - prev.x, curr.y - prev.y) > 0.5) {
      clean.push(curr)
    }
  }
  if (clean.length === 2) {
    return `M ${Math.round(clean[0].x)} ${Math.round(clean[0].y)} L ${Math.round(clean[1].x)} ${Math.round(clean[1].y)}`
  }

  let d = `M ${Math.round(clean[0].x)} ${Math.round(clean[0].y)}`
  for (let i = 1; i < clean.length - 1; i++) {
    const prev = clean[i - 1]
    const curr = clean[i]
    const next = clean[i + 1]
    const v1x = curr.x - prev.x
    const v1y = curr.y - prev.y
    const v2x = next.x - curr.x
    const v2y = next.y - curr.y
    const len1 = Math.hypot(v1x, v1y)
    const len2 = Math.hypot(v2x, v2y)
    const r = Math.min(cornerRadius, len1 / 2, len2 / 2)

    if (r < 1) {
      d += ` L ${Math.round(curr.x)} ${Math.round(curr.y)}`
      continue
    }

    const p1x = curr.x - (v1x / len1) * r
    const p1y = curr.y - (v1y / len1) * r
    const p2x = curr.x + (v2x / len2) * r
    const p2y = curr.y + (v2y / len2) * r
    d += ` L ${Math.round(p1x)} ${Math.round(p1y)} Q ${Math.round(curr.x)} ${Math.round(curr.y)} ${Math.round(p2x)} ${Math.round(p2y)}`
  }
  const last = clean[clean.length - 1]
  d += ` L ${Math.round(last.x)} ${Math.round(last.y)}`
  return d
}

/**
 * Deterministic Figma Artboard swimlane layout with rounded orthogonal elbow routing.
 */
export function computeArchitectureLayout(
  dataset: SkillsArchitectureDataset,
  visibleNodes: ArchitectureNode[],
  visibleEdges: ArchitectureEdge[]
): ComputedArchitectureLayout {
  const sortedLayers = getSortedLayers(dataset)
  const nodesByLayer = new Map<ArchitectureLayerId, ArchitectureNode[]>()
  for (const layer of sortedLayers) {
    nodesByLayer.set(layer.id, [])
  }
  for (const node of visibleNodes) {
    nodesByLayer.get(node.layer)?.push(node)
  }

  const maxColIndex = Math.max(MIN_COLS - 1, ...dataset.nodes.map((n) => n.grid.col))
  const colCount = maxColIndex + 1
  const laneInnerWidth = colCount * NODE_WIDTH + (colCount - 1) * COL_GAP
  const laneWidth = laneInnerWidth + LANE_PAD_X * 2
  const totalWidth = laneWidth + CANVAS_PAD_X * 2

  const lanes: ArchitectureLaneBounds[] = []
  const laneMap = new Map<ArchitectureLayerId, ArchitectureLaneBounds>()
  const positionedNodes: PositionedArchitectureNode[] = []
  const nodeMap = new Map<string, PositionedArchitectureNode>()

  let currentY = CANVAS_PAD_TOP

  for (const layer of sortedLayers) {
    const layerNodes = (nodesByLayer.get(layer.id) ?? []).sort(
      (a, b) => a.grid.row - b.grid.row || a.grid.col - b.grid.col
    )

    const activeRows = Array.from(new Set(layerNodes.map((n) => n.grid.row))).sort((a, b) => a - b)
    const rowIndexMap = new Map(activeRows.map((r, idx) => [r, idx]))
    const rowCount = Math.max(1, activeRows.length)

    const laneHeight =
      layerNodes.length === 0
        ? LANE_PAD_TOP + 60 + LANE_PAD_BOTTOM
        : LANE_PAD_TOP + rowCount * NODE_HEIGHT + (rowCount - 1) * ROW_GAP + LANE_PAD_BOTTOM

    const lane: ArchitectureLaneBounds = {
      id: layer.id,
      label: layer.label,
      shortLabel: layer.shortLabel,
      tagline: layer.tagline,
      accentToken: layer.accentToken,
      bridgeLabel: layer.tileBridgeLabel,
      x: CANVAS_PAD_X,
      y: currentY,
      width: laneWidth,
      height: laneHeight,
      nodeCount: layerNodes.length,
    }
    lanes.push(lane)
    laneMap.set(layer.id, lane)

    for (const node of layerNodes) {
      const compactRow = rowIndexMap.get(node.grid.row) ?? 0
      const x = CANVAS_PAD_X + LANE_PAD_X + node.grid.col * (NODE_WIDTH + COL_GAP)
      const y = currentY + LANE_PAD_TOP + compactRow * (NODE_HEIGHT + ROW_GAP)

      const positioned: PositionedArchitectureNode = {
        ...node,
        x,
        y,
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      }
      positionedNodes.push(positioned)
      nodeMap.set(positioned.id, positioned)
    }

    currentY += laneHeight + LANE_GAP
  }

  const totalHeight = Math.max(280, currentY - LANE_GAP + CANVAS_PAD_BOTTOM)

  const positionedEdges: PositionedArchitectureEdge[] = []
  const edgeMap = new Map<string, PositionedArchitectureEdge>()

  for (const edge of visibleEdges) {
    const fromNode = nodeMap.get(edge.from)
    const toNode = nodeMap.get(edge.to)
    if (!fromNode || !toNode) continue

    const offset = edge.channelOffset ?? 0
    const sameLayer = fromNode.layer === toNode.layer
    const goingDown = toNode.y > fromNode.y
    const goingRight = toNode.x > fromNode.x
    const sameRow = Math.abs(fromNode.y - toNode.y) < 12
    const sameCol = Math.abs(fromNode.x - toNode.x) < 12

    const fromPort: EdgePort =
      edge.fromPort ??
      (sameLayer
        ? sameRow
          ? goingRight
            ? "right"
            : "left"
          : goingDown
            ? "bottom"
            : "top"
        : goingDown
          ? "bottom"
          : "top")

    const toPort: EdgePort =
      edge.toPort ??
      (sameLayer
        ? sameRow
          ? goingRight
            ? "left"
            : "right"
          : goingDown
            ? "top"
            : "bottom"
        : goingDown
          ? "top"
          : "bottom")

    const start = getPortPoint(
      fromNode,
      fromPort,
      fromPort === "left" || fromPort === "right" ? offset * 0.45 : offset * 0.5
    )
    const end = getPortPoint(
      toNode,
      toPort,
      toPort === "left" || toPort === "right" ? offset * 0.45 : offset * 0.5
    )

    let points: Array<{ x: number; y: number }> = [start, end]
    let labelX = (start.x + end.x) / 2
    let labelY = (start.y + end.y) / 2

    if (sameLayer && sameRow) {
      const colJump = Math.abs(fromNode.grid.col - toNode.grid.col)
      if (colJump > 1) {
        // Jump across intermediate nodes via the horizontal inter-row gutter
        const fromLane = laneMap.get(fromNode.layer)
        const gutterY =
          fromNode.grid.row === 0
            ? fromNode.y + fromNode.height + ROW_GAP / 2 + offset * 0.6
            : Math.min(
                (fromLane?.y ?? 0) + (fromLane?.height ?? 0) - 10,
                fromNode.y + fromNode.height + 16 + offset * 0.4
              )
        const dropStart = getPortPoint(fromNode, "bottom", offset * 0.4)
        const dropEnd = getPortPoint(toNode, "bottom", offset * 0.4)
        points = [
          dropStart,
          { x: dropStart.x, y: gutterY },
          { x: dropEnd.x, y: gutterY },
          dropEnd,
        ]
        labelX = (dropStart.x + dropEnd.x) / 2
        labelY = gutterY
      } else {
        points = [start, end]
        labelX = (start.x + end.x) / 2
        labelY = start.y - 12
      }
    } else if (sameLayer && sameCol) {
      points = [start, end]
      labelX = start.x + 8
      labelY = (start.y + end.y) / 2
    } else if (fromPort === "bottom" || fromPort === "top" || toPort === "top" || toPort === "bottom") {
      // Cross-layer or staggered vertical orthogonal elbow routed through corridor midpoint
      let midY: number
      if (!sameLayer) {
        const upperLane = goingDown ? laneMap.get(fromNode.layer) : laneMap.get(toNode.layer)
        const lowerLane = goingDown ? laneMap.get(toNode.layer) : laneMap.get(fromNode.layer)
        const gapTop = (upperLane?.y ?? Math.min(start.y, end.y)) + (upperLane?.height ?? 0)
        const gapBot = lowerLane?.y ?? Math.max(start.y, end.y)
        midY = (gapTop + gapBot) / 2 + offset
      } else {
        midY = (start.y + end.y) / 2 + offset
      }

      if ((fromPort === "left" || fromPort === "right") && (toPort === "top" || toPort === "bottom")) {
        points = [start, { x: end.x, y: start.y }, end]
        labelX = (start.x + end.x) / 2
        labelY = start.y - 10
      } else if (
        (fromPort === "bottom" || fromPort === "top") &&
        (toPort === "left" || toPort === "right")
      ) {
        points = [start, { x: start.x, y: end.y }, end]
        labelX = (start.x + end.x) / 2
        labelY = end.y - 10
      } else if (Math.abs(start.x - end.x) < 2) {
        points = [start, end]
        labelX = start.x
        labelY = midY
      } else {
        points = [
          start,
          { x: start.x, y: midY },
          { x: end.x, y: midY },
          end,
        ]
        labelX = (start.x + end.x) / 2
        labelY = midY
      }
    } else {
      const midX = (start.x + end.x) / 2 + offset
      points = [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end]
      labelX = midX
      labelY = (start.y + end.y) / 2
    }

    const firstPt = points[0]
    const lastPt = points[points.length - 1]
    const path = buildRoundedOrthogonalPath(points, 10)

    const positionedEdge: PositionedArchitectureEdge = {
      ...edge,
      path,
      startX: Math.round(firstPt.x),
      startY: Math.round(firstPt.y),
      endX: Math.round(lastPt.x),
      endY: Math.round(lastPt.y),
      labelX: Math.round(labelX),
      labelY: Math.round(labelY),
      fromNode,
      toNode,
    }
    positionedEdges.push(positionedEdge)
    edgeMap.set(edge.id, positionedEdge)
  }

  return {
    width: totalWidth,
    height: totalHeight,
    lanes,
    nodes: positionedNodes,
    edges: positionedEdges,
    nodeMap,
    edgeMap,
  }
}

export function buildTextOutline(
  dataset: SkillsArchitectureDataset,
  visibleNodes: ArchitectureNode[],
  visibleEdges: ArchitectureEdge[]
): ArchitectureTextOutlineRow[] {
  const skillMap = new Map<string, ArchitectureSkill>(dataset.skills.map((s) => [s.id, s]))
  const nodeMap = new Map<string, ArchitectureNode>(dataset.nodes.map((n) => [n.id, n]))
  const sortedLayers = getSortedLayers(dataset)

  return sortedLayers
    .map((layer) => {
      const layerNodes = visibleNodes
        .filter((n) => n.layer === layer.id)
        .sort((a, b) => a.grid.row - b.grid.row || a.grid.col - b.grid.col)

      return {
        layerId: layer.id,
        layerLabel: layer.label,
        layerTagline: layer.tagline,
        accentToken: layer.accentToken,
        nodes: layerNodes.map((node) => {
          const { incomingEdges, outgoingEdges } = getNodeNeighborhood(visibleEdges, node.id)
          return {
            node,
            skills: node.skillIds
              .map((id) => skillMap.get(id))
              .filter((s): s is ArchitectureSkill => Boolean(s)),
            upstream: incomingEdges
              .map((edge) => {
                const from = nodeMap.get(edge.from)
                return from ? { edge, node: from } : null
              })
              .filter((x): x is { edge: ArchitectureEdge; node: ArchitectureNode } => x !== null),
            downstream: outgoingEdges
              .map((edge) => {
                const to = nodeMap.get(edge.to)
                return to ? { edge, node: to } : null
              })
              .filter((x): x is { edge: ArchitectureEdge; node: ArchitectureNode } => x !== null),
          }
        }),
      }
    })
    .filter((row) => row.nodes.length > 0)
}

export function deriveTerminalSkillGroups(
  dataset: SkillsArchitectureDataset
): TerminalSkillGroup[] {
  const groups = new Map<string, string[]>()
  const push = (category: string, name: string) => {
    const list = groups.get(category) ?? []
    if (!list.includes(name)) {
      list.push(name)
      groups.set(category, list)
    }
  }

  for (const skill of dataset.skills) {
    push(skill.category, skill.name)
  }
  for (const item of dataset.additionalExperienceStack) {
    if (item.evidenceLinks.some((l) => l.confirmed)) {
      push(item.category, item.name)
    }
  }

  return Array.from(groups.entries()).map(([category, items]) => ({
    category,
    items,
  }))
}

export function countNodesBySkill(dataset: SkillsArchitectureDataset): Map<string, number> {
  const counts = new Map<string, number>()
  for (const skill of dataset.skills) counts.set(skill.id, 0)
  for (const node of dataset.nodes) {
    for (const sId of node.skillIds) {
      counts.set(sId, (counts.get(sId) ?? 0) + 1)
    }
  }
  return counts
}
