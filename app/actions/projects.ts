"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/auth/require-admin"
import { getTilesByType, updateTile, deleteTile, createTile } from "@/lib/db"
import type { Json } from "@/types/supabase"

export interface ProjectContent {
  name: string
  description: string
  tech_stack: string[]
  github_url: string
  live_url: string
  featured: boolean
}

export interface Project extends ProjectContent {
  id: string
  tileId: string
  isSubItem: boolean
  order_val: number
}

interface RawProjectItem {
  id?: string
  name?: string
  description?: string
  techStack?: string[]
  tech_stack?: string[]
  githubUrl?: string
  github_url?: string
  liveUrl?: string
  live_url?: string
  featured?: boolean
  year?: string
  category?: string
  notes?: string
}

interface RawProjectTileContent {
  name?: string
  description?: string
  techStack?: string[]
  tech_stack?: string[]
  githubUrl?: string
  github_url?: string
  liveUrl?: string
  live_url?: string
  featured?: boolean
  items?: RawProjectItem[]
}

function asProjectContent(raw: Json | null | undefined): RawProjectTileContent {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
  return raw as unknown as RawProjectTileContent
}

export async function getProjects(): Promise<Project[]> {
  const tiles = await getTilesByType("project")
  const results: Project[] = []

  for (const tile of tiles) {
    const content = asProjectContent(tile.content)
    if (Array.isArray(content.items) && content.items.length > 0) {
      content.items.forEach((item, idx) => {
        results.push({
          id: item.id || `${tile.id}::item::${idx}`,
          tileId: tile.id,
          isSubItem: true,
          name: item.name || "Untitled Project",
          description: item.description || "",
          tech_stack: item.techStack || item.tech_stack || [],
          github_url: item.githubUrl || item.github_url || "",
          live_url: item.liveUrl || item.live_url || "",
          featured: Boolean(item.featured),
          order_val: idx + 1,
        })
      })
    } else {
      results.push({
        id: tile.id,
        tileId: tile.id,
        isSubItem: false,
        name: content.name || "Untitled Project",
        description: content.description || "",
        tech_stack: content.tech_stack || content.techStack || [],
        github_url: content.github_url || content.githubUrl || "",
        live_url: content.live_url || content.liveUrl || "",
        featured: Boolean(content.featured),
        order_val: tile.order_val,
      })
    }
  }

  return results
}

function findItemMatch(
  items: RawProjectItem[],
  id: string,
  tileId: string
): number {
  const byId = items.findIndex((i) => i.id === id)
  if (byId !== -1) return byId
  const prefix = `${tileId}::item::`
  if (id.startsWith(prefix)) {
    const parsedIdx = Number(id.slice(prefix.length))
    if (Number.isInteger(parsedIdx) && parsedIdx >= 0 && parsedIdx < items.length) {
      return parsedIdx
    }
  }
  return -1
}

export async function updateProject(
  id: string,
  updates: Partial<ProjectContent> & { order_val?: number }
) {
  await requireAdmin()
  const tiles = await getTilesByType("project")
  const directTile = tiles.find((t) => t.id === id)

  if (directTile) {
    const existing = asProjectContent(directTile.content)
    const newContent: RawProjectTileContent = {
      ...existing,
      ...updates,
    }

    await updateTile(id, {
      content: newContent as unknown as Json,
      order_val: updates.order_val !== undefined ? updates.order_val : directTile.order_val,
    })
  } else {
    let updated = false
    for (const tile of tiles) {
      const content = asProjectContent(tile.content)
      if (!Array.isArray(content.items)) continue

      const matchIdx = findItemMatch(content.items, id, tile.id)
      if (matchIdx === -1) continue

      const updatedItems = content.items.map((item, idx) => {
        if (idx !== matchIdx) return item
        return {
          ...item,
          name: updates.name !== undefined ? updates.name : item.name,
          description: updates.description !== undefined ? updates.description : item.description,
          techStack:
            updates.tech_stack !== undefined
              ? updates.tech_stack
              : item.techStack || item.tech_stack,
          githubUrl:
            updates.github_url !== undefined
              ? updates.github_url
              : item.githubUrl || item.github_url,
          liveUrl:
            updates.live_url !== undefined
              ? updates.live_url
              : item.liveUrl || item.live_url,
          featured: updates.featured !== undefined ? updates.featured : item.featured,
        }
      })

      const lead = updatedItems[0]
      const nextContent: RawProjectTileContent = {
        ...content,
        ...(lead
          ? {
              name: lead.name ?? content.name,
              description: lead.description ?? content.description,
              tech_stack: lead.techStack ?? lead.tech_stack ?? content.tech_stack,
              github_url: lead.githubUrl ?? lead.github_url ?? content.github_url,
              live_url: lead.liveUrl ?? lead.live_url ?? content.live_url,
              featured: lead.featured ?? content.featured,
            }
          : {}),
        items: updatedItems,
      }

      await updateTile(tile.id, {
        content: nextContent as unknown as Json,
      })
      updated = true
      break
    }

    if (!updated) {
      throw new Error(`Project with id ${id} not found`)
    }
  }

  revalidatePath("/")
  revalidatePath("/admin/projects")
  revalidatePath("/admin/tiles")
  revalidatePath("/admin", "layout")
}

