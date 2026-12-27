/**
 * Gyroscope Engine — Interactive, True-Theme 2D Canvas Physics & Render Pipeline
 *
 * Single-Shot Singularity Conduit architecture:
 * - Zero ctx.shadowBlur in hot paths (double-pass additive halos + cached glow sprite)
 * - Offscreen-cached nebula wash blitted once per frame with sinusoidal parallax
 * - Deterministic handoff state machine: booting -> inhaling -> arcing -> iris -> done
 * - Single-pass evenodd radial iris peel (circle in quick, chamfered hex in deep)
 * - Mode-aware orbit glyphs (Elder Futhark runes in quick, Hextech glyphs in deep)
 */

import { resolveCanvasPalette, type ThemeCanvasPalette } from "@/lib/theme-palette"

export type HandoffPhase = "booting" | "inhaling" | "arcing" | "iris" | "done"

export interface HandoffCallbacks {
  onImpact?: (targetX: number, targetY: number) => void
  onComplete?: () => void
}

export const BOOT_DURATION_MS = 1850
export const INHALE_DURATION = 0.22
export const ARC_DURATION = 0.23
export const IRIS_DURATION = 0.56
export const SETTLE_TAIL_MS = 140
export const TOTAL_ENTRY_DURATION_MS =
  BOOT_DURATION_MS +
  Math.round((INHALE_DURATION + ARC_DURATION + IRIS_DURATION) * 1000) +
  SETTLE_TAIL_MS

export interface ActEnvelopes {
  coreAlpha: number
  outerAlpha: number
  glyphAlpha: number
  gimbalAlpha: number
}

export interface GyroPalette {
  mode: "quick" | "deep"
  primary: string
  primaryRgb: string
  accent: string
  accentRgb: string
  accentBright: string
  accentBrightRgb?: string
  accentDeep?: string
  accentDeepRgb?: string
  accentSoft?: string
  accentSoftRgb?: string
  secondary: string
  secondaryRgb?: string
  tertiary: string
  glowRgb: string
  voidBg?: string
  voidBgRgb?: string
  surface?: string
  surfaceRgb?: string
  text?: string
}

export interface GyroParticle {
  distance: number
  angle: number
  speed: number
  spiralSpeed: number
  size: number
  alpha: number
  hue: "primary" | "accent" | "secondary" | "white"
}

export interface AmbientMote {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  phase: number
  isBright: boolean
}

export interface GyroRipple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
  colorRgb: string
  secondaryRgb: string
}

export interface ShockwaveParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  color: string
}

export interface GyroPointer {
  x: number
  y: number
  active: boolean
  hoverCore: number
}

export interface GyroSpriteBank {
  glowCanvas: HTMLCanvasElement | null
  glowKey: string
  nebulaCanvas: HTMLCanvasElement | null
  nebulaKey: string
  ticksCanvas: HTMLCanvasElement | null
  ticksKey: string
  glyphsDimCanvas: HTMLCanvasElement | null
  glyphsLitCanvas: HTMLCanvasElement | null
  glyphsKey: string
}

export interface GyroscopeState {
  outerAngle: number
  runicAngle: number
  gimbalPitch: number
  gimbalYaw: number
  particles: GyroParticle[]
  ambientMotes: AmbientMote[]
  ripples: GyroRipple[]
  shockwaveActive: boolean
  shockwaveProgress: number
  shockwaveParticles: ShockwaveParticle[]
  overchargeIntensity: number
  burstEnergy: number
  pulsePhase: number
  lastMilestone: number
  milestoneFlash: number
  implosionActive: boolean
  implosionStartTime: number | null
  implosionProgress: number
  handoffPhase: HandoffPhase
  handoffTime: number
  irisRadius: number
  maxIrisRadius: number
  impactFired: boolean
  completedFired: boolean
  targetAnchor: { x: number; y: number } | null
  launchOrigin: { x: number; y: number } | null
  beamActive: boolean
  beamProgress: number
  impactCoronaProgress: number
  pointer: GyroPointer
  offsetX: number
  offsetY: number
  lastTime: number | null
  elapsed: number
  displayProgress: number
  viewportW: number
  viewportH: number
  sprites: GyroSpriteBank | null
}

export const QUICK_RUNES = [
  "ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚹ",
  "ᚺ", "ᚾ", "ᛁ", "ᛃ", "ᛇ", "ᛈ", "ᛉ", "ᛊ",
  "ᛏ", "ᛒ", "ᛖ", "ᛗ", "ᛚ", "ᛜ", "ᛞ", "ᛟ",
] as const

export const DEEP_HEXTECH_GLYPHS = [
  "⬡", "◈", "◇", "⬢", "⌬", "⌖", "⎔", "✦",
  "✧", "⯎", "⬟", "⬠", "⬡", "◈", "◇", "⬢",
  "⌬", "⌖", "⎔", "✦", "✧", "⯎", "⬟", "⬠",
] as const

const GLYPH_COUNT = 24
const TICK_COUNT = 48
const TICK_COS = new Float32Array(TICK_COUNT)
const TICK_SIN = new Float32Array(TICK_COUNT)
for (let i = 0; i < TICK_COUNT; i++) {
  const angle = (i / TICK_COUNT) * Math.PI * 2
  TICK_COS[i] = Math.cos(angle)
  TICK_SIN[i] = Math.sin(angle)
}

const RUNE_COS = new Float32Array(GLYPH_COUNT)
const RUNE_SIN = new Float32Array(GLYPH_COUNT)
const RUNE_ANGLE = new Float32Array(GLYPH_COUNT)
for (let i = 0; i < GLYPH_COUNT; i++) {
  const angle = (i / GLYPH_COUNT) * Math.PI * 2
  RUNE_ANGLE[i] = angle
  RUNE_COS[i] = Math.cos(angle)
  RUNE_SIN[i] = Math.sin(angle)
}

const PARTICLE_COUNT = 60
const AMBIENT_MOTE_COUNT = 38
const MAX_RIPPLES = 6
const MAX_BURST_SPARKS = 80
const BASE_RADIUS = 130
const HEX_MAX_ROTATION = (12 * Math.PI) / 180

export const DEFAULT_GYRO_PALETTE: GyroPalette = toGyroPalette(
  resolveCanvasPalette("legacy", "quick")
)

function easeInCubic(t: number): number {
  return t * t * t
}

function easeOutCubic(t: number): number {
  const inv = 1 - t
  return 1 - inv * inv * inv
}

function easeOutQuint(t: number): number {
  const inv = 1 - t
  return 1 - inv * inv * inv * inv * inv
}

function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/**
 * Sequential 3-Act ring lock-in envelopes driven by elapsed time and 0..1 progress.
 * Beat 1 (0.00-0.45s): core ignites cleanly without frame-0 pop.
 * Beat 2 (0.45-1.35s): outer reticle (25%), glyph ring (50%), and gimbals (75%) lock sequentially.
 * Beat 3 (1.35-1.85s): all layers locked at 1.0 accelerating toward harmonic ignition.
 */
export function computeActEnvelopes(
  elapsed: number,
  progressRatio: number,
  handoffActive = false
): ActEnvelopes {
  if (handoffActive) {
    return { coreAlpha: 1, outerAlpha: 1, glyphAlpha: 1, gimbalAlpha: 1 }
  }
  return {
    coreAlpha: smoothstep(0, 0.35, elapsed),
    outerAlpha: smoothstep(0.08, 0.28, progressRatio),
    glyphAlpha: smoothstep(0.30, 0.52, progressRatio),
    gimbalAlpha: smoothstep(0.54, 0.78, progressRatio),
  }
}

function computeMaxIrisRadius(tx: number, ty: number, width: number, height: number): number {
  const dx = Math.max(tx, width - tx)
  const dy = Math.max(ty, height - ty)
  return Math.hypot(dx, dy) + 32
}

/**
 * Draws the current path twice with zero shadowBlur:
 * 1) wide soft additive halo, 2) crisp core stroke.
 */
function strokeDoublePass(
  ctx: CanvasRenderingContext2D,
  haloColor: string,
  coreColor: string,
  lineWidth: number,
  alpha: number,
  haloScale = 3.6,
  haloAlphaFactor = 0.28
): void {
  const safeAlpha = clamp01(alpha)
  if (safeAlpha <= 0.005) return

  ctx.save()
  ctx.globalCompositeOperation = "lighter"
  ctx.strokeStyle = haloColor
  ctx.lineWidth = lineWidth * haloScale
  ctx.globalAlpha = safeAlpha * haloAlphaFactor
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = coreColor
  ctx.lineWidth = lineWidth
  ctx.globalAlpha = safeAlpha
  ctx.stroke()
  ctx.restore()
}

function createOffscreenCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null
  try {
    const c = document.createElement("canvas")
    c.width = Math.max(1, Math.round(w))
    c.height = Math.max(1, Math.round(h))
    return c
  } catch {
    return null
  }
}

function ensureGyroSprites(
  state: GyroscopeState,
  width: number,
  height: number,
  palette: GyroPalette,
  scale = 1
): GyroSpriteBank {
  if (!state.sprites) {
    state.sprites = {
      glowCanvas: null,
      glowKey: "",
      nebulaCanvas: null,
      nebulaKey: "",
      ticksCanvas: null,
      ticksKey: "",
      glyphsDimCanvas: null,
      glyphsLitCanvas: null,
      glyphsKey: "",
    }
  }

  const bank = state.sprites
  const accentBrightRgb = palette.accentBrightRgb ?? palette.primaryRgb
  const secondaryRgb = palette.secondaryRgb ?? palette.accentRgb
  const accentSoftRgb = palette.accentSoftRgb ?? palette.accentRgb
  const voidBgRgb = palette.voidBgRgb ?? "8, 8, 8"

  const glowKey = `${palette.accentRgb}|${accentBrightRgb}|${secondaryRgb}`
  if (bank.glowKey !== glowKey) {
    const size = 128
    const c = createOffscreenCanvas(size, size)
    const gctx = c?.getContext("2d")
    if (c && gctx) {
      const half = size / 2
      const g = gctx.createRadialGradient(half, half, 0, half, half, half)
      g.addColorStop(0, "rgba(255, 255, 255, 0.95)")
      g.addColorStop(0.22, `rgba(${accentBrightRgb}, 0.72)`)
      g.addColorStop(0.52, `rgba(${palette.accentRgb}, 0.28)`)
      g.addColorStop(0.8, `rgba(${secondaryRgb}, 0.08)`)
      g.addColorStop(1, `rgba(${voidBgRgb}, 0)`)
      gctx.fillStyle = g
      gctx.fillRect(0, 0, size, size)
      bank.glowCanvas = c
    } else {
      bank.glowCanvas = null
    }
    bank.glowKey = glowKey
  }

  const wBucket = Math.max(120, Math.round((width * 0.35) / 16) * 16)
  const hBucket = Math.max(80, Math.round((height * 0.35) / 16) * 16)
  const nebulaKey = `${glowKey}|${accentSoftRgb}|${wBucket}x${hBucket}`
  if (bank.nebulaKey !== nebulaKey) {
    const c = createOffscreenCanvas(wBucket, hBucket)
    const nctx = c?.getContext("2d")
    if (c && nctx) {
      const rMain = Math.max(wBucket, hBucket) * 0.46
      const drawWash = (cx: number, cy: number, r: number, c0: string, c1: string, a0: number, a1: number) => {
        const g = nctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        g.addColorStop(0, `rgba(${c0}, ${a0})`)
        g.addColorStop(0.5, `rgba(${c1}, ${a1})`)
        g.addColorStop(1, `rgba(${voidBgRgb}, 0)`)
        nctx.fillStyle = g
        nctx.fillRect(0, 0, wBucket, hBucket)
      }
      drawWash(wBucket * 0.24, hBucket * 0.3, rMain, palette.accentRgb, accentSoftRgb, 0.075, 0.024)
      drawWash(wBucket * 0.78, hBucket * 0.68, rMain * 0.92, secondaryRgb, palette.primaryRgb, 0.068, 0.02)
      drawWash(wBucket * 0.52, hBucket * 0.85, rMain * 0.75, accentBrightRgb, palette.accentRgb, 0.042, 0.01)
      bank.nebulaCanvas = c
    } else {
      bank.nebulaCanvas = null
    }
    bank.nebulaKey = nebulaKey
  }

  // Bake outer tick ring + accent arcs once per palette/scale bucket (zero per-frame tick loops)
  const scaleBucket = Math.round(scale * 20) / 20
  const ticksKey = `${glowKey}|${scaleBucket}`
  if (bank.ticksKey !== ticksKey) {
    const bakeDpr = 1.5
    const outerR = BASE_RADIUS * 1.35 * scaleBucket
    const logicalHalf = Math.ceil(outerR + 24 * scaleBucket)
    const logicalSize = logicalHalf * 2
    const c = createOffscreenCanvas(logicalSize * bakeDpr, logicalSize * bakeDpr)
    const tctx = c?.getContext("2d")
    if (c && tctx) {
      tctx.scale(bakeDpr, bakeDpr)
      tctx.translate(logicalHalf, logicalHalf)

      tctx.beginPath()
      for (let i = 0; i < TICK_COUNT; i++) {
        if (i % 6 !== 0) continue
        const len = 9 * scaleBucket
        tctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
        tctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
      }
      tctx.strokeStyle = `rgba(${palette.accentRgb}, 0.9)`
      tctx.lineWidth = 1.5
      tctx.stroke()

      tctx.beginPath()
      for (let i = 0; i < TICK_COUNT; i++) {
        if (i % 6 === 0 || i % 3 !== 0) continue
        const len = 5 * scaleBucket
        tctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
        tctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
      }
      tctx.strokeStyle = `rgba(${palette.primaryRgb}, 0.65)`
      tctx.lineWidth = 1
      tctx.stroke()

      tctx.beginPath()
      for (let i = 0; i < TICK_COUNT; i++) {
        if (i % 3 === 0) continue
        const len = 2.5 * scaleBucket
        tctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
        tctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
      }
      tctx.strokeStyle = "rgba(255, 255, 255, 0.18)"
      tctx.lineWidth = 1
      tctx.stroke()

      tctx.beginPath()
      tctx.arc(0, 0, outerR, 0, Math.PI * 0.4)
      strokeDoublePass(tctx, palette.accent, palette.accent, 2, 0.9, 3.2, 0.25)

      tctx.beginPath()
      tctx.arc(0, 0, outerR, Math.PI, Math.PI * 1.35)
      strokeDoublePass(tctx, palette.accentBright, palette.accentBright, 2, 0.92, 3.2, 0.28)

      bank.ticksCanvas = c
    } else {
      bank.ticksCanvas = null
    }
    bank.ticksKey = ticksKey
  }

  // Bake mode-matched glyph ring (dim + pre-lit double-pass halo) once; re-bake once if Runic font finishes loading
  const fontLoaded =
    palette.mode === "quick" &&
    typeof document !== "undefined" &&
    typeof document.fonts?.check === "function"
      ? document.fonts.check("13px 'NotoSansRunic-Regular'")
      : true
  const glyphsKey = `${palette.mode}|${glowKey}|${scaleBucket}|f${fontLoaded ? 1 : 0}`
  if (bank.glyphsKey !== glyphsKey) {
    const glyphs = palette.mode === "deep" ? DEEP_HEXTECH_GLYPHS : QUICK_RUNES
    const bakeDpr = 1.5
    const runicR = BASE_RADIUS * 1.05 * scaleBucket
    const logicalHalf = Math.ceil(runicR + 28 * scaleBucket)
    const logicalSize = logicalHalf * 2
    const fontStr =
      palette.mode === "deep"
        ? `${Math.round(12 * scaleBucket)}px 'Geist Mono', monospace`
        : `${Math.round(13 * scaleBucket)}px 'NotoSansRunic-Regular', 'Geist Mono', monospace`

    const dimC = createOffscreenCanvas(logicalSize * bakeDpr, logicalSize * bakeDpr)
    const dctx = dimC?.getContext("2d")
    const litC = createOffscreenCanvas(logicalSize * bakeDpr, logicalSize * bakeDpr)
    const lctx = litC?.getContext("2d")

    if (dimC && dctx && litC && lctx) {
      dctx.scale(bakeDpr, bakeDpr)
      dctx.translate(logicalHalf, logicalHalf)
      dctx.strokeStyle = `rgba(${secondaryRgb}, 0.42)`
      dctx.lineWidth = 1
      dctx.setLineDash([4 * scaleBucket, 6 * scaleBucket])
      dctx.beginPath()
      dctx.arc(0, 0, runicR, 0, Math.PI * 2)
      dctx.stroke()
      dctx.setLineDash([])
      dctx.font = fontStr
      dctx.textAlign = "center"
      dctx.textBaseline = "middle"
      dctx.fillStyle = "rgba(255, 255, 255, 0.24)"
      for (let i = 0; i < GLYPH_COUNT; i++) {
        dctx.save()
        dctx.translate(RUNE_COS[i] * runicR, RUNE_SIN[i] * runicR)
        dctx.rotate(RUNE_ANGLE[i] + Math.PI / 2)
        dctx.fillText(glyphs[i], 0, 0)
        dctx.restore()
      }

      lctx.scale(bakeDpr, bakeDpr)
      lctx.translate(logicalHalf, logicalHalf)
      lctx.font = fontStr
      lctx.textAlign = "center"
      lctx.textBaseline = "middle"
      for (let start = 0; start < 2; start++) {
        const color = start === 0 ? palette.accentBright : palette.primary
        lctx.save()
        lctx.globalCompositeOperation = "lighter"
        lctx.strokeStyle = color
        lctx.lineWidth = 2.6
        lctx.globalAlpha = 0.28
        for (let i = start; i < GLYPH_COUNT; i += 2) {
          lctx.save()
          lctx.translate(RUNE_COS[i] * runicR, RUNE_SIN[i] * runicR)
          lctx.rotate(RUNE_ANGLE[i] + Math.PI / 2)
          lctx.strokeText(glyphs[i], 0, 0)
          lctx.restore()
        }
        lctx.restore()

        lctx.fillStyle = color
        lctx.globalAlpha = 1
        for (let i = start; i < GLYPH_COUNT; i += 2) {
          lctx.save()
          lctx.translate(RUNE_COS[i] * runicR, RUNE_SIN[i] * runicR)
          lctx.rotate(RUNE_ANGLE[i] + Math.PI / 2)
          lctx.fillText(glyphs[i], 0, 0)
          lctx.restore()
        }
      }

      bank.glyphsDimCanvas = dimC
      bank.glyphsLitCanvas = litC
    } else {
      bank.glyphsDimCanvas = null
      bank.glyphsLitCanvas = null
    }
    bank.glyphsKey = glyphsKey
  }

  return bank
}

