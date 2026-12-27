"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/auth/require-admin"
import { getTilesByType, updateTile, createTile } from "@/lib/db"
import { type VaultConfig, getDefaultVaultConfig } from "@/lib/cv/documents"
import type { Json } from "@/types/supabase"

export async function getVaultConfigAction(): Promise<VaultConfig> {
  try {
    const tiles = await getTilesByType("config")
    if (tiles.length === 0) {
      return getDefaultVaultConfig()
    }

    const content = (tiles[0].content || {}) as Record<string, unknown>
    const vaultConfig = content.vault as VaultConfig | undefined

    if (vaultConfig && Array.isArray(vaultConfig.folders) && vaultConfig.folders.length > 0) {
      return vaultConfig
    }

    return getDefaultVaultConfig()
  } catch (err) {
    console.error("Error fetching vault configuration:", err)
    return getDefaultVaultConfig()
  }
}

export async function saveVaultConfigAction(
  config: VaultConfig
): Promise<{ success: boolean; message?: string }> {
  try {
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
          vault: config as unknown as Json,
        } as Json,
      })
    } else {
      await createTile({
        type: "config",
        size: "0x0",
        is_hidden: true,
        content: { vault: config as unknown as Json } as Json,
      })
    }

    revalidatePath("/cv")
    revalidatePath("/admin", "layout")
    revalidatePath("/admin/vault")
    return { success: true }
  } catch (err) {
    console.error("Error saving vault configuration:", err)
    return { success: false, message: (err as Error).message }
  }
}

export async function resetVaultConfigAction(): Promise<{ success: boolean; message?: string }> {
  try {
    const defaultConfig = getDefaultVaultConfig()
    return await saveVaultConfigAction(defaultConfig)
  } catch (err) {
    console.error("Error resetting vault config:", err)
    return { success: false, message: (err as Error).message }
  }
}
