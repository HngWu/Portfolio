import {
  getDb,
  getTilesDb,
  getDetailedItemsDb,
  setSystemSettingDb,
  getSystemSettingDb,
} from './index'
import {
  getSupabaseClient,
  testSupabaseConnection,
  getTilesSupabase,
  getDetailedItemsSupabase
} from './supabase'

import type { SyncSummary, SyncResult, SyncStatus } from './types'
export type { SyncSummary, SyncResult, SyncStatus }

/**
 * Returns the recorded timestamp and direction of the last successful sync.
 */
export function getLastSyncStatus(): SyncStatus {
  const lastSyncTimestamp = getSystemSettingDb('last_sync_timestamp') || null
  const lastSyncDirection = (getSystemSettingDb('last_sync_direction') as 'push' | 'pull') || null
  return { lastSyncTimestamp, lastSyncDirection }
}

/**
 * Pushes local SQLite records (tiles and detailed_items) to Supabase.
 * Uses upsert on remote tables and prunes any remote rows that do not exist locally.
 */
export async function pushSqliteToSupabase(options?: { allowEmpty?: boolean }): Promise<SyncResult> {
  const test = await testSupabaseConnection(true)
  if (!test.ok) {
    return {
      success: false,
      error: `Cannot connect to Supabase: ${test.error || 'Connection failed'}`
    }
  }

  try {
    const client = getSupabaseClient()
    const localTiles = getTilesDb()
    const localDetailed = getDetailedItemsDb()

    // Safety guard: prevent accidentally wiping remote Supabase when local DB is empty
    if (localTiles.length === 0 && !options?.allowEmpty) {
      return {
        success: false,
        error: 'Local SQLite database has 0 tiles. Push aborted to safeguard remote Supabase data.'
      }
    }

    // 1. Format and upsert tiles to Supabase
    if (localTiles.length > 0) {
      const formattedTiles = localTiles.map(t => ({
        id: t.id,
        type: t.type,
        size: t.size,
        col_start: t.col_start ?? null,
        row_start: t.row_start ?? null,
        order_val: t.order_val,
        order_val_mobile: t.order_val_mobile,
        is_hidden: Boolean(t.is_hidden),
        is_active: Boolean(t.is_active),
        content: typeof t.content === 'string' ? JSON.parse(t.content || '{}') : t.content,
        deep_dive: typeof t.deep_dive === 'string' ? JSON.parse(t.deep_dive || '{}') : t.deep_dive,
        created_at: t.created_at,
        updated_at: t.updated_at
      }))

      const { error: upsertTilesErr } = await client
        .from('tiles')
        .upsert(formattedTiles as never)
      if (upsertTilesErr) {
        throw new Error(`Failed to upsert tiles into Supabase: ${upsertTilesErr.message}`)
      }
    }

    // 2. Format and upsert detailed_items to Supabase
    if (localDetailed.length > 0) {
      const formattedDetailed = localDetailed.map(item => ({
        id: item.id,
        type: item.type,
        title: item.title,
        subtitle: item.subtitle ?? null,
        date_range: item.date_range ?? null,
        content: typeof item.content === 'string' ? JSON.parse(item.content || '{}') : item.content,
        deep_dive: typeof item.deep_dive === 'string' ? JSON.parse(item.deep_dive || '{}') : item.deep_dive,
        order_val: item.order_val,
        created_at: item.created_at,
        updated_at: item.updated_at
      }))

      const { error: upsertDetailedErr } = await client
        .from('detailed_items')
        .upsert(formattedDetailed as never)
      if (upsertDetailedErr) {
        throw new Error(`Failed to upsert detailed items into Supabase: ${upsertDetailedErr.message}`)
      }
    }

    // 3. Mirror prune: remove any rows from Supabase that were deleted locally
    const { data: remoteTiles, error: remoteTilesErr } = await client.from('tiles').select('id')
    if (remoteTilesErr) {
      throw new Error(`Failed to fetch remote tiles for pruning: ${remoteTilesErr.message}`)
    }
    const remoteTilesList = (remoteTiles as Array<{ id: string }>) || []
    const localTileIdSet = new Set(localTiles.map(t => t.id))
    const tilesToDelete = remoteTilesList.filter(r => !localTileIdSet.has(r.id)).map(r => r.id)
    if (tilesToDelete.length > 0) {
      const { error: deleteTilesErr } = await client.from('tiles').delete().in('id', tilesToDelete)
      if (deleteTilesErr) {
        throw new Error(`Failed to prune removed tiles from Supabase: ${deleteTilesErr.message}`)
      }
    }

    const { data: remoteDetailed, error: remoteDetailedErr } = await client
      .from('detailed_items')
      .select('id')
    if (remoteDetailedErr) {
      throw new Error(`Failed to fetch remote detailed items for pruning: ${remoteDetailedErr.message}`)
    }
    const remoteDetailedList = (remoteDetailed as Array<{ id: string }>) || []
    const localDetailedIdSet = new Set(localDetailed.map(i => i.id))
    const detailedToDelete = remoteDetailedList.filter(r => !localDetailedIdSet.has(r.id)).map(r => r.id)
    if (detailedToDelete.length > 0) {
      const { error: deleteDetailedErr } = await client
        .from('detailed_items')
        .delete()
        .in('id', detailedToDelete)
      if (deleteDetailedErr) {
        throw new Error(`Failed to prune removed detailed items from Supabase: ${deleteDetailedErr.message}`)
      }
    }

    // 4. Save metadata
    const timestamp = new Date().toISOString()
    setSystemSettingDb('last_sync_timestamp', timestamp)
    setSystemSettingDb('last_sync_direction', 'push')

    return {
      success: true,
      summary: {
        direction: 'push',
        tilesCount: localTiles.length,
        detailedItemsCount: localDetailed.length,
        timestamp
      }
    }
  } catch (err) {
    console.error('[Sync] Error pushing SQLite to Supabase:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown push error'
    }
  }
}

