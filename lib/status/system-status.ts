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

function measureSqliteHealth(detail: string): SystemServiceStatus {
  const start = performance.now()
  try {
    const db = getDb()
    db.prepare("SELECT 1").get()
    const elapsed = Math.max(0.1, Math.round((performance.now() - start) * 10) / 10)
    return {
      id: "sqlite",
      label: "SQLite WAL",
      status: "operational",
      detail,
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

  const configuredProvider = await getActiveProvider({ allowCookie: false }).catch(
    () => "sqlite" as const
  )
  const configured = isSupabaseConfigured()
  const cbBefore = supabaseCircuitBreaker.getStatus()

  let effectiveProvider: "supabase" | "sqlite" = configuredProvider
  let activeDbService: SystemServiceStatus
  let isFallbackActive = false

  if (configuredProvider === "supabase" && configured && !cbBefore.isOpen) {
    const probe = await testSupabaseConnection()
    if (probe.ok) {
      activeDbService = {
        id: "supabase",
        label: "Supabase PG",
        status: "operational",
        detail: "Primary",
        latencyMs: probe.latencyMs ?? null,
      }
    } else {
      isFallbackActive = true
      effectiveProvider = "sqlite"
      activeDbService = measureSqliteHealth("Fallback active")
    }
  } else if (configuredProvider === "supabase") {
    isFallbackActive = true
    effectiveProvider = "sqlite"
    activeDbService = measureSqliteHealth(cbBefore.isOpen ? "Fallback (CB open)" : "Fallback active")
  } else {
    effectiveProvider = "sqlite"
    activeDbService = measureSqliteHealth("Primary")
  }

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
  if (activeDbService.status === "offline") {
    overall = "degraded"
  } else if (isFallbackActive || cbStatus.isOpen) {
    overall = "fallback"
  } else if (githubService.status === "fallback") {
    overall = "degraded"
  }

  const data: PublicSystemStatus = {
    overall,
    activeProvider: effectiveProvider,
    circuitState: cbStatus.state,
    services: [activeDbService, githubService],
    deploy: getBuildDeployMeta(),
    searchIndexCount: countSearchIndexItems(),
    checkedAt: new Date(now).toISOString(),
  }

  cachedStatus = { timestamp: now, data }
  return data
}
