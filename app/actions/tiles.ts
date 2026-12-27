"use server"

import { revalidatePath } from "next/cache"
import { Database } from "@/types/supabase"
import { requireAdmin } from "@/lib/auth/require-admin"
import {
  getTiles as getTilesFromDb,
  updateTile as updateTileInDb,
  updateTiles as updateTilesInDb,
  deleteTile as deleteTileFromDb,
  createTile as createTileInDb
} from "@/lib/db"

export async function getTiles() {
  return getTilesFromDb()
}

export async function updateTile(id: string, updates: Partial<Database['public']['Tables']['tiles']['Update']>) {
  await requireAdmin()
  await updateTileInDb(id, updates)
  revalidatePath("/")
  revalidatePath("/admin", "layout")
  revalidatePath("/admin/tiles")
}

export async function updateTiles(tiles: Database['public']['Tables']['tiles']['Row'][]) {
  await requireAdmin()
  try {
    await updateTilesInDb(tiles)
    revalidatePath("/")
    revalidatePath("/admin", "layout")
    revalidatePath("/admin/tiles")
  } catch (e) {
    console.error("Server Action updateTiles failed:", e)
    throw e
  }
}

export async function deleteTile(id: string) {
  await requireAdmin()
  await deleteTileFromDb(id)
  revalidatePath("/")
  revalidatePath("/admin", "layout")
  revalidatePath("/admin/tiles")
}

export async function createTile(tile: Database['public']['Tables']['tiles']['Insert']) {
  await requireAdmin()
  await createTileInDb(tile)
  revalidatePath("/")
  revalidatePath("/admin", "layout")
  revalidatePath("/admin/tiles")
}
