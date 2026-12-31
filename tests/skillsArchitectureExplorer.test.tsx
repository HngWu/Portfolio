import { describe, it, expect, mock } from "bun:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { SEED_SKILLS_ARCHITECTURE } from "@/lib/skills/seed-architecture-data"
import { useSkillsMapStore } from "@/store/useSkillsMapStore"

mock.module("next/navigation", () => ({
  usePathname: () => "/skills",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
  }),
}))

import { ArchitectureExplorer } from "@/components/skills/architecture/ArchitectureExplorer"
import { ArchitectureInspector } from "@/components/skills/architecture/ArchitectureInspector"
import { ExperienceStackDrawer } from "@/components/skills/architecture/ExperienceStackDrawer"
import { ArchitectureTextView } from "@/components/skills/architecture/ArchitectureTextView"
import { buildTextOutline } from "@/lib/skills/architecture-graph"

describe("Full-Screen Figma-Style ArchitectureExplorer", () => {
  it("renders full-screen Figma shell (top bar, layers rail, dot-grid canvas, frames, tool dock, inspector)", () => {
    useSkillsMapStore.setState({ selectedNodeId: null, selectedEdgeId: null, isRailOpen: true, isInspectorOpen: true })
    const html = renderToStaticMarkup(
      React.createElement(ArchitectureExplorer, { dataset: SEED_SKILLS_ARCHITECTURE })
    )

    expect(html).toContain("Architecture Workspace Header")
    expect(html).toContain("Architecture Viewpoints")
    expect(html).toContain("Mobile Architecture Viewpoints")
    expect(html).toContain("Architecture Layers and Skills")
    expect(html).toContain("Full-Screen Architecture Canvas")
    expect(html).toContain("Canvas Tool Dock")
    expect(html).toContain("Architectural Judgments Inspector")
    expect(html).toContain("Client Layer")
    expect(html).toContain("Application Layer")
    expect(html).toContain("Data &amp; External Layer")
    expect(html).toContain("Canvas minimap")
    expect(html).toContain("@container/canvas")
    expect(html).toContain("@[760px]/canvas:block")
    // Version badge removed from top-left header
    expect(html).not.toContain("v2.0.0")
    // Confirm source files / repoPaths are NEVER shown anywhere in UI
    expect(html).not.toContain("Source Files")
    expect(html).not.toContain("components/bento/BentoTile.tsx")
  })

  it("displays rich Architectural Judgments (Decision, Rationale, Trade-offs, Alternatives, Revisit) and zero source files", () => {
    const html = renderToStaticMarkup(
      React.createElement(ArchitectureInspector, {
        dataset: SEED_SKILLS_ARCHITECTURE,
        selectedNodeId: "db-gateway",
        selectedEdgeId: null,
        traceMode: "neighbors",
        isOpen: true,
        isDeep: false,
        onClose: () => {},
        onSelectNode: () => {},
        onSelectSkill: () => {},
        onSetTraceMode: () => {},
      })
    )

    expect(html).toContain("DB Gateway &amp; Session Auth")
    expect(html).toContain("Decision")
    expect(html).toContain("Why This Choice")
    expect(html).toContain("Trade-offs Accepted")
    expect(html).toContain("Alternatives Rejected")
    expect(html).toContain("When to Revisit")
    expect(html).not.toContain("Source Files")
    expect(html).not.toContain("lib/db/circuit-breaker.ts")
  })

  it("displays edge boundary judgments and failure behavior when clicking an edge", () => {
    const html = renderToStaticMarkup(
      React.createElement(ArchitectureInspector, {
        dataset: SEED_SKILLS_ARCHITECTURE,
        selectedNodeId: null,
        selectedEdgeId: "e-gateway-sqlite",
        traceMode: "neighbors",
        isOpen: true,
        isDeep: true,
        onClose: () => {},
        onSelectNode: () => {},
        onSelectSkill: () => {},
        onSetTraceMode: () => {},
      })
    )
    expect(html).toContain("Why This Boundary")
    expect(html).toContain("Failure Behavior")
    expect(html).toContain("SQLite WAL")
  })

  it("renders ExperienceStackDrawer as a slide-over dialog with verified links and unlinked flags", () => {
    const html = renderToStaticMarkup(
      React.createElement(ExperienceStackDrawer, {
        items: SEED_SKILLS_ARCHITECTURE.additionalExperienceStack,
        isOpen: true,
        onClose: () => {},
      })
    )
    expect(html).toContain('role="dialog"')
    expect(html).toContain("Spring Boot")
    expect(html).toContain("TriviaDuel")
    expect(html).toContain("unlinked")
  })

  it("renders accessible ArchitectureTextView with decisions and trade-offs (no source files)", () => {
    const rows = buildTextOutline(
      SEED_SKILLS_ARCHITECTURE,
      SEED_SKILLS_ARCHITECTURE.nodes,
      SEED_SKILLS_ARCHITECTURE.edges
    )
    const html = renderToStaticMarkup(
      React.createElement(ArchitectureTextView, {
        rows,
        selectedNodeId: "skills-canvas",
        onSelectNode: () => {},
      })
    )
    expect(html).toContain("<table")
    expect(html).toContain("md:hidden")
    expect(html).toContain("Architectural Decision")
    expect(html).toContain("Key Trade-off")
    expect(html).not.toContain("lib/db/index.ts")
  })
})