/**
 * Pulls remote Supabase records (tiles and detailed_items) down to SQLite.
 * Uses an atomic SQLite db.transaction to prevent partial updates or corruption.
 */
export async function pullSupabaseToSqlite(options?: { allowEmpty?: boolean }): Promise<SyncResult> {
  const test = await testSupabaseConnection(true)
  if (!test.ok) {
    return {
      success: false,
      error: `Cannot connect to Supabase: ${test.error || 'Connection failed'}`
    }
  }

  try {
    const remoteTiles = await getTilesSupabase()
    const remoteDetailed = await getDetailedItemsSupabase()

    // Safety guard: if Supabase has 0 tiles, do not wipe local database unless explicitly allowed
    if (remoteTiles.length === 0 && !options?.allowEmpty) {
      return {
        success: false,
        error: 'Remote Supabase database returned 0 tiles. Pull aborted to safeguard local SQLite data.'
      }
    }

    const db = getDb()
    const runTransaction = db.transaction(() => {
      // 1. Clear local tables
      db.prepare('DELETE FROM tiles').run()
      db.prepare('DELETE FROM detailed_items').run()

      // 2. Insert incoming remote tiles
      const insertTile = db.prepare(`
        INSERT INTO tiles (
          id, type, size, col_start, row_start, order_val, order_val_mobile, is_hidden, is_active, content, deep_dive, created_at, updated_at
        ) VALUES (
          @id, @type, @size, @col_start, @row_start, @order_val, @order_val_mobile, @is_hidden, @is_active, @content, @deep_dive, @created_at, @updated_at
        )
      `)

      for (const t of remoteTiles) {
        insertTile.run({
          id: t.id,
          type: t.type,
          size: t.size,
          col_start: t.col_start ?? null,
          row_start: t.row_start ?? null,
          order_val: t.order_val ?? 0,
          order_val_mobile: t.order_val_mobile ?? 0,
          is_hidden: t.is_hidden ? 1 : 0,
          is_active: t.is_active ? 1 : 0,
          content: typeof t.content === 'object' ? JSON.stringify(t.content) : (t.content || '{}'),
          deep_dive: typeof t.deep_dive === 'object' ? JSON.stringify(t.deep_dive) : (t.deep_dive || '{}'),
          created_at: t.created_at || new Date().toISOString(),
          updated_at: t.updated_at || new Date().toISOString()
        })
      }

      // 3. Insert incoming remote detailed items
      const insertItem = db.prepare(`
        INSERT INTO detailed_items (
          id, type, title, subtitle, date_range, content, deep_dive, order_val, created_at, updated_at
        ) VALUES (
          @id, @type, @title, @subtitle, @date_range, @content, @deep_dive, @order_val, @created_at, @updated_at
        )
      `)

      for (const item of remoteDetailed) {
        insertItem.run({
          id: item.id,
          type: item.type,
          title: item.title,
          subtitle: item.subtitle ?? null,
          date_range: item.date_range ?? null,
          content: typeof item.content === 'object' ? JSON.stringify(item.content) : (item.content || '{}'),
          deep_dive: typeof item.deep_dive === 'object' ? JSON.stringify(item.deep_dive) : (item.deep_dive || '{}'),
          order_val: item.order_val ?? 0,
          created_at: item.created_at || new Date().toISOString(),
          updated_at: item.updated_at || new Date().toISOString()
        })
      }
    })

    runTransaction()

    // 4. Save metadata
    const timestamp = new Date().toISOString()
    setSystemSettingDb('last_sync_timestamp', timestamp)
    setSystemSettingDb('last_sync_direction', 'pull')

    return {
      success: true,
      summary: {
        direction: 'pull',
        tilesCount: remoteTiles.length,
        detailedItemsCount: remoteDetailed.length,
        timestamp
      }
    }
  } catch (err) {
    console.error('[Sync] Error pulling Supabase to SQLite:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown pull error'
    }
  }
}
