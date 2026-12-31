import { cache } from 'react'
import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import os from 'os'
import { randomUUID } from 'crypto'
import { cookies } from 'next/headers'
import type { Database as DatabaseTypes } from '@/types/supabase'
export * from './types'
import type { DatabaseProvider, DatabaseStatus } from './types'
import {
  isSupabaseConfigured,
  testSupabaseConnection,
  getTilesSupabase,
  getTileByIdSupabase,
  getTilesByTypeSupabase,
  createTileSupabase,
  updateTileSupabase,
  updateTilesSupabase,
  deleteTileSupabase,
  getDetailedItemsSupabase,
  getDetailedItemByIdSupabase,
  createDetailedItemSupabase,
  updateDetailedItemSupabase,
  deleteDetailedItemSupabase,
  resetSupabaseClient
} from './supabase'
export { isSupabaseConfigured, testSupabaseConnection, resetSupabaseClient }
import { supabaseCircuitBreaker } from './circuit-breaker'
import { SEED_TILES, SEED_DETAILED_ITEMS } from './seed-data'
export { supabaseCircuitBreaker } from './circuit-breaker'
export {
  pushSqliteToSupabase,
  pullSupabaseToSqlite,
  getLastSyncStatus,
  type SyncSummary,
  type SyncResult,
  type SyncStatus
} from './sync'

export type TileRow = DatabaseTypes['public']['Tables']['tiles']['Row']
export type TileInsert = DatabaseTypes['public']['Tables']['tiles']['Insert']
export type TileUpdate = DatabaseTypes['public']['Tables']['tiles']['Update']

export type DetailedItemRow = DatabaseTypes['public']['Tables']['detailed_items']['Row']
export type DetailedItemInsert = DatabaseTypes['public']['Tables']['detailed_items']['Insert']
export type DetailedItemUpdate = DatabaseTypes['public']['Tables']['detailed_items']['Update']

export interface AdminUserRow {
  id: string
  email: string
  password_hash: string
  salt: string
  failed_attempts: number
  lockout_until: string | null
  created_at: string
  updated_at: string
}

export interface ActiveSessionRow {
  id: string
  user_id: string
  token_hash: string
  expires_at: string
  created_at: string
}

let dbInstance: InstanceType<typeof Database> | null = null

export function getDb(): InstanceType<typeof Database> {
  if (!dbInstance) {
    const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)
    let dbPath: string

    if (isServerless) {
      const tmpDir = os.tmpdir()
      dbPath = path.join(tmpDir, 'portfolio.db')
      const sourceDbPath = path.join(/*turbopackIgnore: true*/ process.cwd(), 'data', 'portfolio.db')

      if (!fs.existsSync(dbPath) && fs.existsSync(sourceDbPath)) {
        try {
          fs.copyFileSync(sourceDbPath, dbPath)
        } catch (e) {
          console.warn("[DB] Failed to copy seed portfolio.db to /tmp:", e)
        }
      }
    } else {
      const dataDir = path.join(/*turbopackIgnore: true*/ process.cwd(), 'data')
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true })
      }
      dbPath = path.join(dataDir, 'portfolio.db')
    }

    dbInstance = new Database(dbPath)
    try {
      dbInstance.pragma('journal_mode = WAL')
    } catch {
      // In certain environments/filesystems WAL might not be supported, ignore gracefully
    }
    initSchema(dbInstance)
  }
  return dbInstance
}

