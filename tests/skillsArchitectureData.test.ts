import { describe, it, expect } from "bun:test"
// @ts-expect-error -- bun:sqlite is runtime-provided by Bun
import { Database } from "bun:sqlite"
import { SEED_SKILLS_ARCHITECTURE } from "@/lib/skills/seed-architecture-data"
import {
  deriveTagsFromArchitecture,
  validateSkillsArchitecture,
} from "@/lib/skills/validate-architecture"
import {
  buildTextOutline,
  computeArchitectureLayout,
  deriveTerminalSkillGroups,
  getFilteredGraph,
  getTransitiveTrace,
} from "@/lib/skills/architecture-graph"
import { parseTileContent } from "@/lib/tiles/schemas"

describe("Skills Architecture v2 Dataset & Dual-DB Integrity", () => {
  it("validates SEED_SKILLS_ARCHITECTURE v2 with zero schema or reference errors", () => {
    const result = validateSkillsArchitecture(SEED_SKILLS_ARCHITECTURE)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.version).toBe("2.0.0")
    expect(result.data.layers.map((l) => l.id)).toEqual(["client", "app", "data"])
    expect(result.data.nodes.length).toBeGreaterThanOrEqual(20)
    expect(result.data.edges.length).toBeGreaterThanOrEqual(24)
  })

  it("ensures every node ships complete architectural judgments and omits source file lists", () => {
    const serialized = JSON.stringify(SEED_SKILLS_ARCHITECTURE)
    expect(serialized).not.toContain('"repoPaths"')

    for (const node of SEED_SKILLS_ARCHITECTURE.nodes) {
      expect(node.judgment.decision.trim().length).toBeGreaterThan(10)
      expect(node.judgment.rationale.trim().length).toBeGreaterThan(10)
      expect(node.judgment.tradeoffs.length).toBeGreaterThanOrEqual(1)
      expect(node.judgment.alternatives.length).toBeGreaterThanOrEqual(1)
      expect(node.judgment.revisitWhen.trim().length).toBeGreaterThan(10)
    }
  })

  it("stores a valid v2 content.architecture payload inside SQLite skill tile", () => {
    const db = new Database("data/portfolio.db", { readonly: true })
    const row = db
      .query<{ id: string; size: string; content: string }, [string]>(
        "SELECT id, size, content FROM tiles WHERE type = ? LIMIT 1"
      )
      .get("skill")
    db.close()

    expect(row).not.toBeNull()
    expect(row?.size).toBe("4x4")
    const parsedJson = JSON.parse(row!.content)
    const parsedTile = parseTileContent("skill", parsedJson)
    expect(parsedTile.ok).toBe(true)
    if (!parsedTile.ok) return
    expect(parsedTile.data.architecture?.version).toBe("2.0.0")
    expect(parsedTile.data.tags).toEqual(deriveTagsFromArchitecture(SEED_SKILLS_ARCHITECTURE))
  })

  it("rejects nodes missing architectural judgments, dangling edges, and unsafe URLs", () => {
    const noJudgment = structuredClone(SEED_SKILLS_ARCHITECTURE) as unknown as {
      nodes: Array<Record<string, unknown>>
    }
    delete noJudgment.nodes[0].judgment
    expect(validateSkillsArchitecture(noJudgment).ok).toBe(false)

    const broken = structuredClone(SEED_SKILLS_ARCHITECTURE)
    broken.edges.push({
      id: "broken-edge",
      from: "nonexistent-node",
      to: "public-shell",
      label: "bad",
      protocol: "HTTP",
      kind: "data-flow",
      direction: "unidirectional",
      evidenceStatus: "verified",
    })
    expect(validateSkillsArchitecture(broken).ok).toBe(false)

    const unsafeUrl = structuredClone(SEED_SKILLS_ARCHITECTURE)
    unsafeUrl.nodes[0].relatedRoute = "javascript:alert(1)"
    expect(validateSkillsArchitecture(unsafeUrl).ok).toBe(false)
  })

  it("computes rounded orthogonal SVG paths, terminal groups, text outline, and transitive trace", () => {
    const terminalGroups = deriveTerminalSkillGroups(SEED_SKILLS_ARCHITECTURE)
    const flatNames = terminalGroups.flatMap((g) => g.items)
    expect(flatNames).toContain("Next.js 16")
    expect(flatNames).toContain("Java")
    expect(flatNames).not.toContain("Docker")
    expect(flatNames).not.toContain("Go")

    const filtered = getFilteredGraph(SEED_SKILLS_ARCHITECTURE, {
      layer: "all",
      skillId: null,
      presetId: "data-fallback-path",
      tag: null,
      query: "",
    })
    expect(filtered.nodes.some((n) => n.id === "status-api")).toBe(true)
    expect(filtered.nodes.some((n) => n.id === "db-gateway")).toBe(true)
    expect(filtered.nodes.some((n) => n.id === "hexcore-webgl")).toBe(false)

    const layout = computeArchitectureLayout(
      SEED_SKILLS_ARCHITECTURE,
      filtered.nodes,
      filtered.edges
    )
    expect(layout.lanes.length).toBe(3)
    expect(layout.edges.every((e) => e.path.startsWith("M "))).toBe(true)
    // Verify orthogonal routing (no cubic C curves left)
    expect(layout.edges.every((e) => !e.path.includes(" C "))).toBe(true)

    const outline = buildTextOutline(
      SEED_SKILLS_ARCHITECTURE,
      filtered.nodes,
      filtered.edges
    )
    expect(outline.length).toBeGreaterThan(0)

    const trace = getTransitiveTrace(SEED_SKILLS_ARCHITECTURE.edges, "db-gateway")
    expect(trace.upstreamNodeIds.has("server-actions")).toBe(true)
    expect(trace.downstreamNodeIds.has("supabase-pg")).toBe(true)
    expect(trace.downstreamNodeIds.has("sqlite-wal")).toBe(true)
  })
})
