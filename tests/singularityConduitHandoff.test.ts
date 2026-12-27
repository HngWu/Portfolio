import { GlobalRegistrator } from "@happy-dom/global-registrator"
try {
  GlobalRegistrator.register()
} catch {}

import fs from "node:fs"
import path from "node:path"
import React from "react"
import { render } from "@testing-library/react"
import { describe, it, expect, beforeEach, mock } from "bun:test"

mock.module("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
  }),
}))

import { InitialLoaderOverlay } from "@/components/layout/InitialLoaderOverlay"
import { BentoGrid } from "@/components/bento/BentoGrid"
import { useSiteLoaderStore } from "@/store/useSiteLoaderStore"
import { usePerformanceStore } from "@/store/usePerformanceStore"
import {
  initGyroscope,
  drawGyroscope,
  triggerImplosion,
  disposeGyroscope,
  computeActEnvelopes,
  BOOT_DURATION_MS,
  INHALE_DURATION,
  ARC_DURATION,
  IRIS_DURATION,
  SETTLE_TAIL_MS,
  TOTAL_ENTRY_DURATION_MS,
  toGyroPalette,
} from "@/components/layout/gyroscope-engine"
import { resolveCanvasPalette } from "@/lib/theme-palette"

interface RecordedOp {
  type: "rect" | "arc" | "fill" | "stroke" | "moveTo" | "lineTo" | "clearRect" | "shadowBlur"
  args: unknown[]
}

function createMockCanvasContext() {
  const ops: RecordedOp[] = []
  let shadowBlurValue = 0
  let maxShadowBlur = 0
  let composite = "source-over"

  const grad = {
    addColorStop: () => {},
  }

  const ctx = {
    globalAlpha: 1,
    fillStyle: "#000",
    strokeStyle: "#000",
    lineWidth: 1,
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    shadowColor: "",
    get globalCompositeOperation() {
      return composite
    },
    set globalCompositeOperation(v: string) {
      composite = v
    },
    get shadowBlur() {
      return shadowBlurValue
    },
    set shadowBlur(v: number) {
      shadowBlurValue = v
      if (v > maxShadowBlur) maxShadowBlur = v
      ops.push({ type: "shadowBlur", args: [v] })
    },
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    setLineDash: () => {},
    beginPath: () => {},
    closePath: () => {},
    rect: (...args: unknown[]) => ops.push({ type: "rect", args }),
    arc: (...args: unknown[]) => ops.push({ type: "arc", args }),
    ellipse: () => {},
    moveTo: (...args: unknown[]) => ops.push({ type: "moveTo", args }),
    lineTo: (...args: unknown[]) => ops.push({ type: "lineTo", args }),
    quadraticCurveTo: () => {},
    fill: (...args: unknown[]) => ops.push({ type: "fill", args }),
    stroke: (...args: unknown[]) => ops.push({ type: "stroke", args }),
    fillRect: () => {},
    fillText: () => {},
    strokeText: () => {},
    clearRect: (...args: unknown[]) => ops.push({ type: "clearRect", args }),
    drawImage: () => {},
    createRadialGradient: () => grad,
    createLinearGradient: () => grad,
  } as unknown as CanvasRenderingContext2D

  return {
    ctx,
    ops,
    getMaxShadowBlur: () => maxShadowBlur,
    clearOps: () => {
      ops.length = 0
    },
  }
}