function initSchema(db: InstanceType<typeof Database>) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tiles (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      size TEXT NOT NULL,
      col_start INTEGER DEFAULT NULL,
      row_start INTEGER DEFAULT NULL,
      order_val INTEGER DEFAULT 0,
      order_val_mobile INTEGER DEFAULT 0,
      is_hidden INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      content TEXT DEFAULT '{}',
      deep_dive TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS detailed_items (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT,
      date_range TEXT,
      content TEXT DEFAULT '{}',
      deep_dive TEXT DEFAULT '{}',
      order_val INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      failed_attempts INTEGER DEFAULT 0,
      lockout_until TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS active_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `)

  const tileCount = (db.prepare('SELECT count(*) as count FROM tiles').get() as { count: number }).count
  if (tileCount === 0) {
    seedDatabase(db)
  }
}

function seedDatabase(db: InstanceType<typeof Database>) {
  const insertTile = db.prepare(`
    INSERT INTO tiles (id, type, size, col_start, row_start, order_val, order_val_mobile, is_hidden, is_active, content, deep_dive, created_at, updated_at)
    VALUES (@id, @type, @size, @col_start, @row_start, @order_val, @order_val_mobile, @is_hidden, @is_active, @content, @deep_dive, @created_at, @updated_at)
  `)

  const seedTiles = SEED_TILES

  const seedTransaction = db.transaction(() => {
    for (const tile of seedTiles) {
      insertTile.run(tile)
    }

    const insertDetailed = db.prepare(`
      INSERT INTO detailed_items (id, type, title, subtitle, date_range, content, deep_dive, order_val, created_at, updated_at)
      VALUES (@id, @type, @title, @subtitle, @date_range, @content, @deep_dive, @order_val, @created_at, @updated_at)
    `)

    const seedDetailed = SEED_DETAILED_ITEMS

    for (const item of seedDetailed) {
      insertDetailed.run(item)
    }
  })

  seedTransaction()
}

// Helpers to serialize / deserialize SQLite rows into standard TileRow structure
function safeParseJson<T = unknown>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback
  if (typeof raw !== 'string') return raw as T
  try {
    return JSON.parse(raw || '{}') as T
  } catch {
    return fallback
  }
}

function mapRowToTile(rawRow: unknown): TileRow {
  const row = rawRow as Record<string, unknown>
  return {
    id: row.id as string,
    type: row.type as string,
    size: row.size as string,
    col_start: (row.col_start as number | null) ?? null,
    row_start: (row.row_start as number | null) ?? null,
    order_val: (row.order_val as number | null) ?? 0,
    order_val_mobile: (row.order_val_mobile as number | null) ?? 0,
    is_hidden: Boolean(row.is_hidden),
    is_active: Boolean(row.is_active),
    content: safeParseJson(row.content, {}),
    deep_dive: safeParseJson(row.deep_dive, {}),
    created_at: row.created_at as string,
    updated_at: row.updated_at as string
  }
}

function mapRowToDetailedItem(rawRow: unknown): DetailedItemRow {
  const row = rawRow as Record<string, unknown>
  return {
    id: row.id as string,
    type: row.type as string,
    title: row.title as string,
    subtitle: (row.subtitle as string | null) ?? null,
    date_range: (row.date_range as string | null) ?? null,
    content: safeParseJson(row.content, {}),
    deep_dive: safeParseJson(row.deep_dive, {}),
    order_val: (row.order_val as number | null) ?? 0,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string
  }
}

// Data access APIs
export function getTilesDb(): TileRow[] {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM tiles ORDER BY order_val ASC').all()
  return rows.map(mapRowToTile)
}

export function getTileByIdDb(id: string): TileRow | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM tiles WHERE id = ?').get(id)
  return row ? mapRowToTile(row) : null
}

export function getTilesByTypeDb(type: string): TileRow[] {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM tiles WHERE type = ? ORDER BY order_val ASC').all(type)
  return rows.map(mapRowToTile)
}

export function createTileDb(tile: TileInsert): TileRow {
  const db = getDb()
  const id = tile.id || randomUUID()
  const now = new Date().toISOString()
  const contentStr = typeof tile.content === 'object' ? JSON.stringify(tile.content) : (tile.content || '{}')
  const deepDiveStr = typeof tile.deep_dive === 'object' ? JSON.stringify(tile.deep_dive) : (tile.deep_dive || '{}')

  db.prepare(`
    INSERT INTO tiles (id, type, size, col_start, row_start, order_val, order_val_mobile, is_hidden, is_active, content, deep_dive, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    tile.type,
    tile.size,
    tile.col_start ?? null,
    tile.row_start ?? null,
    tile.order_val ?? 0,
    tile.order_val_mobile ?? 0,
    tile.is_hidden ? 1 : 0,
    tile.is_active !== undefined ? (tile.is_active ? 1 : 0) : 1,
    contentStr,
    deepDiveStr,
    tile.created_at || now,
    tile.updated_at || now
  )

  return getTileByIdDb(id)!
}

export function updateTileDb(id: string, updates: TileUpdate): TileRow {
  const db = getDb()
  const existing = getTileByIdDb(id)
  if (!existing) {
    throw new Error(`Tile with id ${id} not found`)
  }

  const now = new Date().toISOString()
  const type = updates.type !== undefined ? updates.type : existing.type
  const size = updates.size !== undefined ? updates.size : existing.size
  const col_start = updates.col_start !== undefined ? updates.col_start : existing.col_start
  const row_start = updates.row_start !== undefined ? updates.row_start : existing.row_start
  const order_val = updates.order_val !== undefined ? updates.order_val : existing.order_val
  const order_val_mobile = updates.order_val_mobile !== undefined ? updates.order_val_mobile : existing.order_val_mobile
  const is_hidden = updates.is_hidden !== undefined ? (updates.is_hidden ? 1 : 0) : (existing.is_hidden ? 1 : 0)
  const is_active = updates.is_active !== undefined ? (updates.is_active ? 1 : 0) : (existing.is_active ? 1 : 0)

  const content = updates.content !== undefined
    ? (typeof updates.content === 'object' ? JSON.stringify(updates.content) : updates.content)
    : (typeof existing.content === 'object' ? JSON.stringify(existing.content) : existing.content)

  const deep_dive = updates.deep_dive !== undefined
    ? (typeof updates.deep_dive === 'object' ? JSON.stringify(updates.deep_dive) : updates.deep_dive)
    : (typeof existing.deep_dive === 'object' ? JSON.stringify(existing.deep_dive) : existing.deep_dive)

  db.prepare(`
    UPDATE tiles
    SET type = ?, size = ?, col_start = ?, row_start = ?, order_val = ?, order_val_mobile = ?, is_hidden = ?, is_active = ?, content = ?, deep_dive = ?, updated_at = ?
    WHERE id = ?
  `).run(
    type,
    size,
    col_start,
    row_start,
    order_val,
    order_val_mobile,
    is_hidden,
    is_active,
    content,
    deep_dive,
    now,
    id
  )

  return getTileByIdDb(id)!
}

export function updateTilesDb(tiles: TileRow[]): void {
  const db = getDb()
  const stmt = db.prepare(`
    INSERT INTO tiles (id, type, size, col_start, row_start, order_val, order_val_mobile, is_hidden, is_active, content, deep_dive, created_at, updated_at)
    VALUES (@id, @type, @size, @col_start, @row_start, @order_val, @order_val_mobile, @is_hidden, @is_active, @content, @deep_dive, @created_at, @updated_at)
    ON CONFLICT(id) DO UPDATE SET
      type = excluded.type,
      size = excluded.size,
      col_start = excluded.col_start,
      row_start = excluded.row_start,
      order_val = excluded.order_val,
      order_val_mobile = excluded.order_val_mobile,
      is_hidden = excluded.is_hidden,
      is_active = excluded.is_active,
      content = excluded.content,
      deep_dive = excluded.deep_dive,
      updated_at = excluded.updated_at
  `)

  const upsertTx = db.transaction((tileRows: TileRow[]) => {
    for (const t of tileRows) {
      stmt.run({
        id: t.id,
        type: t.type,
        size: t.size,
        col_start: t.col_start,
        row_start: t.row_start,
        order_val: t.order_val,
        order_val_mobile: t.order_val_mobile,
        is_hidden: t.is_hidden ? 1 : 0,
        is_active: t.is_active ? 1 : 0,
        content: typeof t.content === 'object' ? JSON.stringify(t.content) : t.content,
        deep_dive: typeof t.deep_dive === 'object' ? JSON.stringify(t.deep_dive) : t.deep_dive,
        created_at: t.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
    }
  })

  upsertTx(tiles)
}

export function deleteTileDb(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM tiles WHERE id = ?').run(id)
}

export function getDetailedItemsDb(): DetailedItemRow[] {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM detailed_items ORDER BY order_val ASC').all()
  return rows.map(mapRowToDetailedItem)
}

export function getDetailedItemByIdDb(id: string): DetailedItemRow | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM detailed_items WHERE id = ?').get(id)
  return row ? mapRowToDetailedItem(row) : null
}

export function getDetailedItemsByTypeDb(type: string): DetailedItemRow[] {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM detailed_items WHERE type = ? ORDER BY order_val ASC').all(type)
  return rows.map(mapRowToDetailedItem)
}

export function createDetailedItemDb(item: DetailedItemInsert): DetailedItemRow {
  const db = getDb()
  const id = item.id || randomUUID()
  const now = new Date().toISOString()
  const contentStr = typeof item.content === 'object' ? JSON.stringify(item.content) : (item.content || '{}')
  const deepDiveStr = typeof item.deep_dive === 'object' ? JSON.stringify(item.deep_dive) : (item.deep_dive || '{}')

  db.prepare(`
    INSERT INTO detailed_items (id, type, title, subtitle, date_range, content, deep_dive, order_val, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    item.type,
    item.title,
    item.subtitle ?? null,
    item.date_range ?? null,
    contentStr,
    deepDiveStr,
    item.order_val ?? 0,
    item.created_at || now,
    item.updated_at || now
  )

  return getDetailedItemByIdDb(id)!
}

export function updateDetailedItemDb(id: string, updates: DetailedItemUpdate): DetailedItemRow {
  const db = getDb()
  const existing = getDetailedItemByIdDb(id)
  if (!existing) {
    throw new Error(`Detailed item with id ${id} not found`)
  }

  const now = new Date().toISOString()
  const type = updates.type !== undefined ? updates.type : existing.type
  const title = updates.title !== undefined ? updates.title : existing.title
  const subtitle = updates.subtitle !== undefined ? updates.subtitle : existing.subtitle
  const date_range = updates.date_range !== undefined ? updates.date_range : existing.date_range
  const order_val = updates.order_val !== undefined ? updates.order_val : existing.order_val

  const content = updates.content !== undefined
    ? (typeof updates.content === 'object' ? JSON.stringify(updates.content) : updates.content)
    : (typeof existing.content === 'object' ? JSON.stringify(existing.content) : existing.content)

  const deep_dive = updates.deep_dive !== undefined
    ? (typeof updates.deep_dive === 'object' ? JSON.stringify(updates.deep_dive) : updates.deep_dive)
    : (typeof existing.deep_dive === 'object' ? JSON.stringify(existing.deep_dive) : existing.deep_dive)

  db.prepare(`
    UPDATE detailed_items
    SET type = ?, title = ?, subtitle = ?, date_range = ?, content = ?, deep_dive = ?, order_val = ?, updated_at = ?
    WHERE id = ?
  `).run(
    type,
    title,
    subtitle,
    date_range,
    content,
    deep_dive,
    order_val,
    now,
    id
  )

  return getDetailedItemByIdDb(id)!
}

export function deleteDetailedItemDb(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM detailed_items WHERE id = ?').run(id)
}

export function getAdminUserByEmailDb(email: string): AdminUserRow | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM admin_users WHERE email = ?').get(email.toLowerCase().trim())
  return row ? (row as AdminUserRow) : null
}

export function getAdminUserByIdDb(id: string): AdminUserRow | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id)
  return row ? (row as AdminUserRow) : null
}

export function createAdminUserDb(user: { id?: string; email: string; password_hash: string; salt: string }): AdminUserRow {
  const db = getDb()
  const id = user.id || randomUUID()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO admin_users (id, email, password_hash, salt, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, user.email.toLowerCase().trim(), user.password_hash, user.salt, now, now)
  return getAdminUserByIdDb(id)!
}

export function updateAdminUserLockoutDb(id: string, failedAttempts: number, lockoutUntil: string | null): void {
  const db = getDb()
  const now = new Date().toISOString()
  db.prepare(`
    UPDATE admin_users
    SET failed_attempts = ?, lockout_until = ?, updated_at = ?
    WHERE id = ?
  `).run(failedAttempts, lockoutUntil, now, id)
}

export function getAllAdminUsersDb(): AdminUserRow[] {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM admin_users ORDER BY created_at DESC').all()
  return rows as AdminUserRow[]
}

export function updateAdminUserPasswordDb(id: string, passwordHash: string, salt: string): void {
  const db = getDb()
  const now = new Date().toISOString()
  db.prepare(`
    UPDATE admin_users
    SET password_hash = ?, salt = ?, updated_at = ?
    WHERE id = ?
  `).run(passwordHash, salt, now, id)
}

export function unlockAdminUserDb(id: string): void {
  const db = getDb()
  const now = new Date().toISOString()
  db.prepare(`
    UPDATE admin_users
    SET failed_attempts = 0, lockout_until = NULL, updated_at = ?
    WHERE id = ?
  `).run(now, id)
}

export function deleteAdminUserDb(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(id)
}

export function createActiveSessionDb(session: { id?: string; user_id: string; token_hash: string; expires_at: string }): ActiveSessionRow {
  const db = getDb()
  const id = session.id || randomUUID()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO active_sessions (id, user_id, token_hash, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, session.user_id, session.token_hash, session.expires_at, now)
  return { id, user_id: session.user_id, token_hash: session.token_hash, expires_at: session.expires_at, created_at: now }
}

export function getActiveSessionByTokenHashDb(tokenHash: string): ActiveSessionRow | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM active_sessions WHERE token_hash = ?').get(tokenHash)
  return row ? (row as ActiveSessionRow) : null
}

export function deleteActiveSessionDb(tokenHash: string): void {
  const db = getDb()
  db.prepare('DELETE FROM active_sessions WHERE token_hash = ?').run(tokenHash)
}

export function deleteUserActiveSessionsDb(userId: string): void {
  const db = getDb()
  db.prepare('DELETE FROM active_sessions WHERE user_id = ?').run(userId)
}

export function getSystemSettingDb(key: string): string | null {
  const db = getDb()
  const row = db.prepare('SELECT value FROM system_settings WHERE key = ?').get(key) as { value: string } | undefined
  return row ? row.value : null
}

export function setSystemSettingDb(key: string, value: string): void {
  const db = getDb()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO system_settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, value, now)
}

export function deleteSystemSettingDb(key: string): void {
  const db = getDb()
  db.prepare('DELETE FROM system_settings WHERE key = ?').run(key)
}

// -------------------------------------------------------------
// Unified Database Provider Resolution
// -------------------------------------------------------------

export interface QueryOptions {
  allowFallback?: boolean
  allowCookie?: boolean
}

export async function getActiveProvider(options?: QueryOptions): Promise<DatabaseProvider> {
  if (options?.allowCookie) {
    try {
      const cookieStore = await cookies()
      const cookieOverride = cookieStore.get('admin_db_provider')?.value
      if (cookieOverride === 'supabase' || cookieOverride === 'sqlite') {
        return cookieOverride as DatabaseProvider
      }
    } catch {
      // Outside request context or cookies not accessible
    }
  }

  const override = getSystemSettingDb('database_provider')
  if (override === 'supabase' || override === 'sqlite') {
    return override
  }

  const envDefault = (process.env.DEFAULT_DATABASE || '').toLowerCase().trim()
  if (envDefault === 'supabase') {
    return 'supabase'
  }

  return 'sqlite'
}

export async function setActiveProvider(provider: DatabaseProvider): Promise<void> {
  try {
    const cookieStore = await cookies()
    cookieStore.set('admin_db_provider', provider, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30, // 30 days
    })
  } catch {
    // Outside request context
  }
  setSystemSettingDb('database_provider', provider)
}

export async function clearActiveProviderOverride(): Promise<void> {
  try {
    const cookieStore = await cookies()
    cookieStore.delete('admin_db_provider')
  } catch {
    // Outside request context
  }
  deleteSystemSettingDb('database_provider')
}

export async function getDatabaseStatus(): Promise<DatabaseStatus> {
  const activeProvider = await getActiveProvider({ allowCookie: true })
  const envDefaultRaw = (process.env.DEFAULT_DATABASE || '').toLowerCase().trim()
  const defaultProvider: DatabaseProvider = envDefaultRaw === 'supabase' ? 'supabase' : 'sqlite'
  
  let cookieOverride: string | undefined
  try {
    const cookieStore = await cookies()
    cookieOverride = cookieStore.get('admin_db_provider')?.value
  } catch {
    // ignore outside request
  }
  const sqliteOverride = getSystemSettingDb('database_provider')
  const isOverridden = Boolean(cookieOverride || sqliteOverride)
  const configured = isSupabaseConfigured()

  let latencyMs: number | undefined
  let error: string | undefined

  if (configured) {
    const testResult = await testSupabaseConnection()
    latencyMs = testResult.latencyMs
    if (!testResult.ok) {
      error = testResult.error
    }
  }

  return {
    activeProvider,
    defaultProvider,
    isOverridden,
    isSupabaseConfigured: configured,
    isFallbackActive: supabaseCircuitBreaker.isOpen(),
    latencyMs,
    error
  }
}

// -------------------------------------------------------------
// Unified Async CRUD Delegators with Auto-Fallback
// -------------------------------------------------------------

export const getTiles = cache(async function getTiles(options?: QueryOptions): Promise<TileRow[]> {
  const provider = await getActiveProvider(options)
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      return getTilesDb()
    }
    try {
      const res = await getTilesSupabase()
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase getTiles failed (${message}). Falling back to local SQLite (circuit open 30s).`)
        }
        return getTilesDb()
      }
      throw new Error(`[Supabase Error] getTiles failed: ${message}`)
    }
  }
  return getTilesDb()
})

