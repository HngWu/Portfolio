"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/auth/require-admin"
import { getTilesByType, updateTile, createTile } from "@/lib/db"
import type { Json } from "@/types/supabase"

export interface ConfigItem {
  key: string
  value: unknown
}

export async function getConfig(): Promise<ConfigItem[]> {
  const tiles = await getTilesByType("config")
  if (tiles.length === 0) {
    return []
  }

  const content = (tiles[0].content || {}) as Record<string, unknown>
  return Object.entries(content).map(([key, value]) => ({ key, value }))
}

export async function updateConfig(key: string, value: unknown) {
  await requireAdmin()
  const tiles = await getTilesByType("config")
  const existing = tiles[0]

  if (existing) {
    const newContent = {
      ...((existing.content && typeof existing.content === "object" && !Array.isArray(existing.content)
        ? existing.content
        : {}) as Record<string, Json | undefined>),
      [key]: value as Json | undefined,
    }
    await updateTile(existing.id, { content: newContent as Json })
  } else {
    await createTile({
      type: "config",
      size: "0x0",
      is_hidden: true,
      content: { [key]: value as Json | undefined } as Json,
    })
  }

  revalidatePath("/")
  revalidatePath("/admin", "layout")
  revalidatePath("/admin/config")
}
