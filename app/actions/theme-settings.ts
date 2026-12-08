"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { validateSession } from "@/lib/auth/session"
import { createTile, getTilesByType, updateTile } from "@/lib/db"
import type { ThemeId, ViewMode } from "@/store/useThemeStore"

export type ThemeDefaults = Record<ViewMode, ThemeId>

const VALID_THEMES: ThemeId[] = ["legacy", "emerald", "frozen"]

export async function getThemeDefaults(): Promise<ThemeDefaults> {
  const tiles = await getTilesByType("config")
  const content = (tiles[0]?.content ?? {}) as Record<string, unknown>
  const value = content.modeThemeDefaults as Partial<ThemeDefaults> | undefined
  return {
    quick: VALID_THEMES.includes(value?.quick as ThemeId) ? value!.quick! : "legacy",
    deep: VALID_THEMES.includes(value?.deep as ThemeId) ? value!.deep! : "legacy",
  }
}

export async function setThemeDefault(mode: ViewMode, theme: ThemeId): Promise<void> {
  const cookieStore = await cookies()
  const token = cookieStore.get("admin_session")?.value
  if (!token) throw new Error("Unauthorized")
  const session = await validateSession(token)
  if (!session.valid) throw new Error("Unauthorized")
  if (!["quick", "deep"].includes(mode) || !VALID_THEMES.includes(theme)) {
    throw new Error("Invalid theme default")
  }

  const tiles = await getTilesByType("config")
  const existing = tiles[0]
  if (existing) {
    const content = (existing.content ?? {}) as Record<string, unknown>
    const oldDefaults = (content.modeThemeDefaults ?? {}) as Partial<ThemeDefaults>
    await updateTile(existing.id, {
      content: { ...content, modeThemeDefaults: { ...oldDefaults, [mode]: theme } } as never,
    })
  } else {
    await createTile({
      type: "config",
      size: "0x0",
      is_hidden: true,
      content: { modeThemeDefaults: { [mode]: theme } } as never,
    })
  }

  revalidatePath("/")
  revalidatePath("/admin/config")
}