export const getTileById = cache(async function getTileById(id: string, options?: QueryOptions): Promise<TileRow | null> {
  const provider = await getActiveProvider(options)
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      return getTileByIdDb(id)
    }
    try {
      const res = await getTileByIdSupabase(id)
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase getTileById(${id}) failed (${message}). Falling back to local SQLite (circuit open 30s).`)
        }
        return getTileByIdDb(id)
      }
      throw new Error(`[Supabase Error] getTileById(${id}) failed: ${message}`)
    }
  }
  return getTileByIdDb(id)
})

export const getTilesByType = cache(async function getTilesByType(type: string, options?: QueryOptions): Promise<TileRow[]> {
  const provider = await getActiveProvider(options)
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      return getTilesByTypeDb(type)
    }
    try {
      const res = await getTilesByTypeSupabase(type)
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase getTilesByType(${type}) failed (${message}). Falling back to local SQLite (circuit open 30s).`)
        }
        return getTilesByTypeDb(type)
      }
      throw new Error(`[Supabase Error] getTilesByType(${type}) failed: ${message}`)
    }
  }
  return getTilesByTypeDb(type)
})

export async function createTile(tile: TileInsert, options?: QueryOptions): Promise<TileRow> {
  const provider = await getActiveProvider()
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      return createTileDb(tile)
    }
    try {
      const res = await createTileSupabase(tile)
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase createTile failed (${message}). Saved to local SQLite fallback.`)
        }
        return createTileDb(tile)
      }
      throw new Error(`[Supabase Error] createTile failed: ${message}`)
    }
  }
  return createTileDb(tile)
}

export async function updateTile(id: string, updates: TileUpdate, options?: QueryOptions): Promise<TileRow> {
  const provider = await getActiveProvider()
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      return updateTileDb(id, updates)
    }
    try {
      const res = await updateTileSupabase(id, updates)
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase updateTile(${id}) failed (${message}). Saved to local SQLite fallback.`)
        }
        return updateTileDb(id, updates)
      }
      throw new Error(`[Supabase Error] updateTile(${id}) failed: ${message}`)
    }
  }
  return updateTileDb(id, updates)
}

