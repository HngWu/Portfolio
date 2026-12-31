import { describe, it, expect } from "bun:test"
import {
  resolveCanvasPalette,
  resolveThemePair,
  lerpHex,
  hexToRgbString,
  buildPreHydrationThemeScript,
  PRE_HYDRATION_THEME_SCRIPT,
} from "@/lib/theme-palette"
import { initCollapse } from "@/components/layout/core-collapse"
import {
  initGyroscope,
  triggerPulse,
  toGyroPalette,
  QUICK_RUNES,
  DEEP_HEXTECH_GLYPHS,
  drawGyroscope,
} from "@/components/layout/gyroscope-engine"
import { singularityRenderer } from "@/components/layout/transitions/renderSingularity"
import { arcaneRenderer } from "@/components/layout/transitions/renderArcane"
import { blueprintRenderer } from "@/components/layout/transitions/renderBlueprint"
import { matrixRenderer } from "@/components/layout/transitions/renderMatrix"
import { cleanLiftRenderer } from "@/components/layout/transitions/renderCleanLift"
import type { ThemeId, ViewMode } from "@/store/useThemeStore"

const THEMES: ThemeId[] = ["legacy", "emerald", "frozen"]
const MODES: ViewMode[] = ["quick", "deep"]
const HEX_RE = /^#[0-9A-F]{6}$/
const RGB_RE = /^\d{1,3},\s*\d{1,3},\s*\d{1,3}$/

function createMockCanvasCtx() {
  const fillTexts: string[] = []
  const gradStops: string[] = []
  const ctx = {
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    ellipse: () => {},
    rect: () => {},
    stroke: () => {},
    fill: () => {},
    fillRect: () => {},
    clearRect: () => {},
    setLineDash: () => {},
    fillText: (text: string) => {
      fillTexts.push(text)
    },
    strokeText: () => {},
    quadraticCurveTo: () => {},
    createRadialGradient: () => ({
      addColorStop: (_offset: number, color: string) => {
        gradStops.push(color)
      },
    }),
    createLinearGradient: () => ({
      addColorStop: (_offset: number, color: string) => {
        gradStops.push(color)
      },
    }),
    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textAlign: "",
    textBaseline: "",
    shadowColor: "",
    shadowBlur: 0,
  } as unknown as CanvasRenderingContext2D
  return { ctx, fillTexts, gradStops }
}

describe("lib/theme-palette (true theme, no obsidian)", () => {
  it("resolves valid memoized palettes for all 6 (theme, mode) combinations", () => {
    for (const theme of THEMES) {
      for (const mode of MODES) {
        const pal = resolveCanvasPalette(theme, mode)
        expect(pal.theme).toBe(theme)
        expect(pal.mode).toBe(mode)
        expect(pal.themeLabel.length).toBeGreaterThan(0)
        expect(pal.voidBg).toMatch(HEX_RE)
        expect(pal.voidBgRgb).toMatch(RGB_RE)
        expect(pal.surface).toMatch(HEX_RE)
        expect(pal.surfaceRgb).toMatch(RGB_RE)
        expect(pal.glassBg.length).toBeGreaterThan(0)
        expect(pal.primary).toMatch(HEX_RE)
        expect(pal.accent).toMatch(HEX_RE)
        expect(pal.accentBright).toMatch(HEX_RE)
        expect(pal.accentDeep).toMatch(HEX_RE)
        expect(pal.accentSoft).toMatch(HEX_RE)
        expect(pal.secondary).toMatch(HEX_RE)
        expect(pal.text).toMatch(HEX_RE)
        expect(pal.accentRgb).toMatch(RGB_RE)
        expect(pal.accentBrightRgb).toMatch(RGB_RE)
        expect(pal.secondaryRgb).toMatch(RGB_RE)
        expect(resolveCanvasPalette(theme, mode)).toBe(pal)
      }
    }
  })

  it("uses theme --bg-void in quick mode and previous obsidian #06080E in deep dive mode", () => {
    expect(resolveCanvasPalette("legacy", "quick").voidBg).toBe("#080808")
    expect(resolveCanvasPalette("emerald", "quick").voidBg).toBe("#0B2E20")
    expect(resolveCanvasPalette("emerald", "quick").voidBgRgb).toBe("11, 46, 32")
    expect(resolveCanvasPalette("frozen", "quick").voidBg).toBe("#07240F")
    expect(resolveCanvasPalette("legacy", "deep").voidBg).toBe("#06080E")
    expect(resolveCanvasPalette("emerald", "deep").voidBg).toBe("#06080E")
    expect(resolveCanvasPalette("frozen", "deep").voidBg).toBe("#06080E")
    expect(resolveCanvasPalette("frozen", "deep").voidBgRgb).toBe("6, 8, 14")
  })

  it("interpolates and clamps hex colors with lerpHex", () => {
    expect(lerpHex("#000000", "#FFFFFF", 0)).toBe("#000000")
    expect(lerpHex("#000000", "#FFFFFF", 1)).toBe("#FFFFFF")
    expect(lerpHex("#000000", "#FFFFFF", -1)).toBe("#000000")
    expect(lerpHex("#000000", "#FFFFFF", 2)).toBe("#FFFFFF")
    expect(lerpHex("#000000", "#FFFFFF", 0.5)).toBe("#808080")
    expect(hexToRgbString("#09BBC8")).toBe("9, 187, 200")
  })

  it("resolves mixed-theme pairs accurately for mode toggle transitions", () => {
    const pair = resolveThemePair("quick", "deep", {
      from: "emerald",
      to: "frozen",
    })
    expect(pair.from.theme).toBe("emerald")
    expect(pair.from.themeLabel).toBe("Emerald & Gold")
    expect(pair.from.accent).toBe("#D4AF37")
    expect(pair.to.theme).toBe("frozen")
    expect(pair.to.themeLabel).toBe("Frozen Water")
    expect(pair.to.accent).toBe("#09BBC8")
  })

  it("threads palette through core-collapse and all 5 transition renderers", () => {
    const pair = resolveThemePair("quick", "deep", { from: "emerald", to: "frozen" })
    const collapse = initCollapse("gold-to-blue", 1280, 720, pair)
    expect(collapse.fromPalette).toBe(pair.from)
    expect(collapse.toPalette).toBe(pair.to)
    expect(collapse.lastTime).toBeNull()

    const origin = { x: 640, y: 360 }
    expect(singularityRenderer.initState("deep", 1280, 720, origin, pair.to).palette).toBe(pair.to)
    expect(arcaneRenderer.initState("deep", 1280, 720, origin, pair.to).palette).toBe(pair.to)
    expect(blueprintRenderer.initState("deep", 1280, 720, origin, pair.to).palette).toBe(pair.to)
    expect(matrixRenderer.initState("deep", 1280, 720, origin, pair.to).palette).toBe(pair.to)
    expect(cleanLiftRenderer.initState("deep", 1280, 720, origin, pair.to).palette).toBe(pair.to)
  })

  it("builds pre-hydration script with server defaults and true --bg-void tokens (no obsidian)", () => {
    const script = buildPreHydrationThemeScript({ quick: "emerald", deep: "frozen" })
    expect(script).toContain("quick:'emerald'")
    expect(script).toContain("deep:'frozen'")
    expect(script).toContain("theme-storage")
    expect(script).toContain("--bg-void")
    expect(script).toContain("#0B2E20")
    expect(script).toContain("#07240F")
    expect(script).toContain("#080808")
    expect(script).toContain("#06080E")
    expect(script).not.toContain("--loader-obsidian")
    expect(PRE_HYDRATION_THEME_SCRIPT).toContain("--bg-void")
  })
})