/** Releases offscreen sprite canvases cleanly on unmount or HMR. */
export function disposeGyroscope(state: GyroscopeState): void {
  if (state.sprites) {
    state.sprites.glowCanvas = null
    state.sprites.nebulaCanvas = null
    state.sprites.ticksCanvas = null
    state.sprites.glyphsDimCanvas = null
    state.sprites.glyphsLitCanvas = null
    state.sprites.glowKey = ""
    state.sprites.nebulaKey = ""
    state.sprites.ticksKey = ""
    state.sprites.glyphsKey = ""
    state.sprites = null
  }
}

/** Adapts a ThemeCanvasPalette into the GyroPalette shape. */
export function toGyroPalette(p: ThemeCanvasPalette): GyroPalette {
  return {
    mode: p.mode,
    primary: p.primary,
    primaryRgb: p.primaryRgb,
    accent: p.accent,
    accentRgb: p.accentRgb,
    accentBright: p.accentBright,
    accentBrightRgb: p.accentBrightRgb,
    accentDeep: p.accentDeep,
    accentDeepRgb: p.accentDeepRgb,
    accentSoft: p.accentSoft,
    accentSoftRgb: p.accentSoftRgb,
    secondary: p.secondary,
    secondaryRgb: p.secondaryRgb,
    tertiary: p.accentSoft,
    glowRgb: p.glowRgb,
    voidBg: p.voidBg,
    voidBgRgb: p.voidBgRgb,
    surface: p.surface,
    surfaceRgb: p.surfaceRgb,
    text: p.text,
  }
}

export function initGyroscope(width: number, height: number): GyroscopeState {
  const safeW = Math.max(320, width || 1280)
  const safeH = Math.max(320, height || 720)
  const particles: GyroParticle[] = []
  const hues: Array<GyroParticle["hue"]> = ["primary", "accent", "secondary", "white"]

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      distance: BASE_RADIUS * 0.4 + Math.random() * (BASE_RADIUS * 1.4),
      angle: Math.random() * Math.PI * 2,
      speed: 35 + Math.random() * 45,
      spiralSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.8 + Math.random() * 1.2),
      size: 1 + Math.random() * 2.2,
      alpha: 0.22 + Math.random() * 0.68,
      hue: hues[Math.floor(Math.random() * hues.length)],
    })
  }

  const ambientMotes: AmbientMote[] = []
  for (let i = 0; i < AMBIENT_MOTE_COUNT; i++) {
    ambientMotes.push({
      x: Math.random() * safeW,
      y: Math.random() * safeH,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 16,
      size: 1 + Math.random() * 2,
      alpha: 0.16 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      isBright: i % 3 === 0,
    })
  }

  return {
    outerAngle: 0,
    runicAngle: 0,
    gimbalPitch: 0,
    gimbalYaw: 0,
    particles,
    ambientMotes,
    ripples: [],
    shockwaveActive: false,
    shockwaveProgress: 0,
    shockwaveParticles: [],
    overchargeIntensity: 0,
    burstEnergy: 0,
    pulsePhase: 0,
    lastMilestone: 0,
    milestoneFlash: 0,
    implosionActive: false,
    implosionStartTime: null,
    implosionProgress: 0,
    handoffPhase: "booting",
    handoffTime: 0,
    irisRadius: 0,
    maxIrisRadius: computeMaxIrisRadius(safeW / 2, safeH / 2, safeW, safeH),
    impactFired: false,
    completedFired: false,
    targetAnchor: null,
    launchOrigin: null,
    beamActive: false,
    beamProgress: 0,
    impactCoronaProgress: 0,
    pointer: { x: safeW / 2, y: safeH / 2, active: false, hoverCore: 0 },
    offsetX: 0,
    offsetY: 0,
    lastTime: null,
    elapsed: 0,
    displayProgress: 0,
    viewportW: safeW,
    viewportH: safeH,
    sprites: null,
  }
}

/** Updates target & max iris radius when the viewport resizes mid-handoff. */
export function resizeGyroscope(
  state: GyroscopeState,
  width: number,
  height: number,
  targetX?: number,
  targetY?: number
): void {
  state.viewportW = Math.max(1, width)
  state.viewportH = Math.max(1, height)
  const tx = targetX ?? state.targetAnchor?.x ?? width / 2
  const ty = targetY ?? state.targetAnchor?.y ?? height / 2
  state.maxIrisRadius = computeMaxIrisRadius(tx, ty, width, height)
}

/**
 * Triggers an interactive harmonic pulse ripple and spark burst at (x, y).
 * Also briefly boosts gimbal spin velocity and core flare.
 */
export function triggerPulse(
  state: GyroscopeState,
  x: number,
  y: number,
  palette: GyroPalette = DEFAULT_GYRO_PALETTE,
  boostSpin = true
): void {
  const accentBrightRgb = palette.accentBrightRgb ?? palette.primaryRgb
  const secondaryRgb = palette.secondaryRgb ?? palette.accentRgb

  if (state.ripples.length >= MAX_RIPPLES) {
    state.ripples.shift()
  }
  state.ripples.push({
    x,
    y,
    radius: 10,
    maxRadius: 280,
    alpha: 0.9,
    colorRgb: accentBrightRgb,
    secondaryRgb,
  })

  if (boostSpin) {
    state.burstEnergy = Math.min(1.4, state.burstEnergy + 0.75)
  }

  const colors = [palette.accentBright, palette.primary, palette.accent, palette.secondary]
  const spawnCount = 16
  for (let i = 0; i < spawnCount; i++) {
    if (state.shockwaveParticles.length >= MAX_BURST_SPARKS) {
      state.shockwaveParticles.shift()
    }
    const angle = (i / spawnCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35
    const speed = 110 + Math.random() * 210
    state.shockwaveParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 1.4 + Math.random() * 2.0,
      alpha: 0.95,
      color: colors[i % colors.length],
    })
  }
}

export function triggerImplosion(
  state: GyroscopeState,
  targetX: number,
  targetY: number,
  width?: number,
  height?: number
): void {
  const w = width ?? state.viewportW
  const h = height ?? state.viewportH
  state.viewportW = w
  state.viewportH = h
  state.implosionActive = true
  state.implosionStartTime = null
  state.implosionProgress = 0
  state.handoffPhase = "inhaling"
  state.handoffTime = 0
  state.irisRadius = 0
  state.maxIrisRadius = computeMaxIrisRadius(targetX, targetY, w, h)
  state.impactFired = false
  state.completedFired = false
  state.targetAnchor = { x: targetX, y: targetY }
  state.launchOrigin = {
    x: w / 2 + state.offsetX,
    y: h / 2 - 35 + state.offsetY,
  }
  state.beamActive = false
  state.beamProgress = 0
  state.impactCoronaProgress = 0
}

