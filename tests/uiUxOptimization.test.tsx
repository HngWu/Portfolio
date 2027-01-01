import { describe, it, expect, mock } from "bun:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import fs from "node:fs"
import path from "node:path"

mock.module("next/navigation", () => ({
  useRouter: () => ({ push: mock(() => {}), prefetch: mock(() => {}) }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}))

describe("UI/UX Optimization Regressions", () => {
  it("resolves canonical project slugs matching projects.meta.json", async () => {
    const { resolveProjectSlug } = await import("@/lib/content/utils")
    expect(resolveProjectSlug("TriviaDuel")).toBe("trivia-duel")
    expect(resolveProjectSlug("SecureAsset")).toBe("secure-asset")
    expect(resolveProjectSlug("Interactive Bento Portfolio")).toBe("portfolio")
    expect(resolveProjectSlug("Custom Admin App")).toBe("custom-admin-app")
  })

  it("ignores slogan marks like 'Always Iterating · Always Improving' in resolveCandidateName while preserving human names", async () => {
    const { resolveCandidateName } = await import("@/lib/content/utils")
    expect(resolveCandidateName({ mark: "Always Iterating · Always Improving" })).toBe("Tan Hng Wu")
    expect(resolveCandidateName({ mark: "Always Iterating · Always Improving" }, "Custom Candidate")).toBe("Custom Candidate")
    expect(resolveCandidateName({ mark: "Alex Mercer" })).toBe("Alex Mercer")
  })

  it("includes /about, /cv and hyphenated project slugs in search config and portfolio module", async () => {
    const { SEARCHABLE_CONTENT } = await import("@/lib/search")
    const staticPaths = SEARCHABLE_CONTENT.map((r: { path: string }) => r.path)
    expect(staticPaths).toContain("/about")
    expect(staticPaths).toContain("/cv")
    expect(staticPaths).toContain("/projects/trivia-duel")
    expect(staticPaths).toContain("/projects/secure-asset")
    expect(staticPaths).not.toContain("/projects/triviaduel")
    expect(staticPaths).not.toContain("/projects/secureasset")

    const portfolioSrc = fs.readFileSync(path.join(process.cwd(), "lib/content/portfolio.ts"), "utf8")
    expect(portfolioSrc).toContain('path: "/about"')
    expect(portfolioSrc).toContain('path: "/cv"')
    expect(portfolioSrc).toContain("resolveProjectSlug(")
  })

  it("ensures seeded skill architecture has no broken internal project or experience URLs", async () => {
    const { SEED_SKILLS_ARCHITECTURE } = await import("@/lib/skills/seed-architecture-data")
    const serialized = JSON.stringify(SEED_SKILLS_ARCHITECTURE)
    expect(serialized).not.toContain("/projects/triviaduel")
    expect(serialized).not.toContain("/projects/interactivebentoportfolio")
  })

  it("categorizes DevOps and AI technologies separately from Databases in terminalCommands", async () => {
    const { CATEGORY_MAP } = await import("@/lib/cli/terminalCommands")
    expect(CATEGORY_MAP["OpenShift"]).not.toBe("Databases")
    expect(CATEGORY_MAP["Jenkins"]).not.toBe("Databases")
    expect(CATEGORY_MAP["Gemini AI"]).not.toBe("Databases")
  })

  it("balances 2x2 stat cards across 6-column tablet grid in getSizeClasses", async () => {
    const { getSizeClasses } = await import("@/lib/utils")
    expect(getSizeClasses("2x2", false)).toContain("md:col-span-2")
    expect(getSizeClasses("2x2", true)).toContain("md:col-span-2")
  })

  it("marks /test and /transition-lab routes as non-indexable", async () => {
    const testLayout = await import("@/app/(public)/test/layout")
    const transitionLayout = await import("@/app/(public)/transition-lab/layout")
    expect(testLayout.metadata.robots).toEqual({ index: false, follow: false })
    expect(transitionLayout.metadata.robots).toEqual({ index: false, follow: false })
  })

  it("renders branded not-found boundary and interactive skip button in InitialLoaderOverlay", async () => {
    const NotFound = (await import("@/app/not-found")).default
    const notFoundHtml = renderToStaticMarkup(React.createElement(NotFound))
    expect(notFoundHtml).toContain("404")
    expect(notFoundHtml).toContain("Return to Hub")

    const loaderSrc = fs.readFileSync(
      path.join(process.cwd(), "components/layout/InitialLoaderOverlay.tsx"),
      "utf8"
    )
    expect(loaderSrc).toContain("<button")
    expect(loaderSrc).toContain('aria-label="Skip boot sequence"')
  })

  it("prevents AwardTile and EasterEggTile from showing placeholder deep dive copy", async () => {
    const { useViewModeStore } = await import("@/store/useViewModeStore")
    const { useIgniteStore } = await import("@/store/useIgniteStore")
    useViewModeStore.setState({ mode: "deep" })
    useIgniteStore.setState({ isIgnited: true })

    const { AwardTile } = await import("@/components/bento/tiles/AwardTile")
    const awardHtml = renderToStaticMarkup(
      React.createElement(AwardTile, {
        id: "award-1",
        size: "3x3",
        content: { name: "WorldSkills", issuer: "WorldSkills", date: "2025", desc: "Silver" },
      })
    )
    expect(awardHtml).not.toContain("Deep dive content coming soon.")

    const { EasterEggTile } = await import("@/components/bento/tiles/EasterEggTile")
    const eggHtml = renderToStaticMarkup(React.createElement(EasterEggTile, {}))
    expect(eggHtml).not.toContain("Deep dive content coming soon.")

    useViewModeStore.setState({ mode: "quick" })
  })
})
