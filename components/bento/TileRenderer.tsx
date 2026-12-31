"use client"

import * as React from "react"
import { HeroTile } from "@/components/bento/tiles/HeroTile"
import { ProjectTile } from "@/components/bento/tiles/ProjectTile"
import { ExperienceTile } from "@/components/bento/tiles/ExperienceTile"
import { EducationTile } from "@/components/bento/tiles/EducationTile"
import { AwardTile } from "@/components/bento/tiles/AwardTile"
import { StatTile } from "@/components/bento/tiles/StatTile"
import { SkillsTile } from "@/components/bento/tiles/SkillsTile"
import { ContactTile } from "@/components/bento/tiles/ContactTile"
import { Hero3DTile } from "@/components/bento/tiles/Hero3DTile"
import { TerminalTile } from "@/components/bento/tiles/TerminalTile"
import { EasterEggTile } from "@/components/bento/tiles/EasterEggTile"
import { TileError } from "@/components/bento/TileError"
import { Database } from "@/types/supabase"
import { parseTileContent } from "@/lib/tiles/schemas"
import { deriveTerminalSkillGroups } from "@/lib/skills/architecture-graph"
import { resolveProjectSlug } from "@/lib/content/utils"
import type { PublicSystemStatus } from "@/types/system-status"

type Tile = Database["public"]["Tables"]["tiles"]["Row"]

interface TileRendererProps {
  tile: Tile
  index?: number
  isDragging?: boolean
  sortableProps?: Record<string, unknown>
  allTiles?: Tile[]
  systemStatus?: PublicSystemStatus
}

/**
 * Pure router: turns a raw tile row into a typed tile component.
 *
 * Content is parsed through `lib/tiles/schemas` so every tile receives a
 * correctly-typed payload (or, on a malformed row, a `<TileError>` fallback
 * that keeps the grid intact instead of rendering `undefined` fields). Each
 * tile type lives in its own component under `components/bento/tiles/`.
 */
export function TileRenderer({ tile, index = 0, isDragging, sortableProps, allTiles, systemStatus }: TileRendererProps) {

  const common = {
    id: tile.id,
    size: tile.size,
    index,
    isDragging,
    sortableProps,
  }

  switch (tile.type) {
    case "hero": {
      const parsed = parseTileContent("hero", tile.content)
      if (!parsed.ok) return <TileError id={tile.id} size={tile.size} index={index} type="hero" message={parsed.error} />
      return <HeroTile key={tile.id} {...common} content={parsed.data} />
    }
    case "3d":
      return <Hero3DTile key={tile.id} {...common} />
    case "project": {
      const parsed = parseTileContent("project", tile.content)
      if (!parsed.ok) return <TileError id={tile.id} size={tile.size} index={index} type="project" message={parsed.error} />
      return <ProjectTile key={tile.id} {...common} content={parsed.data} deepDive={tile.deep_dive} />
    }
    case "experience": {
      const parsed = parseTileContent("experience", tile.content)
      if (!parsed.ok) return <TileError id={tile.id} size={tile.size} index={index} type="experience" message={parsed.error} />
      return <ExperienceTile key={tile.id} {...common} content={parsed.data} deepDive={tile.deep_dive} />
    }
    case "education": {
      const parsed = parseTileContent("education", tile.content)
      if (!parsed.ok) return <TileError id={tile.id} size={tile.size} index={index} type="education" message={parsed.error} />
      return <EducationTile key={tile.id} {...common} content={parsed.data} deepDive={tile.deep_dive} />
    }
    case "award": {
      const parsed = parseTileContent("award", tile.content)
      if (!parsed.ok) return <TileError id={tile.id} size={tile.size} index={index} type="award" message={parsed.error} />
      return <AwardTile key={tile.id} {...common} content={parsed.data} />
    }
    case "stat": {
      const parsed = parseTileContent("stat", tile.content)
      if (!parsed.ok) return <TileError id={tile.id} size={tile.size} index={index} type="stat" message={parsed.error} />
      return <StatTile key={tile.id} {...common} content={parsed.data} deepDive={tile.deep_dive} />
    }
    case "skill": {
      const parsed = parseTileContent("skill", tile.content)
      if (!parsed.ok) return <TileError id={tile.id} size={tile.size} index={index} type="skill" message={parsed.error} />
      return <SkillsTile key={tile.id} {...common} content={parsed.data} systemStatus={systemStatus} />
    }
    case "contact": {
      const parsed = parseTileContent("contact", tile.content)
      if (!parsed.ok) return <TileError id={tile.id} size={tile.size} index={index} type="contact" message={parsed.error} />
      return <ContactTile key={tile.id} {...common} content={parsed.data} deepDive={tile.deep_dive} />
    }
    case "terminal": {
      const heroTile = allTiles?.find(t => t.type === "hero")
      const parsedHero = heroTile ? parseTileContent("hero", heroTile.content) : null
      const bio = parsedHero?.ok ? parsedHero.data.description : undefined

      const skillTile = allTiles?.find(t => t.type === "skill")
      const parsedSkill = skillTile ? parseTileContent("skill", skillTile.content) : null
      const skillsTags = parsedSkill?.ok ? parsedSkill.data.tags : undefined
      const skillGroups =
        parsedSkill?.ok && parsedSkill.data.architecture
          ? deriveTerminalSkillGroups(parsedSkill.data.architecture)
          : undefined

      const projectTiles = allTiles?.filter(t => t.type === "project") ?? []
      const projects = projectTiles.flatMap(p => {
        const parsed = parseTileContent("project", p.content)
        if (!parsed.ok) return []
        const rawContent = (p.content || {}) as Record<string, unknown>
        const items = Array.isArray(rawContent.items) ? rawContent.items : []
        if (items.length > 0) {
          return items
            .map((it: unknown) => {
              if (!it || typeof it !== "object") return null
              const record = it as Record<string, unknown>
              if (typeof record.name !== "string") return null
              return {
                name: record.name,
                slug: resolveProjectSlug(typeof record.id === "string" ? record.id : record.name),
                description: typeof record.description === "string" ? record.description : "",
              }
            })
            .filter((x): x is { name: string; slug: string; description: string } => x !== null)
        }
        return [
          {
            name: parsed.data.name,
            slug: resolveProjectSlug(parsed.data.name),
            description: parsed.data.description,
          },
        ]
      })

      return <TerminalTile key={tile.id} {...common} bio={bio} skillsTags={skillsTags} skillGroups={skillGroups} projects={projects} />
    }
    case "easter_egg":
      return <EasterEggTile key={tile.id} index={index} isDragging={isDragging} sortableProps={sortableProps} />
    case "config":
      // Config rows are non-display metadata; never rendered on the grid.
      return null
    default:
      // Unknown tile type — render nothing rather than crash the grid.
      return null
  }
}
