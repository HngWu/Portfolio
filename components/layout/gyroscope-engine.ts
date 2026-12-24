/**
 * Gyroscope Engine — Interactive, True-Theme 2D Canvas Physics & Render Pipeline
 *
 * Pure token-driven palette adaptation across all (theme, mode) combinations:
 * - Animated theme background (drifting aurora cores, mode-matched armillary / hex grid, ambient motes)
 * - Mode-aware orbit glyphs (Elder Futhark runes in quick, Hextech glyphs in deep)
 * - Pointer parallax, core hover resonance, interactive click/tap pulse ripples & spark bursts
 * - Staged milestone lock-in flares at 25% / 50% / 75% / 100%
 * - Zero obsidian darkening — blends directly into each theme's true --bg-void
 */

import { resolveCanvasPalette, type ThemeCanvasPalette } from "@/lib/theme-palette"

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
  targetAnchor: { x: number; y: number } | null
  beamActive: boolean
  beamProgress: number
  impactCoronaProgress: number
  pointer: GyroPointer
  offsetX: number
  offsetY: number
  lastTime: number | null
  elapsed: number
  displayProgress: number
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

export const DEFAULT_GYRO_PALETTE: GyroPalette = toGyroPalette(
  resolveCanvasPalette("legacy", "quick")
)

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
    targetAnchor: null,
    beamActive: false,
    beamProgress: 0,
    impactCoronaProgress: 0,
    pointer: { x: safeW / 2, y: safeH / 2, active: false, hoverCore: 0 },
    offsetX: 0,
    offsetY: 0,
    lastTime: null,
    elapsed: 0,
    displayProgress: 0,
  }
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