export async function updateTiles(tiles: TileRow[], options?: QueryOptions): Promise<void> {
  const provider = await getActiveProvider()
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      updateTilesDb(tiles)
      return
    }
    try {
      await updateTilesSupabase(tiles)
      supabaseCircuitBreaker.recordSuccess()
      return
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase updateTiles failed (${message}). Saved to local SQLite fallback.`)
        }
        updateTilesDb(tiles)
        return
      }
      throw new Error(`[Supabase Error] updateTiles failed: ${message}`)
    }
  }
  updateTilesDb(tiles)
}

export async function deleteTile(id: string, options?: QueryOptions): Promise<void> {
  const provider = await getActiveProvider()
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      deleteTileDb(id)
      return
    }
    try {
      await deleteTileSupabase(id)
      supabaseCircuitBreaker.recordSuccess()
      return
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase deleteTile(${id}) failed (${message}). Applied to local SQLite fallback.`)
        }
        deleteTileDb(id)
        return
      }
      throw new Error(`[Supabase Error] deleteTile(${id}) failed: ${message}`)
    }
  }
  deleteTileDb(id)
}

export const getDetailedItems = cache(async function getDetailedItems(type?: string, options?: QueryOptions): Promise<DetailedItemRow[]> {
  const provider = await getActiveProvider(options)
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      if (type && type !== 'all') {
        return getDetailedItemsByTypeDb(type)
      }
      return getDetailedItemsDb()
    }
    try {
      const res = await getDetailedItemsSupabase(type)
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase getDetailedItems failed (${message}). Falling back to local SQLite (circuit open 30s).`)
        }
        if (type && type !== 'all') {
          return getDetailedItemsByTypeDb(type)
        }
        return getDetailedItemsDb()
      }
      throw new Error(`[Supabase Error] getDetailedItems failed: ${message}`)
    }
  }
  if (type && type !== 'all') {
    return getDetailedItemsByTypeDb(type)
  }
  return getDetailedItemsDb()
})

export const getDetailedItemById = cache(async function getDetailedItemById(id: string, options?: QueryOptions): Promise<DetailedItemRow | null> {
  const provider = await getActiveProvider(options)
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      return getDetailedItemByIdDb(id)
    }
    try {
      const res = await getDetailedItemByIdSupabase(id)
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase getDetailedItemById(${id}) failed (${message}). Falling back to local SQLite (circuit open 30s).`)
        }
        return getDetailedItemByIdDb(id)
      }
      throw new Error(`[Supabase Error] getDetailedItemById(${id}) failed: ${message}`)
    }
  }
  return getDetailedItemByIdDb(id)
})