describe("gyroscope-engine Single-Shot Singularity Conduit", () => {
  const quickPalette = toGyroPalette(resolveCanvasPalette("legacy", "quick"))
  const deepPalette = toGyroPalette(resolveCanvasPalette("legacy", "deep"))
  const W = 1280
  const H = 720

  beforeEach(() => {
    // No shared global state
  })

  it("advances deterministically through booting -> inhaling -> arcing -> iris -> done", () => {
    const state = initGyroscope(W, H)
    const mock = createMockCanvasContext()
    const events: string[] = []

    expect(state.handoffPhase).toBe("booting")

    drawGyroscope(mock.ctx, state, 50, false, false, 0, W, H, quickPalette, false)
    expect(state.handoffPhase).toBe("booting")

    triggerImplosion(state, 360, 260, W, H)
    expect(state.handoffPhase).toBe("inhaling")

    const callbacks = {
      onImpact: (tx: number, ty: number) => {
        const sawEvenOdd = mock.ops.some((op) => op.type === "fill" && op.args[0] === "evenodd")
        expect(sawEvenOdd).toBe(true)
        events.push(`impact:${tx}:${ty}`)
      },
      onComplete: () => {
        events.push("complete")
      },
    }

    let now = 0
    const inhaleSteps = Math.ceil((INHALE_DURATION + 0.001) / 0.04)
    for (let i = 0; i < inhaleSteps; i++) {
      now += 40
      drawGyroscope(mock.ctx, state, 100, true, true, now, W, H, quickPalette, false, callbacks)
    }
    expect(state.handoffPhase).toBe("arcing")
    expect(events).toEqual([])

    mock.clearOps()
    const arcSteps = Math.ceil((ARC_DURATION + 0.02) / 0.04)
    for (let i = 0; i < arcSteps; i++) {
      now += 40
      drawGyroscope(mock.ctx, state, 100, true, true, now, W, H, quickPalette, false, callbacks)
      if (state.handoffPhase === "iris") break
    }
    expect(state.handoffPhase).toBe("iris")
    expect(events).toEqual(["impact:360:260"])

    let alive = true
    const irisSteps = Math.ceil((IRIS_DURATION + 0.1) / 0.04)
    for (let i = 0; i < irisSteps; i++) {
      now += 40
      alive = drawGyroscope(mock.ctx, state, 100, true, true, now, W, H, quickPalette, false, callbacks)
      if (!alive) break
    }
    expect(alive).toBe(false)
    expect(state.handoffPhase).toBe("done")
    expect(events).toEqual(["impact:360:260", "complete"])

    disposeGyroscope(state)
  })

  it("never sets shadowBlur above 0 across booting, inhaling, arcing, and iris", () => {
    const state = initGyroscope(W, H)
    const mock = createMockCanvasContext()
    let now = 0
    drawGyroscope(mock.ctx, state, 60, false, false, now, W, H, quickPalette, false)
    triggerImplosion(state, 360, 260, W, H)

    for (let i = 0; i < 40; i++) {
      now += 35
      const alive = drawGyroscope(mock.ctx, state, 100, true, true, now, W, H, quickPalette, false)
      if (!alive) break
    }

    expect(mock.getMaxShadowBlur()).toBe(0)
    disposeGyroscope(state)
  })

  it("draws circular evenodd iris in quick mode and hexagonal evenodd iris in deep mode", () => {
    const qState = initGyroscope(W, H)
    const qMock = createMockCanvasContext()
    qState.handoffPhase = "iris"
    qState.handoffTime = IRIS_DURATION * 0.4
    qState.targetAnchor = { x: 400, y: 300 }
    qState.maxIrisRadius = 1100
    qState.lastTime = 0
    drawGyroscope(qMock.ctx, qState, 100, true, true, 16, W, H, quickPalette, false)

    const qEvenOdd = qMock.ops.some((op) => op.type === "fill" && op.args[0] === "evenodd")
    const qArcCutout = qMock.ops.some(
      (op) => op.type === "arc" && op.args[0] === 400 && op.args[1] === 300 && op.args[5] === true
    )
    expect(qEvenOdd).toBe(true)
    expect(qArcCutout).toBe(true)
    disposeGyroscope(qState)

    const dState = initGyroscope(W, H)
    const dMock = createMockCanvasContext()
    dState.handoffPhase = "iris"
    dState.handoffTime = IRIS_DURATION * 0.4
    dState.targetAnchor = { x: 400, y: 300 }
    dState.maxIrisRadius = 1100
    dState.lastTime = 0
    drawGyroscope(dMock.ctx, dState, 100, true, true, 16, W, H, deepPalette, false)

    const dEvenOdd = dMock.ops.some((op) => op.type === "fill" && op.args[0] === "evenodd")
    const dArcCutout = dMock.ops.some(
      (op) => op.type === "arc" && op.args[0] === 400 && op.args[1] === 300 && op.args[5] === true
    )
    const dLineCount = dMock.ops.filter((op) => op.type === "lineTo").length
    expect(dEvenOdd).toBe(true)
    expect(dArcCutout).toBe(false)
    expect(dLineCount).toBeGreaterThanOrEqual(5)
    disposeGyroscope(dState)
  })

  it("disposeGyroscope clears offscreen sprite caches idempotently", () => {
    const state = initGyroscope(W, H)
    disposeGyroscope(state)
    expect(state.sprites).toBeNull()
    expect(() => disposeGyroscope(state)).not.toThrow()
  })

  it("budgets the 3-act cold-boot sequence to exactly 3000ms total to settled homepage", () => {
    const handoffMs = Math.round((INHALE_DURATION + ARC_DURATION + IRIS_DURATION) * 1000)
    expect(BOOT_DURATION_MS + handoffMs).toBe(2860)
    expect(BOOT_DURATION_MS + handoffMs + SETTLE_TAIL_MS).toBe(3000)
    expect(TOTAL_ENTRY_DURATION_MS).toBe(3000)
  })

  it("ramps sequential 3-act ring lock-in envelopes monotonically from 0 to 1", () => {
    const start = computeActEnvelopes(0, 0)
    expect(start.coreAlpha).toBe(0)
    expect(start.outerAlpha).toBe(0)
    expect(start.glyphAlpha).toBe(0)
    expect(start.gimbalAlpha).toBe(0)

    const beat1 = computeActEnvelopes(0.45, 0.25)
    expect(beat1.coreAlpha).toBe(1)
    expect(beat1.outerAlpha).toBeGreaterThan(0.5)
    expect(beat1.glyphAlpha).toBe(0)
    expect(beat1.gimbalAlpha).toBe(0)

    const beat2 = computeActEnvelopes(0.95, 0.50)
    expect(beat2.outerAlpha).toBe(1)
    expect(beat2.glyphAlpha).toBeGreaterThan(0.8)
    expect(beat2.gimbalAlpha).toBe(0)

    const beat3 = computeActEnvelopes(1.45, 0.78)
    expect(beat3.coreAlpha).toBe(1)
    expect(beat3.outerAlpha).toBe(1)
    expect(beat3.glyphAlpha).toBe(1)
    expect(beat3.gimbalAlpha).toBe(1)

    const handoff = computeActEnvelopes(0.1, 0.1, true)
    expect(handoff).toEqual({ coreAlpha: 1, outerAlpha: 1, glyphAlpha: 1, gimbalAlpha: 1 })
  })
})

