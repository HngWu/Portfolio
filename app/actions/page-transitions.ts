"use server"

import { cache } from "react"
import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/auth/require-admin"
import { getTilesByType, updateTile, createTile } from "@/lib/db"
import { DEFAULT_PAGE_TRANSITIONS, type PageTransitionRule } from "@/types/transitions"
import type { Json } from "@/types/supabase"

const CONFIG_KEY = "page_transitions"

export const getPageTransitions = cache(async function getPageTransitions(): Promise<PageTransitionRule[]> {
  try {
    const tiles = await getTilesByType("config")
    if (tiles.length === 0) {
      return DEFAULT_PAGE_TRANSITIONS
    }

    const content = (tiles[0].content || {}) as Record<string, unknown>
    const rules = content[CONFIG_KEY] as PageTransitionRule[] | undefined

    if (!rules || !Array.isArray(rules) || rules.length === 0) {
      return DEFAULT_PAGE_TRANSITIONS
    }

    return rules
  } catch {
    return DEFAULT_PAGE_TRANSITIONS
  }
})

export async function savePageTransitions(rules: PageTransitionRule[]) {
  await requireAdmin()
  const tiles = await getTilesByType("config")
  const existing = tiles[0]

  if (existing) {
    const existingContent =
      existing.content && typeof existing.content === "object" && !Array.isArray(existing.content)
        ? (existing.content as Record<string, Json | undefined>)
        : {}
    await updateTile(existing.id, {
      content: {
        ...existingContent,
        [CONFIG_KEY]: rules as unknown as Json,
      } as Json,
    })
  } else {
    await createTile({
      type: "config",
      size: "0x0",
      is_hidden: true,
      content: { [CONFIG_KEY]: rules as unknown as Json } as Json,
    })
  }

  revalidatePath("/")
  revalidatePath("/admin", "layout")
  revalidatePath("/admin/transitions")
  return { success: true }
}

export async function resetPageTransitionsToDefaults() {
  return savePageTransitions(DEFAULT_PAGE_TRANSITIONS)
}
