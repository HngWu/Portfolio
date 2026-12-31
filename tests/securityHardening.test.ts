import { describe, it, expect, beforeEach, afterEach, mock } from "bun:test"
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { sanitizeHref } from "@/lib/utils/safe-url"
import { getMasterKey } from "@/lib/auth/crypto"

const mockSessions = new Map<string, { user_id: string; expires_at: string }>()

mock.module("@/lib/db", () => ({
  createActiveSessionDb: (row: { user_id: string; token_hash: string; expires_at: string }) => {
    mockSessions.set(row.token_hash, { user_id: row.user_id, expires_at: row.expires_at })
  },
  getActiveSessionByTokenHashDb: (tokenHash: string) => mockSessions.get(tokenHash) ?? null,
  deleteActiveSessionDb: (tokenHash: string) => {
    mockSessions.delete(tokenHash)
  },
  deleteUserActiveSessionsDb: (userId: string) => {
    for (const [k, v] of mockSessions.entries()) {
      if (v.user_id === userId) mockSessions.delete(k)
    }
  },
}))

describe("Security Hardening", () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    mockSessions.clear()
    process.env.ENCRYPTION_SECRET = "test-secret-key-for-security-tests"
    delete process.env.VERCEL
    delete process.env.AWS_LAMBDA_FUNCTION_NAME
  })

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it("sanitizeHref allows safe protocols and relative/hash paths while blocking dangerous schemes", () => {
    expect(sanitizeHref("https://github.com/HngWu")).toBe("https://github.com/HngWu")
    expect(sanitizeHref("http://example.com")).toBe("http://example.com")
    expect(sanitizeHref("mailto:hngwudev@gmail.com")).toBe("mailto:hngwudev@gmail.com")
    expect(sanitizeHref("tel:+6512345678")).toBe("tel:+6512345678")
    expect(sanitizeHref("/projects")).toBe("/projects")
    expect(sanitizeHref("#section")).toBe("#section")

    expect(sanitizeHref("javascript:alert(1)")).toBeUndefined()
    expect(sanitizeHref("JAVASCRIPT:alert(1)")).toBeUndefined()
    expect(sanitizeHref("data:text/html,<script>alert(1)</script>")).toBeUndefined()
    expect(sanitizeHref("vbscript:msgbox(1)")).toBeUndefined()
    expect(sanitizeHref("//evil.example/phish")).toBeUndefined()
    expect(sanitizeHref("")).toBeUndefined()
    expect(sanitizeHref(null)).toBeUndefined()
  })

  it("getMasterKey throws in production when ENCRYPTION_SECRET is missing", () => {
    delete process.env.ENCRYPTION_SECRET
    ;(process.env as Record<string, string | undefined>).NODE_ENV = "production"
    expect(() => getMasterKey()).toThrow("ENCRYPTION_SECRET")

    ;(process.env as Record<string, string | undefined>).NODE_ENV = "test"
    expect(getMasterKey().length).toBe(32)
  })

  it("validateSession revokes HMAC tokens immediately on local DB deletion and honours serverless mode", async () => {
    const { createSession, validateSession, revokeAllUserSessions } = await import("@/lib/auth/session")
    const token = await createSession("admin-1")

    // Active locally
    const active = await validateSession(token)
    expect(active).toEqual({ valid: true, userId: "admin-1" })

    // Tampered signature rejected
    expect((await validateSession(`${token}x`)).valid).toBe(false)

    // Revoked via active_sessions deletion
    await revokeAllUserSessions("admin-1")
    expect((await validateSession(token)).valid).toBe(false)

    // Re-registering expired DB row fails validation
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex")
    mockSessions.set(tokenHash, {
      user_id: "admin-1",
      expires_at: new Date(Date.now() - 10_000).toISOString(),
    })
    expect((await validateSession(token)).valid).toBe(false)
    expect(mockSessions.has(tokenHash)).toBe(false)

    // Serverless falls back to stateless HMAC signature verification
    process.env.VERCEL = "1"
    const serverlessCheck = await validateSession(token)
    expect(serverlessCheck).toEqual({ valid: true, userId: "admin-1" })
  })

  it("DB adapters use safeParseJson and do not retain raw JSON.parse on tile/item mapping", () => {
    const sqliteSrc = fs.readFileSync(path.join(process.cwd(), "lib/db/index.ts"), "utf8")
    const supabaseSrc = fs.readFileSync(path.join(process.cwd(), "lib/db/supabase.ts"), "utf8")
    expect(sqliteSrc).toContain("function safeParseJson")
    expect(sqliteSrc).toContain("content: safeParseJson(row.content, {})")
    expect(supabaseSrc).toContain("function safeParseJson")
    expect(supabaseSrc).toContain("content: safeParseJson(row.content, {})")
  })
})
