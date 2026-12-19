/**
 * Core Collapse — pure 2D canvas animation engine for the Quick-Pitch ⇄ Deep-Dive
 * mode toggle. Token-driven palette morphing between the exact outgoing and incoming
 * theme palettes, driven by real delta-time for consistent speed across refresh rates.
 */

import {
  hexToRgbString,
  lerpHex,
  resolveCanvasPalette,
  type ThemeCanvasPalette,
} from "@/lib/theme-palette"

export type CollapseDirection = "gold-to-blue" | "blue-to-gold"

const DURATION = 1000 // ms

export interface CollapsePalettePair {
  from: ThemeCanvasPalette
  to: ThemeCanvasPalette
}

export interface CollapseState {
  startTime: number | null
  lastTime: number | null
  direction: CollapseDirection
  fromPalette: ThemeCanvasPalette
  toPalette: ThemeCanvasPalette
  particles: Particle[]
  shards: Shard[]
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  size: number
  isSecondary: boolean
}

interface Shard {
  angle: number
  radius: number
  len: number
  spin: number
  isTarget: boolean
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4)
}
function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t
}

function strokeHex(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  color: string,
  width: number,
  alpha: number
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.shadowBlur = 16
  ctx.shadowColor = color
  ctx.beginPath()
  for (let i = 0; i <= 6; i++) {
    const a = rotation + (i / 6) * Math.PI * 2
    const x = cx + Math.cos(a) * radius
    const y = cy + Math.sin(a) * radius
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.restore()
}

function rgbaFromHex(hex: string, a: number): string {
  return `rgba(${hexToRgbString(hex)}, ${clamp01(a)})`
}

function drawBatchedParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  color: string,
  alphaScale: number
) {
  if (alphaScale <= 0.01) return
  ctx.fillStyle = color

  // Outer soft halo pass (zero shadowBlur)
  ctx.globalAlpha = clamp01(alphaScale * 0.24)
  ctx.beginPath()
  for (let i = 0; i < particles.length; i++) {
    const part = particles[i]
    const r = part.size * 2.2
    ctx.moveTo(part.x + r, part.y)
    ctx.arc(part.x, part.y, r, 0, Math.PI * 2)
  }
  ctx.fill()

  // Crisp inner core pass
  ctx.globalAlpha = clamp01(alphaScale * 0.9)
  ctx.beginPath()
  for (let i = 0; i < particles.length; i++) {
    const part = particles[i]
    ctx.moveTo(part.x + part.size, part.y)
    ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2)
  }
  ctx.fill()
}

/** Build the per-transition particle/shard set sized to viewport and theme pair. */
export function initCollapse(
  direction: CollapseDirection,
  w: number,
  h: number,
  palettes?: CollapsePalettePair
): CollapseState {
  const defaultFrom = resolveCanvasPalette(
    "legacy",
    direction === "gold-to-blue" ? "quick" : "deep"
  )
  const defaultTo = resolveCanvasPalette(
    "legacy",
    direction === "gold-to-blue" ? "deep" : "quick"
  )
  const fromPalette = palettes?.from ?? defaultFrom
  const toPalette = palettes?.to ?? defaultTo

  const cores = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4
  const particleCount = cores < 4 ? 56 : cores < 8 ? 96 : 140
  const cx = w / 2
  const cy = h / 2
  const maxR = Math.hypot(w, h) / 2

  const particles: Particle[] = []
  for (let i = 0; i < particleCount; i++) {
    const a = Math.random() * Math.PI * 2
    const r = Math.random() * maxR * 0.9
    const speed = 60 + Math.random() * 220
    particles.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      vx: Math.cos(a) * speed * (direction === "gold-to-blue" ? -1 : 1),
      vy: Math.sin(a) * speed * (direction === "gold-to-blue" ? -1 : 1),
      life: 0.5 + Math.random() * 0.5,
      size: 1 + Math.random() * 2.2,
      isSecondary: i % 3 === 0,
    })
  }

  const shards: Shard[] = []
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 6; i++) {
      shards.push({
        angle: (i / 6) * Math.PI * 2 + ring * (Math.PI / 6),
        radius: (ring === 0 ? 0.42 : 0.7) * Math.min(w, h) * 0.18,
        len: 0.16 * Math.min(w, h),
        spin: (Math.random() - 0.5) * 2,
        isTarget: ring === 1,
      })
    }
  }

  return {
    startTime: null,
    lastTime: null,
    direction,
    fromPalette,
    toPalette,
    particles,
    shards,
  }
}

