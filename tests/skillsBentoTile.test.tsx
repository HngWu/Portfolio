import { describe, it, expect, mock } from "bun:test"
// @ts-expect-error - bun:sqlite is runtime-provided by Bun
import { Database } from "bun:sqlite"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { SEED_SKILLS_ARCHITECTURE } from "@/lib/skills/seed-architecture-data"
import type { PublicSystemStatus } from "@/types/system-status"

mock.module("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
  }),
}))

let lastBentoTileProps: Record<string, unknown> | null = null
mock.module("@/components/bento/BentoTile", () => ({
  BentoTile: (props: Record<string, unknown>) => {
    lastBentoTileProps = props
    return React.createElement(
      "div",
      {
        "data-testid": "bento-tile",
        "data-id": props.id,
        "data-size": props.size,
        className: props.className as string,
      },
      props.children as React.ReactNode,
      props.deepContent as React.ReactNode
    )
  },
}))

import { SystemStatusPanel } from "@/components/bento/tiles/skills/SystemStatusPanel"
import { SkillsTile } from "@/components/bento/tiles/SkillsTile"

const SAMPLE_STATUS: PublicSystemStatus = {
  overall: "operational",
  activeProvider: "supabase",
  circuitState: "CLOSED",
  services: [
    { id: "supabase", label: "Supabase PG", status: "operational", detail: "Primary", latencyMs: 38 },
    { id: "github", label: "GitHub API", status: "idle", detail: "On-demand cache", latencyMs: null },
  ],
  deploy: {
    sha: "3d5e8ea",
    timestamp: "2026-12-31T05:55:13.000Z",
    isProductionDeploy: false,
    label: "Last build",
  },
  searchIndexCount: 19,
  checkedAt: "2026-12-31T07:30:00.000Z",
}

describe("Skills Bento Tile Database Sizing", () => {
  it("has size 4x4 configured in the database for the skill tile", () => {
    const db = new Database("data/portfolio.db", { readonly: true })
    const tile = db
      .query<{ size: string }, [string]>("SELECT size FROM tiles WHERE type = ? LIMIT 1")
      .get("skill")
    db.close()

    expect(tile).not.toBeNull()
    expect(tile?.size).toBe("4x4")
  })
})

describe("SystemStatusPanel", () => {
  it("renders real service readouts, honest build label, local search latency, and zero canvas/blur bloat", () => {
    const html = renderToStaticMarkup(
      React.createElement(SystemStatusPanel, {
        status: SAMPLE_STATUS,
        isDeep: false,
        isRefreshing: false,
        cooldownActive: false,
        onRefresh: () => {},
        nodeCount: 22,
        skillCount: 22,
      })
    )

    expect(html).toContain("System Status")
    expect(html).toContain("Operational")
    expect(html).toContain("Supabase PG")
    expect(html).toContain("38ms")
    expect(html).not.toContain("SQLite WAL")
    expect(html).toContain("GitHub API")
    expect(html).toContain("Search Latency")
    expect(html).toContain("Local · 19 items")
    expect(html).toContain("Last build")
    expect(html).toContain("3d5e8ea")
    expect(html).toContain("Re-check system status")
    expect(html).toContain("Architecture Map")
    expect(html).toContain("View Architecture Map")
    // Desktop scrollable stats region + pointer-events override inside BentoTile
    expect(html).toContain('data-testid="system-status-scroll"')
    expect(html).toContain("md:overflow-y-auto")
    expect(html).toContain("md:pointer-events-auto")
    expect(html).toContain("custom-scrollbar")
    // Desktop-only hover/focus reveal animation while keeping mobile label visible
    expect(html).toContain("md:opacity-0")
    expect(html).toContain("md:group-hover:opacity-100")
    expect(html).toContain("md:group-focus-within:opacity-100")
    expect(html).toContain("md:hidden")
    expect(html).toContain("hidden md:inline")
    // Zero nested backdrop-filter or GPU canvas inside GlassCard
    expect(html).not.toContain("backdrop-blur")
    expect(html).not.toContain("<canvas")
    // Zero fake uptime marketing numbers
    expect(html).not.toContain("99.9")
  })

  it("shows only SQLite WAL when sqlite is the active database", () => {
    const sqliteStatus: PublicSystemStatus = {
      ...SAMPLE_STATUS,
      activeProvider: "sqlite",
      services: [
        { id: "sqlite", label: "SQLite WAL", status: "operational", detail: "Primary", latencyMs: 0.4 },
        { id: "github", label: "GitHub API", status: "idle", detail: "On-demand cache", latencyMs: null },
      ],
    }

    const html = renderToStaticMarkup(
      React.createElement(SystemStatusPanel, {
        status: sqliteStatus,
        isDeep: false,
        isRefreshing: false,
        cooldownActive: false,
        onRefresh: () => {},
      })
    )

    expect(html).toContain("SQLite WAL")
    expect(html).toContain("0.4ms")
    expect(html).not.toContain("Supabase PG")
  })
})

describe("SkillsTile System Status Integration", () => {
  it("preserves 4x4 sizing, compact padding, and deep-dive parity props", () => {
    lastBentoTileProps = null
    const html = renderToStaticMarkup(
      React.createElement(SkillsTile, {
        id: "skills-test",
        size: "4x4",
        content: {
          tags: ["Next.js 16", "TypeScript", "Supabase"],
          architecture: SEED_SKILLS_ARCHITECTURE,
        },
        systemStatus: SAMPLE_STATUS,
      })
    )

    const captured = lastBentoTileProps as Record<string, unknown> | null
    expect(captured?.size).toBe("4x4")
    expect(captured?.className).toBe("p-4 sm:p-5 md:p-5")
    expect(captured?.href).toBe("/skills")
    expect(captured?.canDeepDive).toBe(true)
    expect(captured?.canMorph).toBe(false)
    expect(captured?.canExpand).toBe(false)
    expect(captured?.showMobileDetailsHint).toBe(false)
    expect(html).toContain("CB:CLOSED")
    expect(html).toContain("supabase")
  })
})