export function triggerShockwave(
  state: GyroscopeState,
  centerX: number,
  centerY: number,
  palette: GyroPalette = DEFAULT_GYRO_PALETTE
): void {
  state.shockwaveActive = true
  state.shockwaveProgress = 0
  state.shockwaveParticles = []

  const sparkCount = 44
  const colors = [palette.primary, palette.accentBright, palette.accent, palette.secondary, "#FFFFFF"]
  for (let i = 0; i < sparkCount; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 250 + Math.random() * 600
    state.shockwaveParticles.push({
      x: centerX,
      y: centerY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 1.5 + Math.random() * 2.5,
      alpha: 1,
      color: colors[Math.floor(Math.random() * colors.length)],
    })
  }
}

function drawGlowSprite(
  ctx: CanvasRenderingContext2D,
  sprites: GyroSpriteBank,
  x: number,
  y: number,
  radius: number,
  alpha: number
): void {
  if (!sprites.glowCanvas || alpha <= 0.005 || radius <= 0.5) return
  ctx.save()
  ctx.globalCompositeOperation = "lighter"
  ctx.globalAlpha = clamp01(alpha)
  ctx.drawImage(sprites.glowCanvas, x - radius, y - radius, radius * 2, radius * 2)
  ctx.restore()
}

function drawAnimatedThemeBackground(
  ctx: CanvasRenderingContext2D,
  state: GyroscopeState,
  sprites: GyroSpriteBank,
  width: number,
  height: number,
  dt: number,
  palette: GyroPalette,
  reducedMotion: boolean,
  pullCenter?: { x: number; y: number; strength: number }
): void {
  const t = reducedMotion ? 0 : state.elapsed
  const accentBrightRgb = palette.accentBrightRgb ?? palette.primaryRgb
  const secondaryRgb = palette.secondaryRgb ?? palette.accentRgb
  const parallaxX = state.offsetX * 1.4
  const parallaxY = state.offsetY * 1.4

  // 1. Single blitted offscreen nebula wash with gentle sinusoidal drift
  if (sprites.nebulaCanvas) {
    const driftX = Math.sin(t * 0.24) * 26 + parallaxX * 0.45
    const driftY = Math.cos(t * 0.2) * 18 + parallaxY * 0.45
    ctx.drawImage(sprites.nebulaCanvas, driftX - 32, driftY - 24, width + 64, height + 48)
  }

  // 2. Mode-matched animated structural layer
  ctx.save()
  if (palette.mode === "quick") {
    const ox = width * 0.5 + parallaxX * 0.6
    const oy = height * 0.46 + parallaxY * 0.6
    const baseR = Math.min(width, height) * 0.42
    ctx.strokeStyle = `rgba(${palette.accentRgb}, 0.04)`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.ellipse(ox, oy, baseR * 1.15, baseR * 0.48, 0.32 + t * 0.04, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = `rgba(${secondaryRgb}, 0.04)`
    ctx.setLineDash([6, 10])
    ctx.beginPath()
    ctx.ellipse(ox, oy, baseR * 1.32, baseR * 0.64, -0.28 - t * 0.03, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.strokeStyle = `rgba(${accentBrightRgb}, 0.03)`
    ctx.beginPath()
    ctx.arc(ox, oy, baseR * 1.48, t * 0.08, t * 0.08 + Math.PI * 0.55)
    ctx.moveTo(
      ox + Math.cos(t * 0.08 + Math.PI) * baseR * 1.48,
      oy + Math.sin(t * 0.08 + Math.PI) * baseR * 1.48
    )
    ctx.arc(ox, oy, baseR * 1.48, t * 0.08 + Math.PI, t * 0.08 + Math.PI * 1.55)
    ctx.stroke()
  } else {
    const step = 48
    const scrollX = (t * 10 + parallaxX * 0.4) % step
    const scrollY = (t * 6 + parallaxY * 0.4) % step
    ctx.strokeStyle = `rgba(${palette.accentRgb}, 0.035)`
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = scrollX - step; x < width + step; x += step) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
    }
    for (let y = scrollY - step; y < height + step; y += step) {
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
    }
    ctx.stroke()

    const scanY = ((t * 52) % (height + 160)) - 80
    const scanGrad = ctx.createLinearGradient(0, scanY - 60, 0, scanY + 60)
    scanGrad.addColorStop(0, `rgba(${accentBrightRgb}, 0)`)
    scanGrad.addColorStop(0.5, `rgba(${accentBrightRgb}, 0.03)`)
    scanGrad.addColorStop(1, `rgba(${accentBrightRgb}, 0)`)
    ctx.fillStyle = scanGrad
    ctx.fillRect(0, scanY - 60, width, 120)
  }
  ctx.restore()

  // 3. Ambient viewport motes (batched into 2 fill calls, zero shadowBlur)
  if (!reducedMotion) {
    for (let i = 0; i < state.ambientMotes.length; i++) {
      const m = state.ambientMotes[i]
      if (pullCenter && pullCenter.strength > 0) {
        const dx = pullCenter.x - m.x
        const dy = pullCenter.y - m.y
        const pull = 4.2 * pullCenter.strength * dt
        m.x += dx * pull
        m.y += dy * pull
      } else {
        m.x += (m.vx + Math.sin(t * 0.9 + m.phase) * 8) * dt
        m.y += m.vy * dt
      }

      for (let r = 0; r < state.ripples.length; r++) {
        const rip = state.ripples[r]
        const dx = m.x - rip.x
        const dy = m.y - rip.y
        const dist = Math.hypot(dx, dy)
        if (Math.abs(dist - rip.radius) < 38 && dist > 1) {
          m.x += (dx / dist) * 55 * dt
          m.y += (dy / dist) * 55 * dt
        }
      }

      if (!pullCenter) {
        if (m.y < -12) {
          m.y = height + 12
          m.x = Math.random() * width
        }
        if (m.x < -12) m.x = width + 12
        else if (m.x > width + 12) m.x = -12
      }
    }
  }

  ctx.save()
  ctx.fillStyle = palette.accentBright
  ctx.globalAlpha = 0.2
  ctx.beginPath()
  for (let i = 0; i < state.ambientMotes.length; i++) {
    const m = state.ambientMotes[i]
    if (!m.isBright) continue
    ctx.moveTo(m.x + m.size, m.y)
    ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2)
  }
  ctx.fill()

  ctx.fillStyle = palette.accent
  ctx.globalAlpha = 0.13
  ctx.beginPath()
  for (let i = 0; i < state.ambientMotes.length; i++) {
    const m = state.ambientMotes[i]
    if (m.isBright) continue
    ctx.moveTo(m.x + m.size, m.y)
    ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2)
  }
  ctx.fill()
  ctx.restore()
}

