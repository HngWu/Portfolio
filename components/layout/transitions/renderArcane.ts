import { resolveCanvasPalette, type ThemeCanvasPalette } from "@/lib/theme-palette"
import type { PresetRenderer, TransitionMode, TransitionOrigin } from "./types"
import { rgba, clamp01, easeInOutQuart, easeOutQuint, drawBatchedCircleParticles } from "./types"

export interface ArcaneParticle {
  x: number
  y: number
  angle: number
  angularSpeed: number
  spiralRadius: number
  baseRadius: number
  size: number
  baseAlpha: number
  isAlt: boolean
  seed: number
}

export interface ArcaneRuneRing {
  radius: number
  speed: number
  direction: 1 | -1
  tickCount: number
  glyphCount: number
  isAlt: boolean
}

export interface ArcaneBurstRay {
  angle: number
  width: number
  lengthRatio: number
  isAlt: boolean
}

export interface ArcaneState {
  origin: TransitionOrigin
  maxRadius: number
  mode: TransitionMode
  palette: ThemeCanvasPalette
  vortexParticles: ArcaneParticle[]
  runeRings: ArcaneRuneRing[]
  burstRays: ArcaneBurstRay[]
}

export const arcaneRenderer: PresetRenderer<ArcaneState> = {
  initState: (mode, w, h, origin, palette) => {
    const resolvedPalette = palette ?? resolveCanvasPalette("legacy", mode)
    const dx = Math.max(origin.x, w - origin.x)
    const dy = Math.max(origin.y, h - origin.y)
    const maxRadius = Math.sqrt(dx * dx + dy * dy) + 100

    const particleCount = mode === "quick" ? 80 : 108
    const vortexParticles: ArcaneParticle[] = new Array(particleCount)

    for (let i = 0; i < particleCount; i++) {
      const baseR = 30 + Math.random() * (maxRadius * 0.75)
      vortexParticles[i] = {
        x: origin.x,
        y: origin.y,
        angle: (i / particleCount) * Math.PI * 2,
        angularSpeed: (0.8 + Math.random() * 1.4) * (i % 3 === 0 ? -1 : 1),
        spiralRadius: baseR,
        baseRadius: baseR,
        size: 1.2 + Math.random() * 2.2,
        baseAlpha: 0.35 + Math.random() * 0.55,
        isAlt: i % 2 === 1,
        seed: Math.random() * 100,
      }
    }

    const runeRings: ArcaneRuneRing[] = [
      { radius: 80, speed: 0.5, direction: 1, tickCount: 16, glyphCount: 8, isAlt: false },
      { radius: 160, speed: 0.35, direction: -1, tickCount: 24, glyphCount: 12, isAlt: true },
      { radius: 260, speed: 0.22, direction: 1, tickCount: 36, glyphCount: 16, isAlt: false },
    ]

    const rayCount = 28
    const burstRays: ArcaneBurstRay[] = new Array(rayCount)
    for (let i = 0; i < rayCount; i++) {
      burstRays[i] = {
        angle: (i / rayCount) * Math.PI * 2,
        width: 1.5 + (i % 3) * 1.2,
        lengthRatio: 0.7 + (i % 4) * 0.15,
        isAlt: i % 2 === 1,
      }
    }

    return {
      origin,
      maxRadius,
      mode,
      palette: resolvedPalette,
      vortexParticles,
      runeRings,
      burstRays,
    }
  },

  drawCover: (ctx, state, p, w, h, _mode, _dt, direction = "forward") => {
    ctx.save()
    const eased = easeInOutQuart(p)
    const isReverse = direction === "reverse"
    const currentR = isReverse
      ? (1 - eased * 0.85) * state.maxRadius * 1.15
      : eased * state.maxRadius * 1.15
    const ox = state.origin.x
    const oy = state.origin.y
    const pal = state.palette

    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = rgba(pal.voidBg, clamp01(0.14 + p * 1.02))
    ctx.fillRect(0, 0, w, h)

    if (currentR > 2) {
      const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, currentR)
      grad.addColorStop(0, rgba(pal.voidBg, isReverse ? clamp01(p * 1.2) : 1))
      grad.addColorStop(0.65, rgba(pal.accentDeep, clamp01(0.76 * (1 - p * 0.3))))
      grad.addColorStop(0.9, rgba(pal.accentBright, clamp01(0.72 * (1 - Math.max(0, p - 0.7) / 0.3))))
      grad.addColorStop(1, rgba(pal.primary, 0))

      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(ox, oy, currentR, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = rgba(pal.accentBright, clamp01(0.85 * (1 - p * 0.55)))
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.arc(ox, oy, currentR, 0, Math.PI * 2)
      ctx.stroke()

      for (let s = 1; s <= 3; s++) {
        const subR = currentR * (s / 4)
        ctx.strokeStyle = rgba(s % 2 === 0 ? pal.primary : pal.accent, 0.35 * p * (1 - Math.max(0, p - 0.8) / 0.2))
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(ox, oy, subR, 0, Math.PI * 2)
        ctx.stroke()
      }
    }

    const dirSign = isReverse ? -1 : 1
    for (let i = 0; i < state.vortexParticles.length; i++) {
      const pt = state.vortexParticles[i]
      const r = pt.baseRadius * (1 - eased * 0.6)
      const ang = pt.angle + dirSign * eased * pt.angularSpeed * 2.5
      pt.x = ox + Math.cos(ang) * r
      pt.y = oy + Math.sin(ang) * r
    }
    drawBatchedCircleParticles(ctx, state.vortexParticles, pal.accentBright, pal.primary, clamp01(p * 1.15))

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawHolding: (ctx, state, elapsed, w, h) => {
    ctx.save()
    const t = elapsed > 100 ? elapsed * 0.001 : elapsed
    const ox = state.origin.x
    const oy = state.origin.y
    const pal = state.palette

    ctx.fillStyle = pal.voidBg
    ctx.fillRect(0, 0, w, h)

    // Harmonic runic energy waves
    const wavePeriod = 1.2
    const wavePhase = (t % wavePeriod) / wavePeriod
    const waveR = 50 + wavePhase * (state.maxRadius * 0.7)
    const waveAlpha = (1 - wavePhase) * 0.62

    ctx.strokeStyle = rgba(pal.primary, waveAlpha)
    ctx.lineWidth = 2
    ctx.shadowColor = pal.primary
    ctx.shadowBlur = 12
    ctx.beginPath()
    ctx.arc(ox, oy, waveR, 0, Math.PI * 2)
    ctx.stroke()
    ctx.shadowBlur = 0

    const wavePhase2 = ((t + 0.6) % wavePeriod) / wavePeriod
    const waveR2 = 50 + wavePhase2 * (state.maxRadius * 0.7)
    const waveAlpha2 = (1 - wavePhase2) * 0.44

    ctx.strokeStyle = rgba(pal.accentBright, waveAlpha2)
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(ox, oy, waveR2, 0, Math.PI * 2)
    ctx.stroke()

    // Dual counter-rotating rune rings
    for (let rIdx = 0; rIdx < state.runeRings.length; rIdx++) {
      const ring = state.runeRings[rIdx]
      const ringColor = ring.isAlt ? pal.primary : pal.accentBright
      const currentRot = ring.direction * t * ring.speed
      const radius = ring.radius

      ctx.strokeStyle = rgba(ringColor, 0.45)
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(ox, oy, radius, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = rgba(ringColor, 0.25)
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(ox, oy, radius - 6, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = rgba(ringColor, 0.65)
      ctx.lineWidth = 1.2
      ctx.beginPath()
      for (let tk = 0; tk < ring.tickCount; tk++) {
        const tickAngle = currentRot + (tk / ring.tickCount) * Math.PI * 2
        const innerLen = tk % 4 === 0 ? 12 : 6
        ctx.moveTo(ox + Math.cos(tickAngle) * (radius - innerLen), oy + Math.sin(tickAngle) * (radius - innerLen))
        ctx.lineTo(ox + Math.cos(tickAngle) * (radius + 4), oy + Math.sin(tickAngle) * (radius + 4))
      }
      ctx.stroke()

      ctx.fillStyle = rgba(ringColor, 0.85)
      for (let g = 0; g < ring.glyphCount; g++) {
        const glyphAngle = currentRot + (g / ring.glyphCount) * Math.PI * 2
        const gx = ox + Math.cos(glyphAngle) * radius
        const gy = oy + Math.sin(glyphAngle) * radius

        if (g % 2 === 0) {
          ctx.beginPath()
          ctx.moveTo(gx, gy - 4)
          ctx.lineTo(gx + 3, gy)
          ctx.lineTo(gx, gy + 4)
          ctx.lineTo(gx - 3, gy)
          ctx.closePath()
          ctx.fill()
        } else {
          const ca = glyphAngle + Math.PI / 2
          ctx.strokeStyle = rgba(ringColor, 0.85)
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(gx + Math.cos(ca) * 3, gy + Math.sin(ca) * 3)
          ctx.lineTo(gx, gy)
          ctx.lineTo(gx - Math.cos(ca) * 3, gy - Math.sin(ca) * 3)
          ctx.stroke()
        }
      }
    }

    // Central runic sigil core
    const corePulse = 0.5 + 0.5 * Math.sin(t * 2.5)
    ctx.shadowColor = pal.accentBright
    ctx.shadowBlur = 16 * corePulse
    ctx.fillStyle = rgba(pal.accentBright, 0.35 + corePulse * 0.25)
    ctx.beginPath()
    ctx.arc(ox, oy, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0

    ctx.strokeStyle = rgba(pal.accentBright, 0.62)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? 38 : 14
      const ang = (i / 16) * Math.PI * 2 + t * 0.2
      const sx = ox + Math.cos(ang) * r
      const sy = oy + Math.sin(ang) * r
      if (i === 0) ctx.moveTo(sx, sy)
      else ctx.lineTo(sx, sy)
    }
    ctx.closePath()
    ctx.stroke()

    // Vortex particle storm
    for (let i = 0; i < state.vortexParticles.length; i++) {
      const pt = state.vortexParticles[i]
      const cycleTime = (t * 45 + pt.seed * 3) % (state.maxRadius * 0.65)
      const currentR = Math.max(12, state.maxRadius * 0.65 - cycleTime)
      const spiralAngle = pt.angle + Math.log(currentR + 1) * 3.5 + t * pt.angularSpeed * 0.8
      pt.x = ox + Math.cos(spiralAngle) * currentR
      pt.y = oy + Math.sin(spiralAngle) * currentR
    }
    drawBatchedCircleParticles(ctx, state.vortexParticles, pal.accentBright, pal.primary, 0.78)

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawReveal: (ctx, state, p, w, h, _mode, _dt, direction = "forward") => {
    ctx.save()
    const eased = easeOutQuint(p)
    const dirSign = direction === "reverse" ? -1 : 1
    const apertureR = eased * state.maxRadius * 1.3
    const ox = state.origin.x
    const oy = state.origin.y
    const remainingAlpha = clamp01(1 - p)
    const pal = state.palette

    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = pal.voidBg
    ctx.fillRect(0, 0, w, h)

    if (apertureR > 0) {
      ctx.globalCompositeOperation = "destination-out"
      ctx.beginPath()
      ctx.arc(ox, oy, apertureR, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.globalCompositeOperation = "source-over"
    if (apertureR > 0 && remainingAlpha > 0.01) {
      for (let i = 0; i < state.burstRays.length; i++) {
        const ray = state.burstRays[i]
        const rayAngle = ray.angle + dirSign * eased * 0.4
        const rayLength = apertureR + state.maxRadius * ray.lengthRatio * (1 - p)
        ctx.strokeStyle = rgba(ray.isAlt ? pal.primary : pal.accentBright, remainingAlpha * 0.72)
        ctx.lineWidth = ray.width * (1 - p * 0.4)
        ctx.beginPath()
        ctx.moveTo(ox + Math.cos(rayAngle) * apertureR, oy + Math.sin(rayAngle) * apertureR)
        ctx.lineTo(ox + Math.cos(rayAngle) * rayLength, oy + Math.sin(rayAngle) * rayLength)
        ctx.stroke()
      }

      ctx.strokeStyle = rgba(pal.accentBright, remainingAlpha * 0.9)
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(ox, oy, apertureR, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = rgba(pal.accentBright, remainingAlpha * 0.6)
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(ox, 0)
      ctx.lineTo(ox, Math.max(0, oy - apertureR))
      ctx.moveTo(ox, Math.min(h, oy + apertureR))
      ctx.lineTo(ox, h)
      ctx.stroke()
    }

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  updateOrigin: (state, origin, w, h) => {
    state.origin = origin
    const dx = Math.max(origin.x, w - origin.x)
    const dy = Math.max(origin.y, h - origin.y)
    state.maxRadius = Math.sqrt(dx * dx + dy * dy) + 100
  },
}
