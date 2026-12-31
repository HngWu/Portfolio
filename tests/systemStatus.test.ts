import { describe, it, expect, mock } from "bun:test"
// @ts-expect-error -- bun:sqlite is runtime-provided by Bun
import { Database } from "bun:sqlite"

const sqliteDb = new Database("data/portfolio.db", { readonly: true })

mock.module("@/lib/db", () => ({
  getActiveProvider: async () => "supabase",
  getDb: () => sqliteDb,
  isSupabaseConfigured: () => true,
  supabaseCircuitBreaker: {
    getStatus: () => ({
      state: "CLOSED",
      isOpen: false,
      consecutiveFailures: 0,
      lastFailureTime: null,
      lastErrorMessage: null,
      cooldownRemainingMs: 0,
    }),
  },
  testSupabaseConnection: async () => ({
    ok: true,
    latencyMs: 36,
  }),
}))

import {
  getPublicSystemStatus,
  resetPublicSystemStatusCache,
} from "@/lib/status/system-status"
import { getGitHubCacheStatus } from "@/lib/projects/github"

describe("Public System Status & Sanitization", () => {
  it("returns sanitized real service status without leaking secrets, URLs, or file paths", async () => {
    resetPublicSystemStatusCache()
    const status = await getPublicSystemStatus({ bypassCache: true })

    expect(["operational", "fallback", "degraded"]).toContain(status.overall)
    expect(status.services.map((s) => s.id)).toEqual(["supabase", "sqlite", "github"])
    expect(status.deploy.sha.length).toBeGreaterThan(0)
    expect(["Last deploy", "Last build"]).toContain(status.deploy.label)
    expect(status.searchIndexCount).toBeGreaterThan(0)

    const supabase = status.services.find((s) => s.id === "supabase")
    expect(supabase?.status).toBe("operational")
    expect(supabase?.latencyMs).toBe(36)

    const sqlite = status.services.find((s) => s.id === "sqlite")
    expect(sqlite?.status).toBe("operational")
    expect(typeof sqlite?.latencyMs).toBe("number")

    const serialized = JSON.stringify(status)
    expect(serialized).not.toContain("supabase.co")
    expect(serialized).not.toContain("SUPABASE_SERVICE_ROLE_KEY")
    expect(serialized).not.toContain("portfolio.db")
  })

  it("caches subsequent status reads within TTL window", async () => {
    resetPublicSystemStatusCache()
    const first = await getPublicSystemStatus()
    const second = await getPublicSystemStatus()
    expect(second.checkedAt).toBe(first.checkedAt)
  })

  it("reports GitHub cache state honestly without forcing outbound calls", () => {
    const gh = getGitHubCacheStatus()
    expect(["live", "cached", "fallback", "idle"]).toContain(gh.status)
    expect(typeof gh.cachedRepos).toBe("number")
    expect(gh.cacheTtlMinutes).toBe(60)
  })
})
