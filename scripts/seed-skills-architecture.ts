/**
 * Safe targeted updater for the single `skill` tile row (`43c1c71b-78d5-4795-9a13-bf011c0f00b4`).
 *
 * Updates `content.tags` and `content.architecture` in:
 *  - SQLite (`data/portfolio.db`)
 *  - `lib/db/seed-data.ts`
 *  - `lib/supabase/seed.sql`
 *  - `lib/supabase/init.sql` (preserving hardened `system_settings` RLS)
 *  - Supabase (`public.tiles`) ONLY when `--push-supabase` is passed (single-row upsert; never prunes other rows)
 *
 * Run with:
 *   bun scripts/seed-skills-architecture.ts
 *   bun scripts/seed-skills-architecture.ts --push-supabase
 */
import fs from "node:fs"
import path from "node:path"
// @ts-expect-error -- bun:sqlite is provided at runtime by Bun
import { Database } from "bun:sqlite"
import { createClient } from "@supabase/supabase-js"
import { SEED_SKILLS_ARCHITECTURE } from "../lib/skills/seed-architecture-data"
import {
  deriveTagsFromArchitecture,
  validateSkillsArchitecture,
} from "../lib/skills/validate-architecture"

const SKILL_TILE_ID = "43c1c71b-78d5-4795-9a13-bf011c0f00b4"
const pushSupabase = process.argv.includes("--push-supabase")
const rootDir = process.cwd()

function loadEnv() {
  const envPath = path.join(rootDir, ".env")
  if (!fs.existsSync(envPath)) return
  const env = fs.readFileSync(envPath, "utf8")
  for (const line of env.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eqIdx = trimmed.indexOf("=")
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    let val = trimmed.slice(eqIdx + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

function escapeSql(str: string): string {
  return "'" + str.replace(/'/g, "''") + "'"
}

async function main() {
  const validated = validateSkillsArchitecture(SEED_SKILLS_ARCHITECTURE)
  if (!validated.ok) {
    throw new Error(`Seed architecture validation failed: ${validated.error}`)
  }

  const contentObj = {
    tags: deriveTagsFromArchitecture(validated.data),
    architecture: validated.data,
  }
  const contentJson = JSON.stringify(contentObj)
  const nowIso = new Date().toISOString()

  // Verify every node ships complete architectural judgments (no repoPaths leaked publicly)
  const incompleteJudgments: string[] = []
  for (const node of validated.data.nodes) {
    if (
      !node.judgment.decision.trim() ||
      !node.judgment.rationale.trim() ||
      node.judgment.tradeoffs.length === 0 ||
      node.judgment.alternatives.length === 0 ||
      !node.judgment.revisitWhen.trim()
    ) {
      incompleteJudgments.push(node.id)
    }
  }
  if (incompleteJudgments.length > 0) {
    throw new Error(`Incomplete architectural judgments on nodes: ${incompleteJudgments.join(", ")}`)
  }

  // 1. Update local SQLite single row
  const dbPath = path.join(rootDir, "data", "portfolio.db")
  const db = new Database(dbPath)
  const existing = db
    .query("SELECT id, type, size, col_start, row_start, order_val, order_val_mobile, is_hidden, is_active, deep_dive, created_at FROM tiles WHERE id = ?")
    .get(SKILL_TILE_ID) as Record<string, unknown> | null

  if (!existing) {
    throw new Error(`Skill tile ${SKILL_TILE_ID} not found in SQLite`)
  }

  db.query("UPDATE tiles SET content = ?, updated_at = ? WHERE id = ?").run(
    contentJson,
    nowIso,
    SKILL_TILE_ID
  )
  console.log(`[SQLite] Updated skill tile ${SKILL_TILE_ID} (${contentJson.length} bytes)`)
  db.close()

  // 2. Update lib/db/seed-data.ts skill tile content line safely
  const seedDataPath = path.join(rootDir, "lib", "db", "seed-data.ts")
  const seedDataSrc = fs.readFileSync(seedDataPath, "utf8")
  const seedDataPattern = new RegExp(
    `(id:\\s*"${SKILL_TILE_ID}"[\\s\\S]*?content:\\s*)"(?:\\\\.|[^"\\\\])*"`
  )
  if (!seedDataPattern.test(seedDataSrc)) {
    throw new Error("Could not locate skill tile content string in lib/db/seed-data.ts")
  }
  const updatedSeedData = seedDataSrc.replace(
    seedDataPattern,
    `$1${JSON.stringify(contentJson)}`
  )
  fs.writeFileSync(seedDataPath, updatedSeedData, "utf8")
  console.log("[seed-data.ts] Updated skill tile seed payload")

  // 3. Update lib/supabase/seed.sql skill tile INSERT safely
  const seedSqlPath = path.join(rootDir, "lib", "supabase", "seed.sql")
  const seedSqlSrc = fs.readFileSync(seedSqlPath, "utf8")
  const seedSqlPattern = new RegExp(
    `(\\('${SKILL_TILE_ID}',\\s*'skill',\\s*'[^']+',\\s*\\d+,\\s*\\d+,\\s*(?:true|false),\\s*(?:true|false),\\s*)'(?:''|[^'])*'`
  )
  if (!seedSqlPattern.test(seedSqlSrc)) {
    throw new Error("Could not locate skill tile INSERT in lib/supabase/seed.sql")
  }
  const updatedSeedSql = seedSqlSrc.replace(seedSqlPattern, `$1${escapeSql(contentJson)}`)
  fs.writeFileSync(seedSqlPath, updatedSeedSql, "utf8")
  console.log("[seed.sql] Updated skill tile INSERT")

  // 4. Update lib/supabase/init.sql skill tile INSERT safely (preserves hardened RLS)
  const initSqlPath = path.join(rootDir, "lib", "supabase", "init.sql")
  const initSqlSrc = fs.readFileSync(initSqlPath, "utf8")
  const initSqlPattern = new RegExp(
    `(\\('${SKILL_TILE_ID}',\\s*'skill',\\s*'[^']+',\\s*(?:NULL|\\d+),\\s*(?:NULL|\\d+),\\s*\\d+,\\s*\\d+,\\s*(?:true|false),\\s*(?:true|false),\\s*)'(?:''|[^'])*'::jsonb`
  )
  if (!initSqlPattern.test(initSqlSrc)) {
    throw new Error("Could not locate skill tile INSERT in lib/supabase/init.sql")
  }
  const updatedInitSql = initSqlSrc.replace(
    initSqlPattern,
    `$1${escapeSql(contentJson)}::jsonb`
  )
  fs.writeFileSync(initSqlPath, updatedInitSql, "utf8")
  console.log("[init.sql] Updated skill tile INSERT (RLS untouched)")

  // 5. Optional targeted single-row upsert to Supabase
  if (pushSupabase) {
    loadEnv()
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or API key in .env")
    }
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { error } = await supabase
      .from("tiles")
      .update({
        content: contentObj,
        updated_at: nowIso,
      })
      .eq("id", SKILL_TILE_ID)
      .select("id")
      .single()

    if (error) {
      throw new Error(`Supabase single-row update failed: ${error.message}`)
    }
    console.log(`[Supabase] Updated ONLY skill tile ${SKILL_TILE_ID} (no other rows touched)`)
  } else {
    console.log("[Info] Skipped Supabase push (pass --push-supabase to update remote row)")
  }
}

main().catch((err) => {
  console.error("[Error]", err)
  process.exit(1)
})