function drawConduitBolt(
  ctx: CanvasRenderingContext2D,
  state: GyroscopeState,
  sprites: GyroSpriteBank,
  p: number,
  scale: number,
  palette: GyroPalette
): void {
  const origin = state.launchOrigin ?? { x: state.viewportW / 2, y: state.viewportH / 2 - 35 }
  const target = state.targetAnchor ?? origin
  const eased = easeOutCubic(clamp01(p))
  const ox = origin.x
  const oy = origin.y
  const tx = target.x
  const ty = target.y
  const midX = (ox + tx) * 0.5 + Math.sin(state.elapsed * 9) * 18 * scale
  const midY = Math.min(oy, ty) - 62 * scale + Math.cos(state.elapsed * 8) * 10 * scale

  const pointAt = (u: number) => {
    const inv = 1 - u
    return {
      x: inv * inv * ox + 2 * inv * u * midX + u * u * tx,
      y: inv * inv * oy + 2 * inv * u * midY + u * u * ty,
    }
  }

  const head = pointAt(eased)
  const tailStart = Math.max(0, eased - 0.52)
  const alpha = p < 0.12 ? p / 0.12 : 1

  ctx.save()
  ctx.beginPath()
  const steps = 16
  for (let i = 0; i <= steps; i++) {
    const u = tailStart + (eased - tailStart) * (i / steps)
    const pt = pointAt(u)
    if (i === 0) ctx.moveTo(pt.x, pt.y)
    else ctx.lineTo(pt.x, pt.y)
  }
  ctx.lineCap = "round"
  strokeDoublePass(ctx, palette.accent, palette.accentBright, 3.2 * scale, alpha * 0.95, 3.4, 0.3)

  ctx.strokeStyle = "#FFFFFF"
  ctx.lineWidth = 1.6 * scale
  ctx.globalAlpha = clamp01(alpha)
  ctx.stroke()
  ctx.restore()

  // Sprite-baked luminous bolt head
  drawGlowSprite(ctx, sprites, head.x, head.y, 44 * scale, 0.95 * alpha)
  ctx.save()
  ctx.fillStyle = "#FFFFFF"
  ctx.globalAlpha = clamp01(alpha)
  ctx.beginPath()
  ctx.arc(head.x, head.y, 4.5 * scale, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Spawn lightweight wake sparks along the bolt path
  if (state.shockwaveParticles.length < MAX_BURST_SPARKS) {
    const jitterAngle = state.elapsed * 23 + p * 17
    const speed = 35 + Math.abs(Math.sin(jitterAngle)) * 85
    state.shockwaveParticles.push({
      x: head.x,
      y: head.y,
      vx: Math.cos(jitterAngle) * speed,
      vy: Math.sin(jitterAngle) * speed,
      size: 1.4 + Math.abs(Math.cos(jitterAngle)) * 1.4,
      alpha: 0.85,
      color: state.shockwaveParticles.length % 2 === 0 ? palette.accentBright : palette.secondary,
    })
  }
}

function drawHexSubpathCounterClockwise(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number
): void {
  // Flat-top hexagon wound counter-clockwise for single-pass evenodd cutout
  for (let i = 5; i >= 0; i--) {
    const a = rotation + (i / 6) * Math.PI * 2
    const hx = cx + Math.cos(a) * radius
    const hy = cy + Math.sin(a) * radius
    if (i === 5) ctx.moveTo(hx, hy)
    else ctx.lineTo(hx, hy)
  }
  ctx.closePath()
}

function drawIrisVeil(
  ctx: CanvasRenderingContext2D,
  state: GyroscopeState,
  sprites: GyroSpriteBank,
  width: number,
  height: number,
  p: number,
  scale: number,
  palette: GyroPalette
): void {
  const eased = easeOutQuint(clamp01(p))
  const tx = state.targetAnchor?.x ?? width / 2
  const ty = state.targetAnchor?.y ?? height / 2
  const r = eased * state.maxIrisRadius
  state.irisRadius = r
  const voidColor = palette.voidBg ?? "#080808"
  const remaining = clamp01(1 - p)
  const hexRot = HEX_MAX_ROTATION * eased

  // 1. Single-pass evenodd opaque voidBg veil with circular or hexagonal hole
  ctx.save()
  ctx.fillStyle = voidColor
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  if (r > 0.5) {
    if (palette.mode === "deep") {
      drawHexSubpathCounterClockwise(ctx, tx, ty, r, hexRot)
    } else {
      ctx.moveTo(tx + r, ty)
      ctx.arc(tx, ty, r, 0, Math.PI * 2, true)
    }
  }
  ctx.fill("evenodd")
  ctx.restore()

  // 2. Mode-themed glowing rim around the opening aperture (zero shadowBlur)
  if (r > 1 && remaining > 0.01) {
    ctx.save()
    ctx.beginPath()
    if (palette.mode === "deep") {
      drawHexSubpathCounterClockwise(ctx, tx, ty, r, hexRot)
    } else {
      ctx.arc(tx, ty, r, 0, Math.PI * 2)
    }
    strokeDoublePass(ctx, palette.accent, palette.accentBright, 2.8 * scale, remaining * 0.95, 4.2, 0.3)

    if (r > 18) {
      ctx.beginPath()
      if (palette.mode === "deep") {
        drawHexSubpathCounterClockwise(ctx, tx, ty, r - 12 * scale, hexRot)
      } else {
        ctx.arc(tx, ty, r - 12 * scale, 0, Math.PI * 2)
      }
      strokeDoublePass(ctx, palette.secondary, palette.secondary, 1.2 * scale, remaining * 0.45, 2.8, 0.2)
    }

    if (palette.mode === "deep") {
      ctx.strokeStyle = palette.accentBright
      ctx.globalAlpha = remaining * 0.72
      ctx.lineWidth = 1.4 * scale
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = hexRot + (i / 6) * Math.PI * 2
        const x1 = tx + Math.cos(a) * (r + 2 * scale)
        const y1 = ty + Math.sin(a) * (r + 2 * scale)
        const x2 = tx + Math.cos(a) * (r + 16 * scale)
        const y2 = ty + Math.sin(a) * (r + 16 * scale)
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
      }
      ctx.stroke()
    } else {
      ctx.fillStyle = palette.accentBright
      ctx.globalAlpha = remaining * 0.85
      ctx.beginPath()
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + eased * 0.45
        const offset = (i % 2 === 0 ? 7 : -5) * scale
        const fx = tx + Math.cos(a) * (r + offset)
        const fy = ty + Math.sin(a) * (r + offset)
        const dot = (i % 3 === 0 ? 2.4 : 1.5) * scale
        ctx.moveTo(fx + dot, fy)
        ctx.arc(fx, fy, dot, 0, Math.PI * 2)
      }
      ctx.fill()
    }
    ctx.restore()
  }

  // 3. Initial impact flash sprite centered on the Hero anchor
  if (p < 0.45) {
    const flash = 1 - p / 0.45
    drawGlowSprite(ctx, sprites, tx, ty, (95 + eased * 180) * scale, flash * 0.85)
  }
}

