import { GlobalRegistrator } from "@happy-dom/global-registrator"
try {
  GlobalRegistrator.register()
} catch {}

import fs from "node:fs"
import path from "node:path"
import { describe, it, expect, beforeEach, mock } from "bun:test"
import React from "react"
import { render } from "@testing-library/react"
import { BentoGrid } from "@/components/bento/BentoGrid"
import { InitialLoaderOverlay } from "@/components/layout/InitialLoaderOverlay"
import { useSiteLoaderStore } from "@/store/useSiteLoaderStore"

// Mock next/navigation
let currentPathname = "/"
mock.module("next/navigation", () => ({
  usePathname: () => currentPathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {}
  })
}))

describe("Initial Loader & Bento Grid Static Occlusion Suite", () => {
  beforeEach(() => {
    currentPathname = "/"
    // Reset loader store to default booting state
    useSiteLoaderStore.setState({
      progress: 0,
      isModelReady: false,
      isBootFinished: false,
      isLoaded: false,
      phase: "booting",
      heroAnchorRect: null
    })
  })

  it("keeps BentoGrid hidden until it is loaded without fading the grid opacity", () => {
    const { container } = render(
      <BentoGrid>
        <div data-id="tile-1">Tile 1</div>
      </BentoGrid>
    )

    // The gridRef container wrapping the tiles
    const gridContainer = Array.from(container.querySelectorAll("div")).find((element) =>
      element.classList.contains("invisible")
    )
    expect(gridContainer).not.toBeNull()
    expect(gridContainer?.className).toContain("invisible")
    expect(gridContainer?.className).toContain("pointer-events-none")
    expect(gridContainer?.className).not.toContain("transition-opacity")
    expect(gridContainer?.className).not.toContain("opacity-0")
    expect(container.querySelector<HTMLElement>("[data-id='tile-1']")?.style.opacity).toBe("")
  })

  it("shows BentoGrid immediately when isLoaded is true", () => {
    useSiteLoaderStore.setState({ isLoaded: true, phase: "settled" })

    const { container } = render(
      <BentoGrid>
        <div data-id="tile-1">Tile 1</div>
      </BentoGrid>
    )

    const gridContainer = Array.from(container.querySelectorAll("div")).find((element) =>
      element.classList.contains("visible")
    )
    expect(gridContainer).not.toBeNull()
    expect(gridContainer?.className).toContain("visible")
    expect(gridContainer?.className).not.toContain("invisible")
    expect(gridContainer?.className).not.toContain("transition-opacity")
    expect(gridContainer?.className).not.toContain("opacity-100")
    expect(container.querySelector<HTMLElement>("[data-id='tile-1']")?.style.opacity).toBe("")
  })

  it("renders InitialLoaderOverlay with solid blocking backdrop veil and minimalist percentage readout in booting phase", () => {
    const { container } = render(<InitialLoaderOverlay />)

    // Verify outer overlay container
    const overlay = container.querySelector(".fixed.inset-0")
    expect(overlay).not.toBeNull()
    expect(overlay?.className).toContain("z-[10002]")

    // Verify blocking veil element uses true theme --bg-void (no obsidian darkening)
    const veil = container.querySelector<HTMLElement>("[data-loader-veil]")
    expect(veil).not.toBeNull()
    expect(veil?.className).toContain("opacity-100")
    expect(veil?.style.backgroundColor).toContain("--bg-void")
    expect(veil?.style.backgroundColor).not.toContain("--loader-obsidian")

    // Verify minimalist HUD shows only numeric percentage and accessible skip control
    const hud = container.textContent ?? ""
    expect(hud).toContain("%")
    expect(hud).not.toContain("CALIBRATING CELESTIAL ORRERY")
    expect(hud).not.toContain("HEXTECH CORE")
    expect(hud).not.toContain("Tap anywhere")
    const skipBtn = container.querySelector('button[aria-label="Skip boot sequence"]')
    expect(skipBtn).not.toBeNull()
  })

  it("returns null on subpages when pathname is not root '/'", () => {
    currentPathname = "/cv"
    const { container } = render(<InitialLoaderOverlay />)
    expect(container.firstChild).toBeNull()
  })

  it("pauses ArcaneBackground loop until loader phase reaches 'settled' and warms up Hero3D cleanly", () => {
    const loopSrc = fs.readFileSync(path.join(process.cwd(), "hooks/useArcaneLoop.ts"), "utf8")
    expect(loopSrc).toContain("return phase !== 'settled'")
    expect(loopSrc).toContain("canvas.style.transition = 'opacity 450ms ease-out'")

    const polySrc = fs.readFileSync(
      path.join(process.cwd(), "components/bento/tiles/PolyhedronCanvas.tsx"),
      "utf8"
    )
    expect(polySrc).toContain("function SceneWarmer()")
    expect(polySrc).toContain("compileAsync")
    expect(polySrc).toContain('loaderPhase !== "booting"')
  })
})
