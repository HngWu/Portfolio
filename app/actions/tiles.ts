"use server"

import { revalidatePath } from "next/cache"
import { Database, type Json } from "@/types/supabase"
import { requireAdmin } from "@/lib/auth/require-admin"
import {
  deriveTagsFromArchitecture,
  validateSkillsArchitecture,
} from "@/lib/skills/validate-architecture"
import {
  getTiles as getTilesFromDb,
  updateTile as updateTileInDb,
  updateTiles as updateTilesInDb,
  deleteTile as deleteTileFromDb,
  createTile as createTileInDb
} from "@/lib/db"

function sanitizeSkillTileContent(type: string | undefined, content: Json | undefined): Json | undefined {
  if (type !== "skill" || !content || typeof content !== "object" || Array.isArray(content)) {
    return content
  }
  const record = content as Record<string, Json | undefined>
  if (record.architecture === undefined || record.architecture === null) {
    return content
  }
  const validated = validateSkillsArchitecture(record.architecture)
  if (!validated.ok) {
    throw new Error(`Invalid skill architecture payload: ${validated.error}`)
  }
  const derivedTags = deriveTagsFromArchitecture(validated.data)
  return {
    ...record,
    tags: derivedTags,
    architecture: validated.data as unknown as Json,
  } as Json
}

function revalidateTilePaths() {
  revalidatePath("/")
  revalidatePath("/skills")
  revalidatePath("/admin", "layout")
  revalidatePath("/admin/tiles")
}

export async function getTiles() {
  return getTilesFromDb()
}

export async function updateTile(id: string, updates: Partial<Database['public']['Tables']['tiles']['Update']>) {
  await requireAdmin()
  const sanitizedUpdates = {
    ...updates,
    ...(updates.content !== undefined
      ? { content: sanitizeSkillTileContent(updates.type, updates.content) }
      : {}),
  }
  await updateTileInDb(id, sanitizedUpdates)
  revalidateTilePaths()
}

export async function updateTiles(tiles: Database['public']['Tables']['tiles']['Row'][]) {
  await requireAdmin()
  try {
    const sanitized = tiles.map((tile) => ({
      ...tile,
      content: sanitizeSkillTileContent(tile.type, tile.content) ?? tile.content,
    }))
    await updateTilesInDb(sanitized)
    revalidateTilePaths()
  } catch (e) {
    console.error("Server Action updateTiles failed:", e)
    throw e
  }
}

export async function deleteTile(id: string) {
  await requireAdmin()
  await deleteTileFromDb(id)
  revalidateTilePaths()
}

export async function createTile(tile: Database['public']['Tables']['tiles']['Insert']) {
  await requireAdmin()
  const sanitizedTile = {
    ...tile,
    ...(tile.content !== undefined
      ? { content: sanitizeSkillTileContent(tile.type, tile.content) }
      : {}),
  }
  await createTileInDb(sanitizedTile)
  revalidateTilePaths()
}
