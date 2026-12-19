import { resolveCanvasPalette, type ThemeCanvasPalette } from "@/lib/theme-palette"
import type { PresetRenderer, TransitionMode, TransitionOrigin } from "./types"
import { rgba, clamp01, easeInOutCubic, drawBatchedCircleParticles } from "./types"

export interface SingularityParticle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  angle: number
  angularSpeed: number
  distance: number
  size: number
  baseAlpha: number
  isAlt: boolean
  seed: number
}

export interface SingularityRing {
  baseRadius: number
  speed: number
  maxRadius: number
  lineWidth: number
  isAlt: boolean
}

export interface SingularityStroke {
  angle: number
  radius: number
  length: number
  speed: number
  width: number
  alpha: number
}

export interface SingularityState {
  origin: TransitionOrigin
  maxRadius: number
  mode: TransitionMode
  palette: ThemeCanvasPalette
  particles: SingularityParticle[]
  rings: SingularityRing[]
  strokes: SingularityStroke[]
  hexCoords: string[]
}

const HEX_POOL = [
  "0x4A8F", "0x7B21", "0x10C4", "0xE820", "0x09F2", "0x3D7A",
  "0xA2F1", "0x5CE8", "0x89D0", "0x2B4E", "0xF103", "0x6C5A",
]

