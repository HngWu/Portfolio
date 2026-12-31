import { describe, it, expect, mock } from "bun:test"
// @ts-expect-error -- bun:sqlite is runtime-provided by Bun
import { Database } from "bun:sqlite"

const sqliteDb = new Database("data/portfolio.db", { readonly: true })

let mockActiveProvider: "supabase" | "sqlite" = "supabase"
let mockSupabaseOk = true
let mockCircuitOpen = false

mock.module("@/lib/db", () => ({
  getActiveProvider: async () => mockActiveProvider,
  getDb: () => sqliteDb,
  isSupabaseConfigured: () => true,
  supabaseCircuitBreaker: {
    getStatus: () => ({
      state: mockCircuitOpen ? "OPEN" : "CLOSED",
      isOpen: mockCircuitOpen,
      consecutiveFailures: mockCircuitOpen ? 3 : 0,
      lastFailureTime: null,
      lastErrorMessage: null,
      cooldownRemainingMs: mockCircuitOpen ? 25000 : 0,
    }),
  },
  testSupabaseConnection: async () => ({
    ok: mockSupabaseOk,
    latencyMs: mockSupabaseOk ? 36 : undefined,
  }),
}))

import {
  getPublicSystemStatus,
  resetPublicSystemStatusCache,
} from "@/lib/status/system-status"
import { getGitHubCacheStatus } from "@/lib/projects/github"

describe("Public System Status & Sanitization", () => {
  it("returns only the active Supabase database when Supabase is primary and healthy", async () => {
    mockActiveProvider = "supabase"
    mockSupabaseOk = true
    mockCircuitOpen = false
    resetPublicSystemStatusCache()

    const status = await getPublicSystemStatus({ bypassCache: true })

    expect(status.overall).toBe("operational")
    expect(status.activeProvider).toBe("supabase")
    expect(status.services.map((s) => s.id)).toEqual(["supabase", "github"])
    expect(status.deploy.sha.length).toBeGreaterThan(0)
    expect(["Last deploy", "Last build"]).toContain(status.deploy.label)
    expect(status.searchIndexCount).toBeGreaterThan(0)

    const supabase = status.services.find((s) => s.id === "supabase")
    expect(supabase?.status).toBe("operational")
    expect(supabase?.detail).toBe("Primary")
    expect(supabase?.latencyMs).toBe(36)

    const serialized = JSON.stringify(status)
    expect(serialized).not.toContain("supabase.co")
    expect(serialized).not.toContain("SUPABASE_SERVICE_ROLE_KEY")
    expect(serialized).not.toContain("portfolio.db")
  })

  it("returns only SQLite WAL when sqlite is the configured active database", async () => {
    mockActiveProvider = "sqlite"
    mockSupabaseOk = true
    mockCircuitOpen = false
    resetPublicSystemStatusCache()

    const status = await getPublicSystemStatus({ bypassCache: true })

    expect(status.overall).toBe("operational")
    expect(status.activeProvider).toBe("sqlite")
    expect(status.services.map((s) => s.id)).toEqual(["sqlite", "github"])

    const sqlite = status.services.find((s) => s.id === "sqlite")
    expect(sqlite?.status).toBe("operational")
    expect(sqlite?.detail).toBe("Primary")
    expect(typeof sqlite?.latencyMs).toBe("number")
  })

  it("switches the reported database to SQLite fallback when Supabase is unreachable", async () => {
    mockActiveProvider = "supabase"
    mockSupabaseOk = false
    mockCircuitOpen = false
    resetPublicSystemStatusCache()

    const status = await getPublicSystemStatus({ bypassCache: true })

    expect(status.overall).toBe("fallback")
    expect(status.activeProvider).toBe("sqlite")
    expect(status.services.map((s) => s.id)).toEqual(["sqlite", "github"])

    const sqlite = status.services.find((s) => s.id === "sqlite")
    expect(sqlite?.detail).toBe("Fallback active")
  })

  it("caches subsequent status reads within TTL window", async () => {
    mockActiveProvider = "supabase"
    mockSupabaseOk = true
    mockCircuitOpen = false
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