/**
 * Advance + render one frame. Returns false when the effect is done.
 */
export function drawCollapse(
  ctx: CanvasRenderingContext2D,
  state: CollapseState,
  now: number,
  w: number,
  h: number
): boolean {
  if (state.startTime === null) state.startTime = now
  if (state.lastTime === null) state.lastTime = now

  const elapsed = now - state.startTime
  const dt = Math.min(Math.max(0.001, (now - state.lastTime) / 1000), 0.05)
  state.lastTime = now

  const p = clamp01(elapsed / DURATION)
  if (p >= 1) return false

  const cx = w / 2
  const cy = h / 2
  const maxR = Math.hypot(w, h) / 2
  const { fromPalette, toPalette } = state

  // Smoothly interpolate theme-tinted backdrop from outgoing -> incoming theme
  const bgHex = lerpHex(fromPalette.voidBg, toPalette.voidBg, p)
  ctx.globalCompositeOperation = "source-over"
  ctx.fillStyle = bgHex
  ctx.fillRect(0, 0, w, h)

  ctx.globalCompositeOperation = "lighter"

  if (state.direction === "gold-to-blue") {
    // Phase A: outgoing wash covers, shards retract, peak hex seal flashes.
    // Phase B: incoming shockwave ring & rays explode outward.
    const coverP = easeInOutCubic(clamp01(p / 0.55))
    const burstP = easeOutQuart(clamp01((p - 0.4) / 0.6))

    const washR = maxR * (0.2 + coverP * 0.9)
    const washA = (1 - burstP) * 0.32
    if (washA > 0.01) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, washR)
      g.addColorStop(0, rgbaFromHex(fromPalette.accentBright, washA))
      g.addColorStop(0.5, rgbaFromHex(fromPalette.accent, washA * 0.5))
      g.addColorStop(1, rgbaFromHex(fromPalette.accentSoft, 0))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }

    // Retracting shards
    for (const s of state.shards) {
      const retract = 1 - easeInOutCubic(clamp01(p / 0.5))
      const r = s.radius * retract
      const a = clamp01(retract * 1.2) * 0.9
      if (a < 0.02) continue
      const ang = s.angle + s.spin * p
      const strokeCol = s.isTarget ? toPalette.accentBright : fromPalette.accentBright
      ctx.save()
      ctx.globalAlpha = a
      ctx.strokeStyle = strokeCol
      ctx.lineWidth = 2
      ctx.shadowBlur = 10
      ctx.shadowColor = strokeCol
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r)
      ctx.lineTo(cx + Math.cos(ang) * (r + s.len), cy + Math.sin(ang) * (r + s.len))
      ctx.stroke()
      ctx.restore()
    }

    // Central hex-core peak seal flash
    const coreP = clamp01(1 - Math.abs(p - 0.5) * 3)
    if (coreP > 0.01) {
      strokeHex(ctx, cx, cy, Math.min(w, h) * 0.12, p * 1.5, fromPalette.accentBright, 3, coreP)
      strokeHex(ctx, cx, cy, Math.min(w, h) * 0.16, -p * 1.2, toPalette.accentBright, 2, coreP * 0.72)
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.18)
      g.addColorStop(0, rgbaFromHex(fromPalette.accentBright, coreP * 0.58))
      g.addColorStop(0.55, rgbaFromHex(toPalette.accent, coreP * 0.25))
      g.addColorStop(1, rgbaFromHex(toPalette.accent, 0))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }

    // Incoming shockwave ring + radial rays
    if (burstP > 0.001 && burstP < 1) {
      const ringR = burstP * maxR * 1.1
      strokeHex(ctx, cx, cy, ringR, burstP * 0.8, toPalette.accentBright, 2.5, (1 - burstP) * 0.9)
      strokeHex(ctx, cx, cy, ringR * 0.8, -burstP * 0.6, toPalette.accent, 2, (1 - burstP) * 0.7)

      ctx.save()
      ctx.globalAlpha = (1 - burstP) * 0.38
      ctx.strokeStyle = toPalette.accent
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR)
      }
      ctx.stroke()
      ctx.restore()
    }

    // Step particles with real dt
    const inward = easeInOutCubic(clamp01(p / 0.5))
    const outward = easeOutQuart(clamp01((p - 0.45) / 0.55))
    const dir = p < 0.5 ? -1 : 1
    const mag = p < 0.5 ? inward : outward
    for (let i = 0; i < state.particles.length; i++) {
      const part = state.particles[i]
      part.x += part.vx * dt * dir * mag
      part.y += part.vy * dt * dir * mag
    }

    const color = p < 0.5 ? fromPalette.accentBright : toPalette.accentBright
    const alphaScale = clamp01(1 - Math.abs(p - 0.5) * 1.35)
    drawBatchedParticles(ctx, state.particles, color, alphaScale)
  } else {
    // Deep -> Quick ("dissolve & diffuse")
    const dissolveP = easeOutQuart(clamp01(p / 0.5))
    const diffuseP = easeInOutCubic(clamp01((p - 0.35) / 0.65))

    // Outgoing drafting grid dissolving
    const gridA = (1 - dissolveP) * 0.46
    if (gridA > 0.01) {
      ctx.save()
      ctx.globalAlpha = gridA
      ctx.strokeStyle = fromPalette.accent
      ctx.lineWidth = 1
      const gap = 44
      const drift = dissolveP * 30
      ctx.beginPath()
      for (let x = -drift % gap; x < w; x += gap) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
      }
      for (let y = -drift % gap; y < h; y += gap) {
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
      }
      ctx.stroke()
      ctx.restore()
    }

    // Incoming radial diffusion expanding outward
    if (diffuseP > 0.001) {
      const diffR = diffuseP * maxR * 1.2
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, diffR)
      g.addColorStop(0, rgbaFromHex(toPalette.accentBright, diffuseP * 0.34))
      g.addColorStop(0.4, rgbaFromHex(toPalette.accent, diffuseP * 0.22))
      g.addColorStop(0.75, rgbaFromHex(toPalette.accentSoft, diffuseP * 0.1))
      g.addColorStop(1, rgbaFromHex(toPalette.accent, 0))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      strokeHex(ctx, cx, cy, diffR * 0.85, diffuseP * 0.9, toPalette.accentBright, 2, (1 - diffuseP) * 0.6 + 0.1)
    }

    for (let i = 0; i < state.particles.length; i++) {
      const part = state.particles[i]
      part.x += part.vx * dt * dissolveP
      part.y += part.vy * dt * dissolveP
    }

    const colorMix = clamp01((p - 0.2) / 0.6)
    const particleColor = lerpHex(fromPalette.accentBright, toPalette.accentBright, colorMix)
    drawBatchedParticles(ctx, state.particles, particleColor, clamp01(1 - p + 0.12))

    if (p > 0.6) {
      const settleP = clamp01((p - 0.6) / 0.4)
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.25)
      g.addColorStop(0, rgbaFromHex(toPalette.accentBright, settleP * 0.48))
      g.addColorStop(1, rgbaFromHex(toPalette.accent, 0))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }
  }

  ctx.globalCompositeOperation = "source-over"
  ctx.globalAlpha = 1
  ctx.shadowBlur = 0

  return true
}