export async function deleteProject(id: string) {
  await requireAdmin()
  const tiles = await getTilesByType("project")
  const directTile = tiles.find((t) => t.id === id)

  if (directTile) {
    await deleteTile(id)
  } else {
    let deleted = false
    for (const tile of tiles) {
      const content = asProjectContent(tile.content)
      if (!Array.isArray(content.items)) continue

      const matchIdx = findItemMatch(content.items, id, tile.id)
      if (matchIdx === -1) continue

      const remainingItems = content.items.filter((_, idx) => idx !== matchIdx)
      const lead = remainingItems[0]
      const nextContent: RawProjectTileContent = {
        ...content,
        ...(lead
          ? {
              name: lead.name ?? content.name,
              description: lead.description ?? content.description,
              tech_stack: lead.techStack ?? lead.tech_stack ?? content.tech_stack,
              github_url: lead.githubUrl ?? lead.github_url ?? content.github_url,
              live_url: lead.liveUrl ?? lead.live_url ?? content.live_url,
              featured: lead.featured ?? content.featured,
            }
          : {}),
        items: remainingItems,
      }

      await updateTile(tile.id, {
        content: nextContent as unknown as Json,
      })
      deleted = true
      break
    }

    if (!deleted) {
      throw new Error(`Project with id ${id} not found`)
    }
  }

  revalidatePath("/")
  revalidatePath("/admin/projects")
  revalidatePath("/admin/tiles")
  revalidatePath("/admin", "layout")
}

export async function createProject(project: ProjectContent & { order_val?: number }) {
  await requireAdmin()
  const tiles = await getTilesByType("project")
  const mainProjectTile = tiles.find((t) => {
    const c = asProjectContent(t.content)
    return Array.isArray(c.items)
  })

  if (mainProjectTile) {
    const content = asProjectContent(mainProjectTile.content)
    const newItem: RawProjectItem = {
      id: "project-" + Date.now().toString(36),
      name: project.name,
      description: project.description,
      techStack: project.tech_stack,
      githubUrl: project.github_url,
      liveUrl: project.live_url,
      featured: project.featured,
      year: new Date().getFullYear().toString(),
      category: "Web Application",
    }
    const updatedItems = [...(content.items || []), newItem]

    await updateTile(mainProjectTile.id, {
      content: {
        ...content,
        items: updatedItems,
      } as unknown as Json,
    })
  } else {
    const content: RawProjectTileContent = {
      name: project.name,
      description: project.description,
      tech_stack: project.tech_stack,
      github_url: project.github_url,
      live_url: project.live_url,
      featured: project.featured,
    }

    await createTile({
      type: "project",
      size: "4x3",
      content: content as unknown as Json,
      order_val: project.order_val || 0,
    })
  }

  revalidatePath("/")
  revalidatePath("/admin/projects")
  revalidatePath("/admin/tiles")
  revalidatePath("/admin", "layout")
}
