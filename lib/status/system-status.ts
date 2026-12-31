import {
  getActiveProvider,
  getDb,
  isSupabaseConfigured,
  supabaseCircuitBreaker,
  testSupabaseConnection,
} from "@/lib/db"
import { getGitHubCacheStatus } from "@/lib/projects/github"
import type { PublicSystemStatus, SystemServiceStatus } from "@/types/system-status"

const STATUS_CACHE_TTL_MS = 20_000

let cachedStatus: { timestamp: number; data: PublicSystemStatus } | null = null

export function resetPublicSystemStatusCache(): void {
  cachedStatus = null
}

function measureSqliteHealth(): SystemServiceStatus {
  const start = performance.now()
  try {
    const db = getDb()
    db.prepare("SELECT 1").get()
    const elapsed = Math.max(0.1, Math.round((performance.now() - start) * 10) / 10)
    return {
      id: "sqlite",
      label: "SQLite WAL",
      status: "operational",
      detail: "Fallback ready",
      latencyMs: elapsed,
    }
  } catch {
    return {
      id: "sqlite",
      label: "SQLite WAL",
      status: "offline",
      detail: "Unavailable",
      latencyMs: null,
    }
  }
}

function getBuildDeployMeta(): PublicSystemStatus["deploy"] {
  const isProdDeploy = process.env.NEXT_PUBLIC_DEPLOY_ENV === "vercel"
  const sha = (process.env.NEXT_PUBLIC_BUILD_SHA || "local").slice(0, 7)
  const timestamp =
    (isProdDeploy
      ? process.env.NEXT_PUBLIC_BUILD_TIME
      : process.env.NEXT_PUBLIC_COMMIT_TIME || process.env.NEXT_PUBLIC_BUILD_TIME) ||
    new Date().toISOString()

  return {
    sha,
    timestamp,
    isProductionDeploy: isProdDeploy,
    label: isProdDeploy ? "Last deploy" : "Last build",
  }
}

function countSearchIndexItems(): number {
  try {
    const db = getDb()
    const tileCount = (
      db.prepare("SELECT count(*) as c FROM tiles WHERE is_hidden = 0 AND type != 'config'").get() as {
        c: number
      }
    ).c
    const itemCount = (
      db.prepare("SELECT count(*) as c FROM detailed_items").get() as { c: number }
    ).c
    // 8 static nav routes + dynamic projects/experience/education/awards items (bounded conservatively)
    return 8 + Math.max(tileCount, itemCount)
  } catch {
    return 11
  }
}

/**
 * Returns sanitized, real-data system status with a 20s in-memory cache.
 * Never exposes env keys, hostnames, internal file paths, or raw error stacks.
 */
export async function getPublicSystemStatus(options?: {
  bypassCache?: boolean
}): Promise<PublicSystemStatus> {
  const now = Date.now()
  if (!options?.bypassCache && cachedStatus && now - cachedStatus.timestamp < STATUS_CACHE_TTL_MS) {
    return cachedStatus.data
  }

  const activeProvider = await getActiveProvider({ allowCookie: false }).catch(
    () => "sqlite" as const
  )
  const configured = isSupabaseConfigured()
  const cbBefore = supabaseCircuitBreaker.getStatus()

  let supabaseService: SystemServiceStatus
  if (!configured) {
    supabaseService = {
      id: "supabase",
      label: "Supabase PG",
      status: "unconfigured",
      detail: "Not configured",
      latencyMs: null,
    }
  } else if (cbBefore.isOpen) {
    supabaseService = {
      id: "supabase",
      label: "Supabase PG",
      status: "degraded",
      detail: "Circuit open",
      latencyMs: null,
    }
  } else {
    const probe = await testSupabaseConnection()
    supabaseService = probe.ok
      ? {
          id: "supabase",
          label: "Supabase PG",
          status: "operational",
          detail: activeProvider === "supabase" ? "Primary" : "Standby",
          latencyMs: probe.latencyMs ?? null,
        }
      : {
          id: "supabase",
          label: "Supabase PG",
          status: "degraded",
          detail: "Unreachable",
          latencyMs: probe.latencyMs ?? null,
        }
  }

  const sqliteService = measureSqliteHealth()
  const gh = getGitHubCacheStatus()
  const githubService: SystemServiceStatus = {
    id: "github",
    label: "GitHub API",
    status: gh.status === "live" ? "operational" : gh.status,
    detail:
      gh.status === "live"
        ? `${gh.cachedRepos} cached`
        : gh.status === "cached"
          ? `Cached (${gh.cacheTtlMinutes}m)`
          : gh.status === "fallback"
            ? "Fallback curves"
            : "On-demand cache",
    latencyMs: null,
  }

  const cbStatus = supabaseCircuitBreaker.getStatus()
  let overall: PublicSystemStatus["overall"] = "operational"
  if (sqliteService.status === "offline" && supabaseService.status !== "operational") {
    overall = "degraded"
  } else if (
    activeProvider === "supabase" &&
    (supabaseService.status === "degraded" || cbStatus.isOpen)
  ) {
    overall = "fallback"
  } else if (supabaseService.status === "degraded" || githubService.status === "fallback") {
    overall = "degraded"
  }

  const data: PublicSystemStatus = {
    overall,
    activeProvider,
    circuitState: cbStatus.state,
    services: [supabaseService, sqliteService, githubService],
    deploy: getBuildDeployMeta(),
    searchIndexCount: countSearchIndexItems(),
    checkedAt: new Date(now).toISOString(),
  }

  cachedStatus = { timestamp: now, data }
  return data
}