export const singularityRenderer: PresetRenderer<SingularityState> = {
  initState: (mode, w, h, origin, palette) => {
    const resolvedPalette = palette ?? resolveCanvasPalette("legacy", mode)
    const dx = Math.max(origin.x, w - origin.x)
    const dy = Math.max(origin.y, h - origin.y)
    const maxRadius = Math.sqrt(dx * dx + dy * dy) + 80

    const particleCount = mode === "quick" ? 80 : 108
    const particles: SingularityParticle[] = new Array(particleCount)

    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + Math.sin(i * 1.7) * 0.5
      const distance = 20 + Math.random() * (maxRadius * 0.85)
      particles[i] = {
        x: origin.x + Math.cos(angle) * distance,
        y: origin.y + Math.sin(angle) * distance,
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        radius: distance,
        angle,
        angularSpeed: (0.4 + Math.random() * 0.8) * (i % 2 === 0 ? 1 : -1),
        distance,
        size: 1.2 + Math.random() * 2.4,
        baseAlpha: 0.35 + Math.random() * 0.55,
        isAlt: i % 2 === 1,
        seed: Math.random() * 100,
      }
    }

    const ringCount = 6
    const rings: SingularityRing[] = new Array(ringCount)
    for (let i = 0; i < ringCount; i++) {
      rings[i] = {
        baseRadius: 40 + i * 55,
        speed: 35 + i * 15,
        maxRadius: Math.min(maxRadius, 500),
        lineWidth: i % 2 === 0 ? 1.5 : 1,
        isAlt: i % 2 === 1,
      }
    }

    const strokeCount = 14
    const strokes: SingularityStroke[] = new Array(strokeCount)
    for (let i = 0; i < strokeCount; i++) {
      strokes[i] = {
        angle: (i / strokeCount) * Math.PI * 2,
        radius: 60 + (i % 4) * 45,
        length: 25 + (i % 3) * 35,
        speed: 0.35 * (i % 2 === 0 ? 1 : -0.7),
        width: 1.5,
        alpha: 0.4 + (i % 3) * 0.2,
      }
    }

    return {
      origin,
      maxRadius,
      mode,
      palette: resolvedPalette,
      particles,
      rings,
      strokes,
      hexCoords: HEX_POOL,
    }
  },

  drawCover: (ctx, state, p, w, h) => {
    ctx.save()
    const eased = easeInOutCubic(p)
    const currentR = eased * state.maxRadius * 1.15
    const ox = state.origin.x
    const oy = state.origin.y
    const pal = state.palette

    ctx.clearRect(0, 0, w, h)

    // Theme-tinted backdrop expanding with progress
    ctx.fillStyle = rgba(pal.voidBg, clamp01(p * 1.12))
    ctx.fillRect(0, 0, w, h)

    if (currentR > 1) {
      const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, currentR)
      grad.addColorStop(0, rgba(pal.voidBg, 1))
      grad.addColorStop(0.65, rgba(pal.accentDeep, clamp01(0.75 * (1 - p * 0.3))))
      grad.addColorStop(0.92, rgba(pal.accentBright, clamp01(0.85 * p)))
      grad.addColorStop(1, rgba(pal.accent, 0))

      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(ox, oy, currentR, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = rgba(pal.accentBright, clamp01(1 - p * 0.35))
      ctx.lineWidth = 2.5
      ctx.shadowColor = pal.accent
      ctx.shadowBlur = 16
      ctx.beginPath()
      ctx.arc(ox, oy, currentR, 0, Math.PI * 2)
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i]
      const dist = pt.distance * (1 - eased * 0.6)
      const curAngle = pt.angle + eased * pt.angularSpeed * 2
      pt.x = ox + Math.cos(curAngle) * dist
      pt.y = oy + Math.sin(curAngle) * dist
    }
    drawBatchedCircleParticles(ctx, state.particles, pal.accentBright, pal.accentSoft, clamp01(p * 1.2))

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawHolding: (ctx, state, elapsed, w, h, mode) => {
    ctx.save()
    const t = elapsed > 100 ? elapsed * 0.001 : elapsed
    const ox = state.origin.x
    const oy = state.origin.y
    const pal = state.palette

    ctx.fillStyle = pal.voidBg
    ctx.fillRect(0, 0, w, h)

    if (mode === "quick") {
      const pulsePhase = t * Math.PI * 2 * 0.8
      const pulse = Math.sin(pulsePhase)
      const coreR = 55 + pulse * 12

      const coronaGrad = ctx.createRadialGradient(ox, oy, 0, ox, oy, coreR * 2.8)
      coronaGrad.addColorStop(0, rgba(pal.accentBright, 0.92))
      coronaGrad.addColorStop(0.35, rgba(pal.accent, 0.45))
      coronaGrad.addColorStop(0.7, rgba(pal.secondary, 0.16))
      coronaGrad.addColorStop(1, rgba(pal.voidBg, 0))

      ctx.fillStyle = coronaGrad
      ctx.beginPath()
      ctx.arc(ox, oy, coreR * 2.8, 0, Math.PI * 2)
      ctx.fill()

      ctx.shadowColor = pal.accentBright
      ctx.shadowBlur = 22
      ctx.fillStyle = rgba(pal.accentBright, 0.9)
      ctx.beginPath()
      ctx.arc(ox, oy, coreR * 0.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0

      for (let i = 0; i < state.strokes.length; i++) {
        const str = state.strokes[i]
        const currentAngle = str.angle + t * str.speed
        const arcLength = (str.length / str.radius) * Math.PI

        ctx.strokeStyle = rgba(pal.accentBright, str.alpha * (0.7 + 0.3 * Math.sin(pulsePhase + i)))
        ctx.lineWidth = str.width
        ctx.beginPath()
        ctx.arc(ox, oy, str.radius, currentAngle, currentAngle + arcLength)
        ctx.stroke()

        const tickX = ox + Math.cos(currentAngle) * (str.radius + 4)
        const tickY = oy + Math.sin(currentAngle) * (str.radius + 4)
        ctx.fillStyle = rgba(pal.accent, 0.85)
        ctx.fillRect(tickX - 1, tickY - 1, 2, 2)
      }

      for (let i = 0; i < state.particles.length; i++) {
        const pt = state.particles[i]
        const turbAngle = pt.angle + t * pt.angularSpeed * 0.6
        const turbDist = pt.distance + Math.sin(t * 2.2 + pt.seed) * 14
        pt.x = ox + Math.cos(turbAngle) * turbDist
        pt.y = oy + Math.sin(turbAngle) * turbDist
      }
      drawBatchedCircleParticles(ctx, state.particles, pal.accentBright, pal.secondary, 0.85)
    } else {
      for (let i = 0; i < state.rings.length; i++) {
        const r = state.rings[i]
        const curRadius = (r.baseRadius + t * r.speed) % r.maxRadius
        const ringProgress = curRadius / r.maxRadius
        const ringAlpha = (1 - ringProgress) * 0.72

        ctx.strokeStyle = rgba(r.isAlt ? pal.primary : pal.accent, ringAlpha)
        ctx.lineWidth = r.lineWidth
        ctx.beginPath()
        ctx.arc(ox, oy, curRadius, 0, Math.PI * 2)
        ctx.stroke()
      }

      const radarAngle = t * 1.5
      const radarRadius = Math.min(state.maxRadius * 0.7, Math.max(w, h))

      const radarGrad = ctx.createRadialGradient(ox, oy, 0, ox, oy, radarRadius)
      radarGrad.addColorStop(0, rgba(pal.accentBright, 0.36))
      radarGrad.addColorStop(0.8, rgba(pal.accent, 0.14))
      radarGrad.addColorStop(1, rgba(pal.accent, 0))

      ctx.fillStyle = radarGrad
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.arc(ox, oy, radarRadius, radarAngle - 0.35, radarAngle)
      ctx.closePath()
      ctx.fill()

      const beamX = ox + Math.cos(radarAngle) * radarRadius
      const beamY = oy + Math.sin(radarAngle) * radarRadius
      ctx.strokeStyle = rgba(pal.accentBright, 0.85)
      ctx.lineWidth = 1.8
      ctx.shadowColor = pal.accentBright
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(beamX, beamY)
      ctx.stroke()
      ctx.shadowBlur = 0

      const wellGrad = ctx.createRadialGradient(ox, oy, 0, ox, oy, 48)
      wellGrad.addColorStop(0, rgba(pal.voidBg, 1))
      wellGrad.addColorStop(0.7, rgba(pal.accentDeep, 0.85))
      wellGrad.addColorStop(1, rgba(pal.accent, 0.45))

      ctx.fillStyle = wellGrad
      ctx.beginPath()
      ctx.arc(ox, oy, 48, 0, Math.PI * 2)
      ctx.fill()

      for (let i = 0; i < state.particles.length; i++) {
        const pt = state.particles[i]
        const pAngle = pt.angle + t * pt.angularSpeed
        const pDist = pt.distance + Math.sin(t * 1.8 + pt.seed) * 8
        pt.x = ox + Math.cos(pAngle) * pDist
        pt.y = oy + Math.sin(pAngle) * pDist
      }
      drawBatchedCircleParticles(ctx, state.particles, pal.accentBright, pal.primary, 0.78)

      const hexIndex = Math.floor(t * 7) % state.hexCoords.length
      const hexCoord = state.hexCoords[hexIndex]
      const nextHex = state.hexCoords[(hexIndex + 1) % state.hexCoords.length]
      const textX = ox > w - 240 ? ox - 240 : ox + 60
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace"
      ctx.fillStyle = rgba(pal.accentBright, 0.78)
      ctx.fillText(`SINGULARITY_LOCK // ${hexCoord}:${nextHex}`, textX, oy - 20)
      ctx.fillStyle = rgba(pal.primary, 0.62)
      ctx.fillText("GRAV_WELL: ACTIVE // 1.28e9 M☉", textX, oy - 6)
      ctx.fillStyle = rgba(pal.accent, 0.48)
      ctx.fillText("EVENT_HORIZON: RADIAL_1.5_RAD/S", textX, oy + 8)
    }

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawReveal: (ctx, state, p, w, h) => {
    ctx.save()
    const eased = easeInOutCubic(p)
    const apertureR = eased * state.maxRadius * 1.25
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
      ctx.strokeStyle = rgba(pal.accentBright, remainingAlpha * 0.95)
      ctx.lineWidth = 3
      ctx.shadowColor = pal.accent
      ctx.shadowBlur = 18 * remainingAlpha
      ctx.beginPath()
      ctx.arc(ox, oy, apertureR, 0, Math.PI * 2)
      ctx.stroke()
      ctx.shadowBlur = 0

      // Soft trailing secondary halo ring
      if (apertureR > 16) {
        ctx.strokeStyle = rgba(pal.secondary, remainingAlpha * 0.45)
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(ox, oy, apertureR - 12, 0, Math.PI * 2)
        ctx.stroke()
      }

      const sparkCount = Math.min(state.particles.length, 36)
      for (let i = 0; i < sparkCount; i++) {
        const pt = state.particles[i]
        const sparkAngle = pt.angle + eased * 2.5
        const sparkR = apertureR + (i % 2 === 0 ? 8 : -8) * (1 - p)
        pt.x = ox + Math.cos(sparkAngle) * sparkR
        pt.y = oy + Math.sin(sparkAngle) * sparkR
      }
      drawBatchedCircleParticles(
        ctx,
        state.particles.slice(0, sparkCount),
        pal.accentBright,
        pal.accent,
        remainingAlpha * 0.85
      )
    }

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },
}