export function triggerImplosion(state: GyroscopeState, targetX: number, targetY: number): void {
  state.implosionActive = true
  state.implosionStartTime = null
  state.implosionProgress = 0
  state.targetAnchor = { x: targetX, y: targetY }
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

/**
 * Draws the live animated, theme-matched background behind the gyroscope:
 * drifting nebula/aurora cores, mode-matched structural rings/grid, and ambient motes.
 */
function drawAnimatedThemeBackground(
  ctx: CanvasRenderingContext2D,
  state: GyroscopeState,
  width: number,
  height: number,
  dt: number,
  palette: GyroPalette,
  reducedMotion: boolean
): void {
  const t = reducedMotion ? 0 : state.elapsed
  const accentBrightRgb = palette.accentBrightRgb ?? palette.primaryRgb
  const accentSoftRgb = palette.accentSoftRgb ?? palette.accentRgb
  const secondaryRgb = palette.secondaryRgb ?? palette.accentRgb
  const voidBgRgb = palette.voidBgRgb ?? "8, 8, 8"

  const parallaxX = state.offsetX * 1.4
  const parallaxY = state.offsetY * 1.4

  // 1. Drifting Aurora / Nebula Cores (subtle ambient wash fading into voidBg)
  const rMain = Math.max(width, height) * 0.46
  const x1 = width * 0.24 + Math.sin(t * 0.28) * 65 + parallaxX * 0.5
  const y1 = height * 0.30 + Math.cos(t * 0.22) * 45 + parallaxY * 0.5
  const g1 = ctx.createRadialGradient(x1, y1, 0, x1, y1, rMain)
  g1.addColorStop(0, `rgba(${palette.accentRgb}, 0.06)`)
  g1.addColorStop(0.5, `rgba(${accentSoftRgb}, 0.02)`)
  g1.addColorStop(1, `rgba(${voidBgRgb}, 0)`)
  ctx.fillStyle = g1
  ctx.fillRect(0, 0, width, height)

  const x2 = width * 0.78 + Math.cos(t * 0.24) * 58 - parallaxX * 0.4
  const y2 = height * 0.68 + Math.sin(t * 0.20) * 50 - parallaxY * 0.4
  const g2 = ctx.createRadialGradient(x2, y2, 0, x2, y2, rMain * 0.92)
  g2.addColorStop(0, `rgba(${secondaryRgb}, 0.055)`)
  g2.addColorStop(0.5, `rgba(${palette.primaryRgb}, 0.018)`)
  g2.addColorStop(1, `rgba(${voidBgRgb}, 0)`)
  ctx.fillStyle = g2
  ctx.fillRect(0, 0, width, height)

  const x3 = width * 0.52 + Math.sin(t * 0.18 + 1.8) * 80 + parallaxX * 0.25
  const y3 = height * 0.85 + Math.cos(t * 0.16 + 0.7) * 35 + parallaxY * 0.25
  const g3 = ctx.createRadialGradient(x3, y3, 0, x3, y3, rMain * 0.75)
  g3.addColorStop(0, `rgba(${accentBrightRgb}, 0.035)`)
  g3.addColorStop(1, `rgba(${voidBgRgb}, 0)`)
  ctx.fillStyle = g3
  ctx.fillRect(0, 0, width, height)

  // 2. Mode-matched animated structural layer
  ctx.save()
  if (palette.mode === "quick") {
    // Slow-rotating celestial armillary coordinate arcs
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
    // Slowly scrolling blueprint grid with subtle traveling pulse scanline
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

    // Soft traveling scan band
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
      m.x += (m.vx + Math.sin(t * 0.9 + m.phase) * 8) * dt
      m.y += m.vy * dt

      // Gentle push outward from active click/tap ripples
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

      if (m.y < -12) {
        m.y = height + 12
        m.x = Math.random() * width
      }
      if (m.x < -12) m.x = width + 12
      else if (m.x > width + 12) m.x = -12
    }
  }

  ctx.save()
  ctx.fillStyle = palette.accentBright
  ctx.globalAlpha = 0.18
  ctx.beginPath()
  for (let i = 0; i < state.ambientMotes.length; i++) {
    const m = state.ambientMotes[i]
    if (!m.isBright) continue
    ctx.moveTo(m.x + m.size, m.y)
    ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2)
  }
  ctx.fill()

  ctx.fillStyle = palette.accent
  ctx.globalAlpha = 0.12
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
  reducedMotion = false
): boolean {
  void isReady
  if (state.lastTime === null) {
    state.lastTime = now
  }
  const dt = Math.min(Math.max(0, (now - state.lastTime) / 1000), 0.05)
  state.lastTime = now
  state.elapsed += dt

  const baseCx = width / 2
  const baseCy = height / 2 - 35
  const minDim = Math.min(width, height)
  const scale = Math.max(0.75, Math.min(1.15, minDim / 650))

  // Smooth pointer parallax and core hover resonance
  const targetOffsetX =
    state.pointer.active && !reducedMotion
      ? ((state.pointer.x - baseCx) / Math.max(1, width * 0.5)) * 14
      : 0
  const targetOffsetY =
    state.pointer.active && !reducedMotion
      ? ((state.pointer.y - baseCy) / Math.max(1, height * 0.5)) * 12
      : 0
  const parallaxEase = 1 - Math.exp(-dt * 6)
  state.offsetX += (targetOffsetX - state.offsetX) * parallaxEase
  state.offsetY += (targetOffsetY - state.offsetY) * parallaxEase

  const cx = baseCx + state.offsetX
  const cy = baseCy + state.offsetY

  const distToCore = Math.hypot(state.pointer.x - cx, state.pointer.y - cy)
  const isHoveringCore = state.pointer.active && distToCore < BASE_RADIUS * 1.45 * scale
  state.pointer.hoverCore += ((isHoveringCore ? 1 : 0) - state.pointer.hoverCore) * (1 - Math.exp(-dt * 8))

  // Staged milestone lock-in flares at 25 / 50 / 75 / 100% with smoothed display progress
  const clampedProgress = Math.max(0, Math.min(100, progress))
  const progressEase = 1 - Math.exp(-dt * 8)
  state.displayProgress += (clampedProgress - state.displayProgress) * progressEase
  if (Math.abs(clampedProgress - state.displayProgress) < 0.05) {
    state.displayProgress = clampedProgress
  }
  const milestone = clampedProgress >= 95 ? 4 : clampedProgress >= 75 ? 3 : clampedProgress >= 50 ? 2 : clampedProgress >= 25 ? 1 : 0
  if (milestone > state.lastMilestone) {
    state.lastMilestone = milestone
    state.milestoneFlash = 1.0
    if (!reducedMotion && !state.implosionActive) {
      triggerPulse(state, cx, cy, palette, false)
    }
  }
  state.milestoneFlash = Math.max(0, state.milestoneFlash - dt * 2.4)
  state.burstEnergy = Math.max(0, state.burstEnergy - dt * 1.6)

  const progressRatio = state.displayProgress / 100
  let speedMultiplier =
    1 +
    progressRatio * 1.5 +
    state.pointer.hoverCore * 0.22 +
    state.burstEnergy * 1.8

  let implosionScale = 1.0
  let implosionAlpha = 1.0

  if (state.implosionActive) {
    state.implosionProgress = Math.min(1, state.implosionProgress + dt * 2.8)
    const p = state.implosionProgress
    const easedImplode = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
    implosionScale = Math.max(0.01, 1 - easedImplode)
    implosionAlpha = Math.max(0, 1 - easedImplode)
    speedMultiplier *= 1 + easedImplode * 5.0
  }

  const effectiveScale = scale * implosionScale
  const motionFactor = reducedMotion ? 0 : 1

  state.outerAngle += dt * 0.4 * speedMultiplier * motionFactor
  state.runicAngle -= dt * 0.3 * speedMultiplier * motionFactor
  state.gimbalPitch += dt * 0.8 * speedMultiplier * motionFactor
  state.gimbalYaw += dt * 0.6 * speedMultiplier * motionFactor
  state.pulsePhase += dt * 3.5 * motionFactor

  if (isOvercharging || state.implosionActive) {
    state.overchargeIntensity = Math.min(1, state.overchargeIntensity + dt * 3.5)
  }

  const accentBrightRgb = palette.accentBrightRgb ?? palette.primaryRgb
  const secondaryRgb = palette.secondaryRgb ?? palette.accentRgb
  const voidBgRgb = palette.voidBgRgb ?? "8, 8, 8"

  ctx.clearRect(0, 0, width, height)

  // 0. Live Animated Theme-Matched Background (gently fades out during implosion)
  if (implosionAlpha > 0.01) {
    ctx.save()
    ctx.globalAlpha = implosionAlpha
    drawAnimatedThemeBackground(ctx, state, width, height, dt, palette, reducedMotion)
    ctx.restore()
  }

  // 1. Ambient Center Core Glow (fades to voidBg)
  if (implosionAlpha > 0.01) {
    const hoverGlow = state.pointer.hoverCore * 0.06 + state.milestoneFlash * 0.1 + state.burstEnergy * 0.08
    const ambientGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, BASE_RADIUS * 1.95 * effectiveScale)
    const primaryAlpha = (0.06 + progressRatio * 0.05 + state.overchargeIntensity * 0.18 + hoverGlow) * implosionAlpha
    const accentAlpha = (0.035 + progressRatio * 0.04 + state.overchargeIntensity * 0.16 + hoverGlow) * implosionAlpha

    ambientGlow.addColorStop(0, `rgba(${accentBrightRgb}, ${Math.min(0.48, accentAlpha * 1.4)})`)
    ambientGlow.addColorStop(0.35, `rgba(${palette.accentRgb}, ${Math.min(0.36, primaryAlpha)})`)
    ambientGlow.addColorStop(0.7, `rgba(${secondaryRgb}, ${Math.min(0.2, primaryAlpha * 0.35)})`)
    ambientGlow.addColorStop(1, `rgba(${voidBgRgb}, 0)`)

    ctx.fillStyle = ambientGlow
    ctx.fillRect(0, 0, width, height)
  }

  // 2. Inward Particle Vortex
  if (implosionAlpha > 0.01) {
    ctx.save()
    const hueRgb = {
      primary: palette.primaryRgb,
      accent: palette.accentRgb,
      secondary: secondaryRgb,
      white: "255, 255, 255",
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
      const rgb = hueRgb[p.hue]

      const trailLen = Math.min(
        18 * effectiveScale,
        (1 - pDist / (BASE_RADIUS * 1.8 * effectiveScale + 0.1)) * 25 * effectiveScale
      )
      const prevX = px - Math.cos(p.angle + p.spiralSpeed * 0.2) * trailLen
      const prevY = py - Math.sin(p.angle + p.spiralSpeed * 0.2) * trailLen

      ctx.strokeStyle = `rgba(${rgb}, ${p.alpha * 0.45 * implosionAlpha})`
      ctx.lineWidth = p.size * 0.65 * implosionScale
      ctx.beginPath()
      ctx.moveTo(prevX, prevY)
      ctx.lineTo(px, py)
      ctx.stroke()

      ctx.fillStyle = `rgba(${rgb}, ${p.alpha * implosionAlpha})`
      ctx.beginPath()
      ctx.arc(px, py, Math.max(0.5, p.size * effectiveScale), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  // 3. Outer Celestial Ring with Progress Arc, Hover Brackets & Batched Ticks
  if (implosionAlpha > 0.01) {
    ctx.save()
    ctx.translate(cx, cy)
    const outerR = BASE_RADIUS * 1.35 * effectiveScale

    ctx.beginPath()
    ctx.arc(0, 0, outerR, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${palette.accentBrightRgb ?? palette.primaryRgb}, ${(0.12 + state.pointer.hoverCore * 0.14) * implosionAlpha})`
    ctx.lineWidth = 1
    ctx.stroke()

    // Progress-linked outer calibration arc
    ctx.save()
    ctx.rotate(-state.outerAngle * 0.25)
    ctx.setLineDash([4 * effectiveScale, 8 * effectiveScale])
    ctx.beginPath()
    ctx.arc(0, 0, outerR + 10 * effectiveScale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progressRatio)
    ctx.strokeStyle = `rgba(${accentBrightRgb}, ${(0.58 + state.milestoneFlash * 0.35) * implosionAlpha})`
    ctx.lineWidth = (1.3 + state.milestoneFlash * 1.2) * implosionScale
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()

    // Subtle hover caliper brackets around the core
    if (state.pointer.hoverCore > 0.02) {
      const brR = outerR + 22 * effectiveScale
      const span = 0.22
      ctx.strokeStyle = `rgba(${accentBrightRgb}, ${0.55 * state.pointer.hoverCore * implosionAlpha})`
      ctx.lineWidth = 1.5
      for (let q = 0; q < 4; q++) {
        const base = q * (Math.PI / 2) + Math.PI / 4
        ctx.beginPath()
        ctx.arc(0, 0, brR, base - span, base + span)
        ctx.stroke()
      }
    }

    // Batched rotating tick marks by tier
    ctx.rotate(state.outerAngle)

    ctx.beginPath()
    for (let i = 0; i < TICK_COUNT; i++) {
      if (i % 6 !== 0) continue
      const len = 9 * effectiveScale
      ctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
      ctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
    }
    ctx.strokeStyle = `rgba(${palette.accentRgb}, ${0.9 * implosionAlpha})`
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.beginPath()
    for (let i = 0; i < TICK_COUNT; i++) {
      if (i % 6 === 0 || i % 3 !== 0) continue
      const len = 5 * effectiveScale
      ctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
      ctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
    }
    ctx.strokeStyle = `rgba(${palette.primaryRgb}, ${0.65 * implosionAlpha})`
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.beginPath()
    for (let i = 0; i < TICK_COUNT; i++) {
      if (i % 3 === 0) continue
      const len = 2.5 * effectiveScale
      ctx.moveTo(TICK_COS[i] * (outerR - len), TICK_SIN[i] * (outerR - len))
      ctx.lineTo(TICK_COS[i] * outerR, TICK_SIN[i] * outerR)
    }
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 * implosionAlpha})`
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.shadowColor = palette.accent
    ctx.shadowBlur = (10 + state.milestoneFlash * 10) * implosionScale
    ctx.strokeStyle = `rgba(${palette.accentRgb}, ${0.88 * implosionAlpha})`
    ctx.lineWidth = 2 * implosionScale
    ctx.beginPath()
    ctx.arc(0, 0, outerR, 0, Math.PI * 0.4)
    ctx.stroke()

    ctx.shadowColor = palette.accentBright
    ctx.strokeStyle = `rgba(${accentBrightRgb}, ${0.92 * implosionAlpha})`
    ctx.beginPath()
    ctx.arc(0, 0, outerR, Math.PI, Math.PI * 1.35)
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.restore()
  }

  // 4. Counter-Spinning Mode-Matched Glyph Orbit Track (Elder Futhark vs Hextech)
  if (implosionAlpha > 0.01) {
    const glyphs = palette.mode === "deep" ? DEEP_HEXTECH_GLYPHS : QUICK_RUNES
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(state.runicAngle)
    const runicR = BASE_RADIUS * 1.05 * effectiveScale

    ctx.beginPath()
    ctx.arc(0, 0, runicR, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${secondaryRgb}, ${0.42 * implosionAlpha})`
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
    const allActive = state.overchargeIntensity > 0

    if (!allActive) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.24 * implosionAlpha})`
      ctx.shadowBlur = 0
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
    ctx.globalAlpha = implosionAlpha
    ctx.shadowBlur = (7 + state.overchargeIntensity * 10 + state.milestoneFlash * 8) * implosionAlpha
    ctx.shadowColor = palette.accentBright
    ctx.fillStyle = palette.accentBright
    for (let i = 0; i <= activeLimit; i += 2) {
      const rx = RUNE_COS[i] * runicR
      const ry = RUNE_SIN[i] * runicR
      ctx.translate(rx, ry)
      ctx.rotate(RUNE_ANGLE[i] + Math.PI / 2)
      ctx.fillText(glyphs[i], 0, 0)
      ctx.rotate(-(RUNE_ANGLE[i] + Math.PI / 2))
      ctx.translate(-rx, -ry)
    }

    ctx.shadowColor = palette.accent
    ctx.fillStyle = palette.primary
    for (let i = 1; i <= activeLimit; i += 2) {
      const rx = RUNE_COS[i] * runicR
      const ry = RUNE_SIN[i] * runicR
      ctx.translate(rx, ry)
      ctx.rotate(RUNE_ANGLE[i] + Math.PI / 2)
      ctx.fillText(glyphs[i], 0, 0)
      ctx.rotate(-(RUNE_ANGLE[i] + Math.PI / 2))
      ctx.translate(-rx, -ry)
    }

    ctx.shadowBlur = 0
    ctx.globalAlpha = 1
    ctx.restore()
  }

  // 5. 3D-Oscillating Gyroscope Gimbal Rings (pointer-biased pitch/yaw)
  if (implosionAlpha > 0.01) {
    ctx.save()
    ctx.translate(cx, cy)

    const pointerBiasY = state.offsetY * 0.025
    const pointerBiasX = state.offsetX * 0.025

    const gimbalR1 = BASE_RADIUS * 0.75 * effectiveScale
    const pitchFactor1 = Math.cos(state.gimbalPitch + pointerBiasY)
    ctx.save()
    ctx.rotate(state.outerAngle * 0.5)
    ctx.scale(1, Math.max(0.15, Math.abs(pitchFactor1)))
    ctx.beginPath()
    ctx.arc(0, 0, gimbalR1, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${palette.accentRgb}, ${(0.8 + state.milestoneFlash * 0.2) * implosionAlpha})`
    ctx.lineWidth = (1.5 + state.pointer.hoverCore * 0.5) * implosionScale
    ctx.shadowColor = palette.accent
    ctx.shadowBlur = 8 * implosionScale
    ctx.stroke()
    ctx.restore()

    const gimbalR2 = BASE_RADIUS * 0.52 * effectiveScale
    const yawFactor2 = Math.sin(state.gimbalYaw + pointerBiasX)
    ctx.save()
    ctx.rotate(state.runicAngle * 0.7)
    ctx.scale(Math.max(0.15, Math.abs(yawFactor2)), 1)
    ctx.beginPath()
    ctx.arc(0, 0, gimbalR2, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${accentBrightRgb}, ${(0.82 + state.pointer.hoverCore * 0.18) * implosionAlpha})`
    ctx.lineWidth = (1.5 + state.pointer.hoverCore * 0.5) * implosionScale
    ctx.shadowColor = palette.accentBright
    ctx.shadowBlur = 8 * implosionScale
    ctx.stroke()
    ctx.restore()

    ctx.restore()
  }

  // 6. Central HexCore Singularity & Rubik Pyramid Wireframe Projection
  ctx.save()
  ctx.translate(cx, cy)

  let coreScale =
    (1 +
      Math.sin(state.pulsePhase) * 0.08 +
      state.pointer.hoverCore * 0.14 +
      state.burstEnergy * 0.22 +
      state.milestoneFlash * 0.2) *
    scale
  if (state.overchargeIntensity > 0) {
    coreScale = (1 + state.overchargeIntensity * (state.implosionActive ? 1.8 : 1.5)) * scale
  }

  const beamCount = 8
  const beamLen =
    (35 + state.overchargeIntensity * 80 + state.burstEnergy * 28 + state.pointer.hoverCore * 14) *
    (state.implosionActive ? effectiveScale : scale)
  ctx.strokeStyle = `rgba(${palette.accentRgb}, ${0.18 + state.overchargeIntensity * 0.55 + state.burstEnergy * 0.25})`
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

  const coreSize = 16 * coreScale
  ctx.save()
  ctx.rotate(Math.PI / 4 + state.outerAngle * 0.5)
  ctx.beginPath()
  ctx.rect(-coreSize / 2, -coreSize / 2, coreSize, coreSize)
  ctx.fillStyle = `rgba(${palette.accentRgb}, 0.38)`
  ctx.strokeStyle = palette.accentBright
  ctx.lineWidth = 2
  ctx.shadowColor = palette.accent
  ctx.shadowBlur = 18 + state.overchargeIntensity * 24 + state.burstEnergy * 14
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  const innerSize = 9 * coreScale
  ctx.save()
  ctx.rotate(Math.PI / 4 - state.runicAngle * 0.5)
  ctx.beginPath()
  ctx.rect(-innerSize / 2, -innerSize / 2, innerSize, innerSize)
  ctx.fillStyle = state.overchargeIntensity > 0.5 ? "#FFFFFF" : palette.accentBright
  ctx.shadowColor = palette.accentBright
  ctx.shadowBlur = 14 + state.overchargeIntensity * 20
  ctx.fill()
  ctx.restore()

  ctx.restore()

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

  // 8. Burst Sparks (shared pool for interactive pulses & shockwaves)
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

  // 9. High-Velocity Directed Energy Beam (Handoff to 3D Hero Tile)
  if (state.implosionActive && state.targetAnchor) {
    if (state.implosionProgress >= 0.35) {
      state.beamActive = true
      state.beamProgress += dt * 3.4
    }

    if (state.beamActive && state.beamProgress <= 1.25) {
      const beamP = Math.min(1, state.beamProgress)
      const beamAlpha = beamP < 0.25 ? beamP / 0.25 : Math.max(0, 1 - (beamP - 0.25) / 0.75)

      const targetX = state.targetAnchor.x
      const targetY = state.targetAnchor.y
      const timeSec = now / 1000

      const midX = (cx + targetX) / 2 + Math.sin(timeSec * 12) * 14 * scale
      const midY = Math.min(cy, targetY) - 54 * scale + Math.cos(timeSec * 10) * 12 * scale

      const headX = (1 - beamP) * (1 - beamP) * cx + 2 * (1 - beamP) * beamP * midX + beamP * beamP * targetX
      const headY = (1 - beamP) * (1 - beamP) * cy + 2 * (1 - beamP) * beamP * midY + beamP * beamP * targetY

      ctx.save()
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.quadraticCurveTo(midX, midY, headX, headY)
      ctx.strokeStyle = `rgba(${palette.accentRgb}, ${beamAlpha * 0.95})`
      ctx.lineWidth = 6 * scale
      ctx.shadowColor = palette.accent
      ctx.shadowBlur = 22
      ctx.stroke()

      ctx.strokeStyle = `rgba(${accentBrightRgb}, ${beamAlpha * 0.9})`
      ctx.lineWidth = 3 * scale
      ctx.shadowColor = palette.accentBright
      ctx.shadowBlur = 14
      ctx.stroke()

      ctx.strokeStyle = `rgba(255, 255, 255, ${beamAlpha})`
      ctx.lineWidth = 1.8 * scale
      ctx.shadowBlur = 0
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(headX, headY, (12 + Math.sin(timeSec * 60) * 6) * scale, 0, Math.PI * 2)
      ctx.fillStyle = palette.accentBright
      ctx.shadowColor = palette.accentBright
      ctx.shadowBlur = 24
      ctx.fill()
      ctx.restore()

      if (beamP >= 0.8) {
        state.impactCoronaProgress += dt * 2.2
        const coronaP = Math.min(1, state.impactCoronaProgress)
        const coronaR = coronaP * 260 * scale
        const coronaAlpha = Math.max(0, 1 - coronaP)

        ctx.save()
        ctx.beginPath()
        ctx.arc(targetX, targetY, coronaR, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${accentBrightRgb}, ${coronaAlpha * 0.85})`
        ctx.lineWidth = Math.max(1.5, (1 - coronaP) * 9 * scale)
        ctx.shadowColor = palette.accentBright
        ctx.shadowBlur = 20
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(targetX, targetY, coronaR * 0.72, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${secondaryRgb}, ${coronaAlpha * 0.65})`
        ctx.lineWidth = Math.max(1, (1 - coronaP) * 4 * scale)
        ctx.shadowBlur = 0
        ctx.stroke()
        ctx.restore()
      }
    }
  }

  // 10. Supernova Shockwave Simulation (Fallback & Legacy)
  if (state.shockwaveActive) {
    state.shockwaveProgress += dt * 1.25
    const maxR = Math.sqrt(width * width + height * height) * 0.65
    const currentR = state.shockwaveProgress * maxR
    const alpha = Math.max(0, 1 - state.shockwaveProgress)

    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, currentR, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`
    ctx.lineWidth = Math.max(2, (1 - state.shockwaveProgress) * 12 * scale)
    ctx.shadowColor = palette.accent
    ctx.shadowBlur = 22
    ctx.stroke()

    ctx.shadowBlur = 0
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