describe("gyroscope-engine interactivity & mode glyphs", () => {
  it("spawns ripple, sparks, and spin energy on triggerPulse", () => {
    const state = initGyroscope(1280, 720)
    const pal = toGyroPalette(resolveCanvasPalette("emerald", "quick"))
    expect(state.ripples.length).toBe(0)
    expect(state.burstEnergy).toBe(0)

    triggerPulse(state, 400, 300, pal, true)
    expect(state.ripples.length).toBe(1)
    expect(state.ripples[0].x).toBe(400)
    expect(state.ripples[0].y).toBe(300)
    expect(state.burstEnergy).toBeGreaterThan(0)
    expect(state.shockwaveParticles.length).toBeGreaterThan(0)
  })

  it("renders Elder Futhark runes in quick mode and Hextech glyphs in deep mode", () => {
    const { ctx: quickCtx, fillTexts: quickTexts } = createMockCanvasCtx()
    const quickState = initGyroscope(1280, 720)
    quickState.displayProgress = 55
    const quickPal = toGyroPalette(resolveCanvasPalette("emerald", "quick"))
    drawGyroscope(quickCtx, quickState, 55, false, false, 1000, 1280, 720, quickPal, false)
    expect(quickTexts.some((t) => QUICK_RUNES.includes(t as (typeof QUICK_RUNES)[number]))).toBe(true)

    const { ctx: deepCtx, fillTexts: deepTexts } = createMockCanvasCtx()
    const deepState = initGyroscope(1280, 720)
    deepState.displayProgress = 55
    const deepPal = toGyroPalette(resolveCanvasPalette("frozen", "deep"))
    drawGyroscope(deepCtx, deepState, 55, false, false, 1000, 1280, 720, deepPal, false)
    expect(deepTexts.some((t) => DEEP_HEXTECH_GLYPHS.includes(t as (typeof DEEP_HEXTECH_GLYPHS)[number]))).toBe(true)
  })

  it("fires staged milestone lock-in flares at 25 / 50 / 75 / 95+", () => {
    const { ctx } = createMockCanvasCtx()
    const state = initGyroscope(1280, 720)
    const pal = toGyroPalette(resolveCanvasPalette("frozen", "deep"))

    drawGyroscope(ctx, state, 10, false, false, 1000, 1280, 720, pal, false)
    expect(state.lastMilestone).toBe(0)

    drawGyroscope(ctx, state, 28, false, false, 1016, 1280, 720, pal, false)
    expect(state.lastMilestone).toBe(1)
    expect(state.ripples.length).toBe(1)

    drawGyroscope(ctx, state, 55, false, false, 1032, 1280, 720, pal, false)
    expect(state.lastMilestone).toBe(2)

    drawGyroscope(ctx, state, 80, false, false, 1048, 1280, 720, pal, false)
    expect(state.lastMilestone).toBe(3)

    drawGyroscope(ctx, state, 96, true, true, 1064, 1280, 720, pal, false)
    expect(state.lastMilestone).toBe(4)
  })
})
