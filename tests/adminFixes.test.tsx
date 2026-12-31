import { describe, it, expect, mock, beforeEach } from "bun:test"
import React from "react"
import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"

let mockCookieStore: Record<string, string | undefined> = {}

mock.module("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      mockCookieStore[name] ? { name, value: mockCookieStore[name]! } : undefined,
    set: (name: string, value: string) => {
      mockCookieStore[name] = value
    },
    delete: (name: string) => {
      delete mockCookieStore[name]
    },
  }),
}))

mock.module("next/cache", () => ({
  revalidatePath: mock(() => {}),
}))

mock.module("next/navigation", () => ({
  useRouter: () => ({ push: mock(() => {}), refresh: mock(() => {}), prefetch: mock(() => {}) }),
  usePathname: () => "/admin",
  useSearchParams: () => new URLSearchParams(),
  redirect: mock((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

describe("Admin Bug Fixes & Regressions", () => {
  beforeEach(() => {
    mockCookieStore = {}
  })

  it("login page uses React 19 useActionState with <form action> and never catches NEXT_REDIRECT as an error banner", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "app/admin/login/page.tsx"),
      "utf8"
    )
    expect(src).toContain("useActionState(loginAction")
    expect(src).toContain("<form action={formAction}")
    expect(src).not.toContain("catch (err)")
    expect(src).toContain('autoComplete="email"')
    expect(src).toContain('autoComplete="current-password"')
  })

  it("AdminHeader renders DatabaseSyncModal outside backdrop-blur <header> and DatabaseSyncModal portals to document.body", () => {
    const headerSrc = fs.readFileSync(
      path.join(process.cwd(), "components/admin/AdminHeader.tsx"),
      "utf8"
    )
    const headerCloseIdx = headerSrc.indexOf("</header>")
    const modalIdx = headerSrc.indexOf("<DatabaseSyncModal")
    expect(headerCloseIdx).toBeGreaterThan(-1)
    expect(modalIdx).toBeGreaterThan(headerCloseIdx)

    const modalSrc = fs.readFileSync(
      path.join(process.cwd(), "components/admin/DatabaseSyncModal.tsx"),
      "utf8"
    )
    expect(modalSrc).toContain("createPortal(modalContent, document.body)")
    expect(modalSrc).toContain('role="dialog"')
    expect(modalSrc).toContain('aria-modal="true"')
    expect(modalSrc).toContain("incrementDataVersion()")
    expect(modalSrc).not.toContain("animate-[spin_4s_linear_infinite]")
  })

  it("Add Route Rule modal in /admin/transitions portals to document.body with dialog ARIA attributes", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "app/admin/(dashboard)/transitions/page.tsx"),
      "utf8"
    )
    expect(src).toContain("createPortal(")
    expect(src).toContain("document.body")
    expect(src).toContain('role="dialog"')
    expect(src).toContain('aria-modal="true"')
    expect(src).toContain("setStoreRules(rules)")
  })

  it("mutating server actions reject unauthenticated requests", async () => {
    const { updateTile, createTile, deleteTile, updateTiles } = await import("@/app/actions/tiles")
    const { updateConfig } = await import("@/app/actions/config")
    const { createDetailedItem, updateDetailedItem, deleteDetailedItem } = await import("@/app/actions/detailed-items")
    const { createProject, updateProject, deleteProject } = await import("@/app/actions/projects")
    const { savePageTransitions, resetPageTransitionsToDefaults } = await import("@/app/actions/page-transitions")
    const { saveVaultConfigAction, resetVaultConfigAction } = await import("@/app/actions/vault")

    await expect(createTile({ type: "stat", size: "2x2", content: {} })).rejects.toThrow("Unauthorized")
    await expect(updateTile("fake-id", { is_hidden: true })).rejects.toThrow("Unauthorized")
    await expect(updateTiles([])).rejects.toThrow("Unauthorized")
    await expect(deleteTile("fake-id")).rejects.toThrow("Unauthorized")
    await expect(updateConfig("theme", {})).rejects.toThrow("Unauthorized")
    await expect(createDetailedItem({ type: "project", title: "X" })).rejects.toThrow("Unauthorized")
    await expect(updateDetailedItem("fake-id", { title: "Y" })).rejects.toThrow("Unauthorized")
    await expect(deleteDetailedItem("fake-id")).rejects.toThrow("Unauthorized")
    await expect(
      createProject({ name: "X", description: "", tech_stack: [], github_url: "", live_url: "", featured: false })
    ).rejects.toThrow("Unauthorized")
    await expect(updateProject("fake-id", { name: "Y" })).rejects.toThrow("Unauthorized")
    await expect(deleteProject("fake-id")).rejects.toThrow("Unauthorized")
    await expect(savePageTransitions([])).rejects.toThrow("Unauthorized")
    await expect(resetPageTransitionsToDefaults()).rejects.toThrow("Unauthorized")

    const vaultSaveRes = await saveVaultConfigAction({ folders: [] })
    expect(vaultSaveRes.success).toBe(false)
    expect(vaultSaveRes.message).toContain("Unauthorized")
    const vaultResetRes = await resetVaultConfigAction()
    expect(vaultResetRes.success).toBe(false)
  })

  it("vault reset handler verifies server action success before resetting local UI state", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "app/admin/(dashboard)/vault/page.tsx"),
      "utf8"
    )
    expect(src).toContain("const res = await resetVaultConfigAction()")
    expect(src).toContain("if (!res.success)")
  })

  it("TileTypeForm preserves raw draft for comma-separated tech stack and does not snap cleared deep dive fields", async () => {
    const { TileTypeForm } = await import("@/components/admin/form/TileTypeForm")
    const heroHtml = renderToStaticMarkup(
      React.createElement(TileTypeForm, {
        type: "hero",
        content: { role: "Engineer", mark: "Mark", description: "Quick bio text" },
        deepDive: { description: "" },
        onChangeContent: () => {},
        onChangeDeepDive: () => {},
      })
    )
    expect(heroHtml).toContain('placeholder="Quick bio text"')
    expect(heroHtml).toContain("></textarea>")

    const src = fs.readFileSync(
      path.join(process.cwd(), "components/admin/form/TileTypeForm.tsx"),
      "utf8"
    )
    expect(src).toContain("ProjectTechStackInput")
    expect(src).toContain("Project Showcase Items")
  })

  it("lib/db/sync.ts checks mirror prune error responses and guards against empty SQLite pushes", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "lib/db/sync.ts"), "utf8")
    expect(src).toContain("if (localTiles.length === 0 && !options?.allowEmpty)")
    expect(src).toContain("if (remoteTilesErr)")
    expect(src).toContain("if (deleteTilesErr)")
    expect(src).toContain("if (remoteDetailedErr)")
    expect(src).toContain("if (deleteDetailedErr)")
  })

  it("ToastContainer wraps long messages cleanly and exposes live region roles", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "components/admin/Toast.tsx"),
      "utf8"
    )
    expect(src).toContain("break-words")
    expect(src).not.toContain("truncate")
    expect(src).toContain('aria-live="polite"')
    expect(src).toContain('toast.type === "error" ? "alert" : "status"')
  })

  it("GlassCard applies contentClassName to inner flex wrapper so admin space-y/row layouts work", async () => {
    const { GlassCard } = await import("@/components/ui/GlassCard")
    const html = renderToStaticMarkup(
      React.createElement(
        GlassCard,
        { interactive: false, className: "p-6", contentClassName: "space-y-6" },
        React.createElement("div", null, "Header"),
        React.createElement("form", null, "Body")
      )
    )
    expect(html).toContain('class="relative z-10 flex h-full w-full flex-col space-y-6"')
  })
})