export function drawGyroscope(
  ctx: CanvasRenderingContext2D,
  state: GyroscopeState,
  progress: number,
  isReady: boolean,
  isOvercharging: boolean,
  now: number,
  width: number,
  height: number,
  palette: GyroPalette = DEFAULT_GYRO_PALETTE,
  reducedMotion = false,
  callbacks?: HandoffCallbacks
): boolean {
  void isReady
  state.viewportW = width
  state.viewportH = height

  if (state.lastTime === null) {
    state.lastTime = now
  }
  const dt = Math.min(Math.max(0, (now - state.lastTime) / 1000), 0.05)
  state.lastTime = now
  state.elapsed += dt

  const minDim = Math.min(width, height)
  const scale = Math.max(0.75, Math.min(1.15, minDim / 650))
  const sprites = ensureGyroSprites(state, width, height, palette, scale)
  const baseCx = width / 2
  const baseCy = height / 2 - 35

  const targetOffsetX =
    state.pointer.active && !reducedMotion && state.handoffPhase === "booting"
      ? ((state.pointer.x - baseCx) / Math.max(1, width * 0.5)) * 14
      : 0
  const targetOffsetY =
    state.pointer.active && !reducedMotion && state.handoffPhase === "booting"
      ? ((state.pointer.y - baseCy) / Math.max(1, height * 0.5)) * 12
      : 0
  const parallaxEase = 1 - Math.exp(-dt * 6)
  state.offsetX += (targetOffsetX - state.offsetX) * parallaxEase
  state.offsetY += (targetOffsetY - state.offsetY) * parallaxEase

  const cx = state.handoffPhase === "booting" ? baseCx + state.offsetX : (state.launchOrigin?.x ?? baseCx + state.offsetX)
  const cy = state.handoffPhase === "booting" ? baseCy + state.offsetY : (state.launchOrigin?.y ?? baseCy + state.offsetY)

  const distToCore = Math.hypot(state.pointer.x - cx, state.pointer.y - cy)
  const isHoveringCore = state.pointer.active && state.handoffPhase === "booting" && distToCore < BASE_RADIUS * 1.45 * scale
  state.pointer.hoverCore += ((isHoveringCore ? 1 : 0) - state.pointer.hoverCore) * (1 - Math.exp(-dt * 8))

  const clampedProgress = Math.max(0, Math.min(100, progress))
  const progressEase = 1 - Math.exp(-dt * 8)
  state.displayProgress += (clampedProgress - state.displayProgress) * progressEase
  if (Math.abs(clampedProgress - state.displayProgress) < 0.05) {
    state.displayProgress = clampedProgress
  }
  const milestone =
    clampedProgress >= 95 ? 4 : clampedProgress >= 75 ? 3 : clampedProgress >= 50 ? 2 : clampedProgress >= 25 ? 1 : 0
  if (milestone > state.lastMilestone) {
    state.lastMilestone = milestone
    state.milestoneFlash = 1.0
    if (!reducedMotion && state.handoffPhase === "booting") {
      triggerPulse(state, cx, cy, palette, false)
    }
  }
  state.milestoneFlash = Math.max(0, state.milestoneFlash - dt * 2.4)
  state.burstEnergy = Math.max(0, state.burstEnergy - dt * 1.6)

  // Advance deterministic handoff state machine
  let inhaleP = 0
  let arcP = 0
  let irisP = 0
  let fireImpactNow = false

  if (state.handoffPhase === "inhaling") {
    state.handoffTime += dt
    inhaleP = clamp01(state.handoffTime / INHALE_DURATION)
    state.implosionProgress = inhaleP
    if (state.handoffTime >= INHALE_DURATION) {
      state.handoffPhase = "arcing"
      state.handoffTime = 0
      state.beamActive = true
      state.beamProgress = 0
    }
  } else if (state.handoffPhase === "arcing") {
    state.handoffTime += dt
    arcP = clamp01(state.handoffTime / ARC_DURATION)
    state.beamProgress = arcP
    if (state.handoffTime >= ARC_DURATION) {
      state.handoffPhase = "iris"
      state.handoffTime = 0
      state.irisRadius = 0
      fireImpactNow = true
    }
  } else if (state.handoffPhase === "iris") {
    state.handoffTime += dt
    irisP = clamp01(state.handoffTime / IRIS_DURATION)
    if (state.handoffTime >= IRIS_DURATION) {
      state.handoffPhase = "done"
      ctx.clearRect(0, 0, width, height)
      if (!state.completedFired) {
        state.completedFired = true
        callbacks?.onComplete?.()
      }
      return false
    }
  } else if (state.handoffPhase === "done") {
    ctx.clearRect(0, 0, width, height)
    return false
  }

  ctx.clearRect(0, 0, width, height)

  // IRIS phase: paint single-pass evenodd veil + rim + fading sparks
  if (state.handoffPhase === "iris") {
    drawIrisVeil(ctx, state, sprites, width, height, irisP, scale, palette)

    if (state.shockwaveParticles.length > 0) {
      ctx.save()
      for (let i = state.shockwaveParticles.length - 1; i >= 0; i--) {
        const sp = state.shockwaveParticles[i]
        sp.x += sp.vx * dt
        sp.y += sp.vy * dt
        sp.vx *= 1 - dt * 2.2
        sp.vy *= 1 - dt * 2.2
        sp.alpha = Math.max(0, sp.alpha - dt * 2.1)
        if (sp.alpha <= 0.01) {
          state.shockwaveParticles.splice(i, 1)
          continue
        }
        ctx.fillStyle = sp.color
        ctx.globalAlpha = sp.alpha
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, sp.size * scale, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.restore()
    }

    if (fireImpactNow && !state.impactFired) {
      state.impactFired = true
      const tx = state.targetAnchor?.x ?? width / 2
      const ty = state.targetAnchor?.y ?? height / 2
      callbacks?.onImpact?.(tx, ty)
    }

    return true
  }

  const progressRatio = state.displayProgress / 100
  const envelopes = computeActEnvelopes(
    state.elapsed,
    progressRatio,
    state.handoffPhase !== "booting"
  )
  const easedInhale = state.handoffPhase === "inhaling" ? easeInCubic(inhaleP) : state.handoffPhase === "arcing" ? 1 : 0
  const speedMultiplier =
    (1 + progressRatio * 1.5 + state.pointer.hoverCore * 0.22 + state.burstEnergy * 1.8) *
    (1 + easedInhale * 5.0)
  const implosionScale = state.handoffPhase === "arcing" ? 0.01 : Math.max(0.01, 1 - easedInhale * 0.94)
  const implosionAlpha = state.handoffPhase === "arcing" ? 0 : Math.max(0, 1 - easedInhale)
  const coreVisibility = implosionAlpha * envelopes.coreAlpha
  const outerVisibility = implosionAlpha * envelopes.outerAlpha
  const glyphVisibility = implosionAlpha * envelopes.glyphAlpha
  const gimbalVisibility = implosionAlpha * envelopes.gimbalAlpha
  const effectiveScale = scale * implosionScale
  const motionFactor = reducedMotion ? 0 : 1

  state.outerAngle += dt * 0.4 * speedMultiplier * motionFactor
  state.runicAngle -= dt * 0.3 * speedMultiplier * motionFactor
  state.gimbalPitch += dt * 0.8 * speedMultiplier * motionFactor
  state.gimbalYaw += dt * 0.6 * speedMultiplier * motionFactor
  state.pulsePhase += dt * 3.5 * motionFactor

  if (isOvercharging || state.handoffPhase !== "booting") {
    state.overchargeIntensity = Math.min(1, state.overchargeIntensity + dt * 4.5)
  }

  const accentBrightRgb = palette.accentBrightRgb ?? palette.primaryRgb
  const secondaryRgb = palette.secondaryRgb ?? palette.accentRgb

  // 0. Live Animated Theme-Matched Background (motes pull inward during inhale)
  const bgAlpha = state.handoffPhase === "arcing" ? Math.max(0.18, 1 - arcP * 0.82) : 1
  ctx.save()
  ctx.globalAlpha = bgAlpha
  drawAnimatedThemeBackground(
    ctx,
    state,
    sprites,
    width,
    height,
    dt,
    palette,
    reducedMotion,
    state.handoffPhase === "inhaling" ? { x: cx, y: cy, strength: 0.4 + inhaleP } : undefined
  )
  ctx.restore()

  // 1. Sprite-baked Center Core Ambient Bloom
  if (coreVisibility > 0.01) {
    const hoverGlow = state.pointer.hoverCore * 0.08 + state.milestoneFlash * 0.14 + state.burstEnergy * 0.1
    drawGlowSprite(
      ctx,
      sprites,
      cx,
      cy,
      BASE_RADIUS * 1.9 * effectiveScale,
      (0.24 + progressRatio * 0.18 + state.overchargeIntensity * 0.25 + hoverGlow) * coreVisibility
    )
  }

  // 2. Inward Particle Vortex (batched into 4 hue buckets = 8 draw calls, zero rgba allocs)
  if (coreVisibility > 0.01) {
    ctx.save()
    const hueColors: Record<GyroParticle["hue"], string> = {
      primary: palette.primary,
      accent: palette.accent,
      secondary: palette.secondary,
      white: "#FFFFFF",
    }
    const hueOrder: Array<GyroParticle["hue"]> = ["primary", "accent", "secondary", "white"]
    const trailBuckets: Record<GyroParticle["hue"], number[]> = {
      primary: [],
      accent: [],
      secondary: [],
      white: [],
    }
    const dotBuckets: Record<GyroParticle["hue"], number[]> = {
      primary: [],
      accent: [],
      secondary: [],
      white: [],
    }

    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i]
      if (!reducedMotion) {
        p.angle += p.spiralSpeed * dt * speedMultiplier
        p.distance -= p.speed * dt * speedMultiplier

        if (p.distance < 10 * effectiveScale) {
          p.distance = (BASE_RADIUS * 1.2 + Math.random() * (BASE_RADIUS * 0.6)) * effectiveScale
          p.angle = Math.random() * Math.PI * 2
          p.alpha = 0.3 + Math.random() * 0.6
        }
      }

      const pDist = p.distance * implosionScale
      const px = cx + Math.cos(p.angle) * pDist
      const py = cy + Math.sin(p.angle) * pDist
      const trailLen = Math.min(
        18 * effectiveScale,
        (1 - pDist / (BASE_RADIUS * 1.8 * effectiveScale + 0.1)) * 25 * effectiveScale
      )
      const prevX = px - Math.cos(p.angle + p.spiralSpeed * 0.2) * trailLen
      const prevY = py - Math.sin(p.angle + p.spiralSpeed * 0.2) * trailLen

      trailBuckets[p.hue].push(prevX, prevY, px, py)
      dotBuckets[p.hue].push(px, py, Math.max(0.5, p.size * effectiveScale))
    }

    ctx.lineWidth = Math.max(0.75, 1.15 * implosionScale)
    for (let h = 0; h < hueOrder.length; h++) {
      const key = hueOrder[h]
      const trails = trailBuckets[key]
      if (trails.length === 0) continue
      const color = hueColors[key]

      ctx.strokeStyle = color
      ctx.globalAlpha = 0.28 * coreVisibility
      ctx.beginPath()
      for (let j = 0; j < trails.length; j += 4) {
        ctx.moveTo(trails[j], trails[j + 1])
        ctx.lineTo(trails[j + 2], trails[j + 3])
      }
      ctx.stroke()

      const dots = dotBuckets[key]
      ctx.fillStyle = color
      ctx.globalAlpha = 0.62 * coreVisibility
      ctx.beginPath()
      for (let j = 0; j < dots.length; j += 3) {
        const dx = dots[j]
        const dy = dots[j + 1]
        const dr = dots[j + 2]
        ctx.moveTo(dx + dr, dy)
        ctx.arc(dx, dy, dr, 0, Math.PI * 2)
      }
      ctx.fill()
    }
    ctx.restore()
  }

  // 3. Outer Celestial Ring with Progress Arc, Hover Brackets & Pre-Baked Ticks Sprite
  if (outerVisibility > 0.01) {
    ctx.save()
    ctx.translate(cx, cy)
    const outerR = BASE_RADIUS * 1.35 * effectiveScale
    const lockScale = 0.94 + 0.06 * envelopes.outerAlpha
    ctx.scale(lockScale, lockScale)

    ctx.beginPath()
    ctx.arc(0, 0, outerR, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${accentBrightRgb}, ${(0.12 + state.pointer.hoverCore * 0.14) * outerVisibility})`
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.save()
    ctx.rotate(-state.outerAngle * 0.25)
    ctx.setLineDash([4 * effectiveScale, 8 * effectiveScale])
    ctx.beginPath()
    ctx.arc(0, 0, outerR + 10 * effectiveScale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progressRatio)
    ctx.strokeStyle = `rgba(${accentBrightRgb}, ${(0.58 + state.milestoneFlash * 0.35) * outerVisibility})`
    ctx.lineWidth = (1.3 + state.milestoneFlash * 1.2) * implosionScale
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()

    if (state.pointer.hoverCore > 0.02) {
      const brR = outerR + 22 * effectiveScale
      const span = 0.22
      ctx.strokeStyle = `rgba(${accentBrightRgb}, ${0.55 * state.pointer.hoverCore * outerVisibility})`
      ctx.lineWidth = 1.5
      for (let q = 0; q < 4; q++) {
        const base = q * (Math.PI / 2) + Math.PI / 4
        ctx.beginPath()
        ctx.arc(0, 0, brR, base - span, base + span)
        ctx.stroke()
      }
    }

    ctx.rotate(state.outerAngle)

    if (sprites.ticksCanvas) {
      const logicalHalf = Math.ceil(outerR / Math.max(0.01, implosionScale) + 24 * scale) * implosionScale
      ctx.globalAlpha = outerVisibility
      ctx.drawImage(
        sprites.ticksCanvas,
        -logicalHalf,
        -logicalHalf,
        logicalHalf * 2,
        logicalHalf * 2
      )
      ctx.globalAlpha = 1
    } else {
      ctx.beginPath()
      for (let i = 0; i < TICK_COUNT; i++) {
        if (i % 6 !== 0) continue
        const len = 9 * effectiveScale
        ctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
        ctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
      }
      ctx.strokeStyle = `rgba(${palette.accentRgb}, ${0.9 * outerVisibility})`
      ctx.lineWidth = 1.5
      ctx.stroke()

      ctx.beginPath()
      for (let i = 0; i < TICK_COUNT; i++) {
        if (i % 6 === 0 || i % 3 !== 0) continue
        const len = 5 * effectiveScale
        ctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
        ctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
      }
      ctx.strokeStyle = `rgba(${palette.primaryRgb}, ${0.65 * outerVisibility})`
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.beginPath()
      for (let i = 0; i < TICK_COUNT; i++) {
        if (i % 3 === 0) continue
        const len = 2.5 * effectiveScale
        ctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
        ctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
      }
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 * outerVisibility})`
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(0, 0, outerR, 0, Math.PI * 0.4)
      strokeDoublePass(ctx, palette.accent, palette.accent, 2 * implosionScale, 0.9 * outerVisibility, 3.2, 0.25)

      ctx.beginPath()
      ctx.arc(0, 0, outerR, Math.PI, Math.PI * 1.35)
      strokeDoublePass(ctx, palette.accentBright, palette.accentBright, 2 * implosionScale, 0.92 * outerVisibility, 3.2, 0.28)
    }
    ctx.restore()
  }

  // 4. Counter-Spinning Mode-Matched Glyph Orbit Track (pre-baked sprite + wedge clip, zero per-frame text raster)
  if (glyphVisibility > 0.01) {
    ctx.save()
    ctx.translate(cx, cy)
    const lockScale = 0.92 + 0.08 * envelopes.glyphAlpha
    ctx.scale(lockScale, lockScale)
    ctx.rotate(state.runicAngle)
    const runicR = BASE_RADIUS * 1.05 * effectiveScale
    const allActive = state.overchargeIntensity > 0

    if (sprites.glyphsDimCanvas && sprites.glyphsLitCanvas && (allActive || typeof ctx.clip === "function")) {
      const logicalHalf = Math.ceil(runicR / Math.max(0.01, implosionScale) + 28 * scale) * implosionScale
      ctx.globalAlpha = glyphVisibility
      if (!allActive) {
        ctx.drawImage(
          sprites.glyphsDimCanvas,
          -logicalHalf,
          -logicalHalf,
          logicalHalf * 2,
          logicalHalf * 2
        )
        if (progressRatio > 0.01) {
          ctx.save()
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.arc(0, 0, logicalHalf * 1.05, 0, Math.PI * 2 * progressRatio)
          ctx.closePath()
          ctx.clip()
          ctx.drawImage(
            sprites.glyphsLitCanvas,
            -logicalHalf,
            -logicalHalf,
            logicalHalf * 2,
            logicalHalf * 2
          )
          ctx.restore()
        }
      } else {
        ctx.drawImage(
          sprites.glyphsLitCanvas,
          -logicalHalf,
          -logicalHalf,
          logicalHalf * 2,
          logicalHalf * 2
        )
      }
      ctx.globalAlpha = 1
    } else {
      const glyphs = palette.mode === "deep" ? DEEP_HEXTECH_GLYPHS : QUICK_RUNES
      ctx.beginPath()
      ctx.arc(0, 0, runicR, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(${secondaryRgb}, ${0.42 * glyphVisibility})`
      ctx.lineWidth = 1
      ctx.setLineDash([4 * effectiveScale, 6 * effectiveScale])
      ctx.stroke()
      ctx.setLineDash([])

      ctx.font =
        palette.mode === "deep"
          ? `${Math.round(12 * effectiveScale)}px 'Geist Mono', monospace`
          : `${Math.round(13 * effectiveScale)}px 'NotoSansRunic-Regular', 'Geist Mono', monospace`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"

      const activeRunesCount = Math.floor(progressRatio * GLYPH_COUNT)
      if (!allActive) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.24 * glyphVisibility})`
        for (let i = activeRunesCount + 1; i < GLYPH_COUNT; i++) {
          const rx = RUNE_COS[i] * runicR
          const ry = RUNE_SIN[i] * runicR
          ctx.translate(rx, ry)
          ctx.rotate(RUNE_ANGLE[i] + Math.PI / 2)
          ctx.fillText(glyphs[i], 0, 0)
          ctx.rotate(-(RUNE_ANGLE[i] + Math.PI / 2))
          ctx.translate(-rx, -ry)
        }
      }

      const activeLimit = allActive ? GLYPH_COUNT - 1 : Math.min(GLYPH_COUNT - 1, activeRunesCount)
      const drawGlyphGroup = (start: number, color: string) => {
        ctx.save()
        ctx.globalCompositeOperation = "lighter"
        ctx.strokeStyle = color
        ctx.lineWidth = 2.4
        ctx.globalAlpha = clamp01(glyphVisibility * 0.25)
        for (let i = start; i <= activeLimit; i += 2) {
          const rx = RUNE_COS[i] * runicR
          const ry = RUNE_SIN[i] * runicR
          ctx.translate(rx, ry)
          ctx.rotate(RUNE_ANGLE[i] + Math.PI / 2)
          ctx.strokeText(glyphs[i], 0, 0)
          ctx.rotate(-(RUNE_ANGLE[i] + Math.PI / 2))
          ctx.translate(-rx, -ry)
        }
        ctx.restore()

        ctx.globalAlpha = glyphVisibility
        ctx.fillStyle = color
        for (let i = start; i <= activeLimit; i += 2) {
          const rx = RUNE_COS[i] * runicR
          const ry = RUNE_SIN[i] * runicR
          ctx.translate(rx, ry)
          ctx.rotate(RUNE_ANGLE[i] + Math.PI / 2)
          ctx.fillText(glyphs[i], 0, 0)
          ctx.rotate(-(RUNE_ANGLE[i] + Math.PI / 2))
          ctx.translate(-rx, -ry)
        }
      }

      drawGlyphGroup(0, palette.accentBright)
      drawGlyphGroup(1, palette.primary)
      ctx.globalAlpha = 1
    }
    ctx.restore()
  }

  // 5. 3D-Oscillating Gyroscope Gimbal Rings (double-pass additive halo)
  if (gimbalVisibility > 0.01) {
    ctx.save()
    ctx.translate(cx, cy)
    const lockScale = 0.88 + 0.12 * envelopes.gimbalAlpha
    ctx.scale(lockScale, lockScale)

    const pointerBiasY = state.offsetY * 0.025
    const pointerBiasX = state.offsetX * 0.025

    const gimbalR1 = BASE_RADIUS * 0.75 * effectiveScale
    const pitchFactor1 = Math.cos(state.gimbalPitch + pointerBiasY)
    ctx.save()
    ctx.rotate(state.outerAngle * 0.5)
    ctx.scale(1, Math.max(0.15, Math.abs(pitchFactor1)))
    ctx.beginPath()
    ctx.arc(0, 0, gimbalR1, 0, Math.PI * 2)
    strokeDoublePass(
      ctx,
      palette.accent,
      palette.accent,
      (1.5 + state.pointer.hoverCore * 0.5) * implosionScale,
      (0.8 + state.milestoneFlash * 0.2) * gimbalVisibility,
      3.0,
      0.24
    )
    ctx.restore()

    const gimbalR2 = BASE_RADIUS * 0.52 * effectiveScale
    const yawFactor2 = Math.sin(state.gimbalYaw + pointerBiasX)
    ctx.save()
    ctx.rotate(state.runicAngle * 0.7)
    ctx.scale(Math.max(0.15, Math.abs(yawFactor2)), 1)
    ctx.beginPath()
    ctx.arc(0, 0, gimbalR2, 0, Math.PI * 2)
    strokeDoublePass(
      ctx,
      palette.accentBright,
      palette.accentBright,
      (1.5 + state.pointer.hoverCore * 0.5) * implosionScale,
      (0.82 + state.pointer.hoverCore * 0.18) * gimbalVisibility,
      3.0,
      0.26
    )
    ctx.restore()

    ctx.restore()
  }

  // 6. Central HexCore Singularity (compresses into launch point during inhale)
  if (state.handoffPhase !== "arcing" && coreVisibility > 0.01) {
    ctx.save()
    ctx.globalAlpha = coreVisibility
    ctx.translate(cx, cy)

    let coreScale =
      (1 +
        Math.sin(state.pulsePhase) * 0.08 +
        state.pointer.hoverCore * 0.14 +
        state.burstEnergy * 0.22 +
        state.milestoneFlash * 0.2) *
      scale
    if (state.handoffPhase === "inhaling") {
      coreScale = (1 + easedInhale * 0.85) * scale * Math.max(0.35, 1 - easedInhale * 0.55)
    }

    const beamCount = 8
    const beamLen =
      (35 + state.overchargeIntensity * 60 + state.burstEnergy * 28 + state.pointer.hoverCore * 14) *
      effectiveScale
    ctx.strokeStyle = `rgba(${palette.accentRgb}, ${0.18 + state.overchargeIntensity * 0.45 + state.burstEnergy * 0.25})`
    ctx.beginPath()
    for (let i = 0; i < beamCount; i += 2) {
      const angle = (i / beamCount) * Math.PI * 2 + state.outerAngle * 0.2
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(angle) * beamLen, Math.sin(angle) * beamLen)
    }
    ctx.lineWidth = 2 * scale
    ctx.stroke()

    ctx.beginPath()
    for (let i = 1; i < beamCount; i += 2) {
      const angle = (i / beamCount) * Math.PI * 2 + state.outerAngle * 0.2
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(angle) * beamLen, Math.sin(angle) * beamLen)
    }
    ctx.lineWidth = 1 * scale
    ctx.stroke()

    if (progressRatio > 0.45 && implosionAlpha > 0.05) {
      const pyramidAlpha = Math.min(1, (progressRatio - 0.45) / 0.35) * implosionAlpha
      const pySize = 24 * coreScale

      ctx.save()
      ctx.rotate(state.outerAngle * 0.25)
      ctx.strokeStyle = `rgba(${palette.accentRgb}, ${pyramidAlpha * 0.7})`
      ctx.lineWidth = 1 * scale
      ctx.beginPath()
      ctx.moveTo(0, -pySize)
      ctx.lineTo(pySize * 0.85, 0)
      ctx.lineTo(0, pySize)
      ctx.lineTo(-pySize * 0.85, 0)
      ctx.closePath()
      ctx.moveTo(0, -pySize)
      ctx.lineTo(0, pySize)
      ctx.moveTo(-pySize * 0.85, 0)
      ctx.lineTo(pySize * 0.85, 0)
      ctx.stroke()
      ctx.restore()
    }

    drawGlowSprite(ctx, sprites, 0, 0, (42 + state.overchargeIntensity * 34) * coreScale, 0.72)

    const coreSize = 16 * coreScale
    ctx.save()
    ctx.rotate(Math.PI / 4 + state.outerAngle * 0.5)
    ctx.beginPath()
    ctx.rect(-coreSize / 2, -coreSize / 2, coreSize, coreSize)
    ctx.fillStyle = `rgba(${palette.accentRgb}, 0.42)`
    ctx.fill()
    strokeDoublePass(ctx, palette.accent, palette.accentBright, 2, 0.95, 3.0, 0.28)
    ctx.restore()

    const innerSize = 9 * coreScale
    ctx.save()
    ctx.rotate(Math.PI / 4 - state.runicAngle * 0.5)
    ctx.beginPath()
    ctx.rect(-innerSize / 2, -innerSize / 2, innerSize, innerSize)
    ctx.fillStyle = state.overchargeIntensity > 0.5 ? "#FFFFFF" : palette.accentBright
    ctx.fill()
    ctx.restore()

    ctx.restore()
  }

  // 7. Interactive Click/Tap & Milestone Ripples
  if (state.ripples.length > 0) {
    ctx.save()
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const r = state.ripples[i]
      r.radius += dt * 420
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius)
      if (r.alpha <= 0.01) {
        state.ripples.splice(i, 1)
        continue
      }

      ctx.beginPath()
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(${r.colorRgb}, ${r.alpha * 0.8})`
      ctx.lineWidth = 2.2 * r.alpha + 0.6
      ctx.stroke()

      if (r.radius > 16) {
        ctx.beginPath()
        ctx.arc(r.x, r.y, r.radius * 0.72, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${r.secondaryRgb}, ${r.alpha * 0.5})`
        ctx.lineWidth = 1.2
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  // 8. Burst Sparks (shared pool for interactive pulses & conduit wake)
  if (state.shockwaveParticles.length > 0 && !state.shockwaveActive) {
    ctx.save()
    for (let i = state.shockwaveParticles.length - 1; i >= 0; i--) {
      const sp = state.shockwaveParticles[i]
      sp.x += sp.vx * dt
      sp.y += sp.vy * dt
      sp.vx *= 1 - dt * 2.2
      sp.vy *= 1 - dt * 2.2
      sp.alpha = Math.max(0, sp.alpha - dt * 1.65)
      if (sp.alpha <= 0.01) {
        state.shockwaveParticles.splice(i, 1)
        continue
      }
      ctx.beginPath()
      ctx.arc(sp.x, sp.y, sp.size * scale, 0, Math.PI * 2)
      ctx.fillStyle = sp.color
      ctx.globalAlpha = sp.alpha
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.restore()
  }

  // 9. Directed Singularity Conduit Bolt (arcing phase)
  if (state.handoffPhase === "arcing") {
    drawConduitBolt(ctx, state, sprites, arcP, scale, palette)
  }

  // 10. Supernova Shockwave Simulation (Legacy helper, zero shadowBlur)
  if (state.shockwaveActive) {
    state.shockwaveProgress += dt * 1.25
    const maxR = Math.sqrt(width * width + height * height) * 0.65
    const currentR = state.shockwaveProgress * maxR
    const alpha = Math.max(0, 1 - state.shockwaveProgress)

    ctx.beginPath()
    ctx.arc(cx, cy, currentR, 0, Math.PI * 2)
    strokeDoublePass(
      ctx,
      palette.accent,
      "#FFFFFF",
      Math.max(2, (1 - state.shockwaveProgress) * 12 * scale),
      alpha * 0.9,
      2.4,
      0.28
    )

    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(0, currentR - 15 * scale), 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${palette.accentRgb}, ${alpha * 0.6})`
    ctx.lineWidth = 3 * scale
    ctx.stroke()

    for (let i = 0; i < state.shockwaveParticles.length; i++) {
      const sp = state.shockwaveParticles[i]
      sp.x += sp.vx * dt
      sp.y += sp.vy * dt
      sp.alpha = Math.max(0, sp.alpha - dt * 1.2)
      if (sp.alpha <= 0.01) continue

      ctx.beginPath()
      ctx.arc(sp.x, sp.y, sp.size * scale, 0, Math.PI * 2)
      ctx.fillStyle = sp.color
      ctx.globalAlpha = sp.alpha
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.restore()

    if (state.shockwaveProgress >= 1) {
      state.shockwaveActive = false
      return false
    }
  }

  return true
}