describe("Hero3DTile anchor & PolyhedronCanvas 54-pyramid magnetic snap", () => {
  it("tags Hero3DTile container with data-hero-anchor", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "components/bento/tiles/Hero3DTile.tsx"),
      "utf8"
    )
    expect(src).toContain("data-hero-anchor")
  })

  it("removes the parent useEffect in PolyhedronCanvas that clobbers assemblyProgress on isLoaded", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "components/bento/tiles/PolyhedronCanvas.tsx"),
      "utf8"
    )
    expect(src).not.toMatch(/useEffect\(\(\)\s*=>\s*\{\s*sharedSpellState\.assemblyProgress\s*=\s*1\.0\s*\},\s*\[isLoaded\]\)/)
  })
})

describe("InitialLoaderOverlay Template Mode & ref-driven bar", () => {
  it("renders scaleX transform progress bar (no animated width) and resolves model ready quickly when 3D is disabled", async () => {
    useSiteLoaderStore.setState({
      progress: 0,
      isModelReady: false,
      isBootFinished: false,
      isLoaded: false,
      phase: "booting",
      heroAnchorRect: null,
    })
    usePerformanceStore.setState({ enable3DModel: false })

    const { container, unmount } = render(React.createElement(InitialLoaderOverlay))
    const bar = container.querySelector<HTMLElement>("[data-loader-progress-bar]")
    expect(bar).not.toBeNull()
    expect(bar?.style.transform).toBe("scaleX(0)")

    await new Promise((r) => setTimeout(r, 240))
    expect(useSiteLoaderStore.getState().isModelReady).toBe(true)

    unmount()
    usePerformanceStore.setState({ enable3DModel: true })
  })
})

describe("BentoGrid zero-blur radial wave", () => {
  it("never sets filter blur inline before or after load", () => {
    useSiteLoaderStore.setState({ isLoaded: false, phase: "booting", heroAnchorRect: null })
    const tree = React.createElement(
      BentoGrid,
      null,
      React.createElement("div", { "data-id": "hero-3d" }, "Hero"),
      React.createElement("div", { "data-id": "tile-2" }, "Tile 2")
    )
    const { container, rerender, unmount } = render(tree)

    const tilesBefore = Array.from(container.querySelectorAll<HTMLElement>("[data-id]"))
    for (const tile of tilesBefore) {
      expect(tile.style.filter).toBe("")
    }

    useSiteLoaderStore.setState({ isLoaded: true, phase: "igniting" })
    rerender(
      React.createElement(
        BentoGrid,
        null,
        React.createElement("div", { "data-id": "hero-3d" }, "Hero"),
        React.createElement("div", { "data-id": "tile-2" }, "Tile 2")
      )
    )

    const tilesAfter = Array.from(container.querySelectorAll<HTMLElement>("[data-id]"))
    for (const tile of tilesAfter) {
      expect(tile.style.filter).toBe("")
      expect(tile.style.opacity).toBe("")
    }

    const enteringGrid = container.querySelector<HTMLElement>("[data-grid-entering='true']")
    expect(enteringGrid).not.toBeNull()
    unmount()
  })
})