export async function getDetailedItemsByType(type: string, options?: QueryOptions): Promise<DetailedItemRow[]> {
  return getDetailedItems(type, options)
}

export async function createDetailedItem(item: DetailedItemInsert, options?: QueryOptions): Promise<DetailedItemRow> {
  const provider = await getActiveProvider()
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      return createDetailedItemDb(item)
    }
    try {
      const res = await createDetailedItemSupabase(item)
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase createDetailedItem failed (${message}). Saved to local SQLite fallback.`)
        }
        return createDetailedItemDb(item)
      }
      throw new Error(`[Supabase Error] createDetailedItem failed: ${message}`)
    }
  }
  return createDetailedItemDb(item)
}

export async function updateDetailedItem(id: string, updates: DetailedItemUpdate, options?: QueryOptions): Promise<DetailedItemRow> {
  const provider = await getActiveProvider()
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      return updateDetailedItemDb(id, updates)
    }
    try {
      const res = await updateDetailedItemSupabase(id, updates)
      supabaseCircuitBreaker.recordSuccess()
      return res
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase updateDetailedItem(${id}) failed (${message}). Saved to local SQLite fallback.`)
        }
        return updateDetailedItemDb(id, updates)
      }
      throw new Error(`[Supabase Error] updateDetailedItem(${id}) failed: ${message}`)
    }
  }
  return updateDetailedItemDb(id, updates)
}

export async function deleteDetailedItem(id: string, options?: QueryOptions): Promise<void> {
  const provider = await getActiveProvider()
  if (provider === 'supabase') {
    if (options?.allowFallback !== false && supabaseCircuitBreaker.isOpen()) {
      deleteDetailedItemDb(id)
      return
    }
    try {
      await deleteDetailedItemSupabase(id)
      supabaseCircuitBreaker.recordSuccess()
      return
    } catch (e) {
      const { tripped, message } = supabaseCircuitBreaker.recordFailure(e)
      if (options?.allowFallback !== false) {
        if (tripped) {
          console.warn(`[DB Gateway] Supabase deleteDetailedItem(${id}) failed (${message}). Applied to local SQLite fallback.`)
        }
        deleteDetailedItemDb(id)
        return
      }
      throw new Error(`[Supabase Error] deleteDetailedItem(${id}) failed: ${message}`)
    }
  }
  deleteDetailedItemDb(id)
}




