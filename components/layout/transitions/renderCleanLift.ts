import { resolveCanvasPalette, type ThemeCanvasPalette } from "@/lib/theme-palette"
import type { PresetRenderer, TransitionMode, TransitionOrigin } from "./types"
import { rgba, clamp01, easeInOutQuart } from "./types"

function easeCubicBezier016(p: number): number {
  const tTarget = clamp01(p)
  if (tTarget <= 0) return 0
  if (tTarget >= 1) return 1

  let t = tTarget
  for (let i = 0; i < 4; i++) {
    const oneMinusT = 1 - t
    const currentX =
      3 * oneMinusT * oneMinusT * t * 0.16 +
      3 * oneMinusT * t * t * 0.3 +
      t * t * t
    const currentSlope =
      3 * oneMinusT * oneMinusT * 0.16 +
      6 * oneMinusT * t * (0.3 - 0.16) +
      3 * t * t * (1 - 0.3)
    if (Math.abs(currentSlope) < 1e-5) break
    t -= (currentX - tTarget) / currentSlope
  }
  t = clamp01(t)
  const oneMinusT = 1 - t
  return 1 - oneMinusT * oneMinusT * oneMinusT
}

export interface MicroGridDot {
  x: number
  y: number
  baseAlpha: number
}

export interface CleanLiftState {
  origin: TransitionOrigin
  w: number
  h: number
  mode: TransitionMode
  palette: ThemeCanvasPalette
  microGridDots: MicroGridDot[]
}

export const cleanLiftRenderer: PresetRenderer<CleanLiftState> = {
  initState: (mode, w, h, origin, palette) => {
    const resolvedPalette = palette ?? resolveCanvasPalette("legacy", mode)
    const dotSpacing = 28
    const maxCols = Math.max(140, Math.floor(Math.max(w, 3840) / dotSpacing))
    const microGridDots: MicroGridDot[] = new Array(maxCols)

    for (let i = 0; i < maxCols; i++) {
      microGridDots[i] = {
        x: (i + 1) * dotSpacing,
        y: 0,
        baseAlpha: 0.3 + (i % 4) * 0.15,
      }
    }

    return {
      origin,
      w,
      h,
      mode,
      palette: resolvedPalette,
      microGridDots,
    }
  },

  drawCover: (ctx, state, p, w, h, _mode, _dt, direction = "forward") => {
    ctx.save()
    const eased = easeInOutQuart(p)
    const pal = state.palette
    const isReverse = direction === "reverse"
    const veilAlpha = clamp01(0.18 + p * 0.94)

    ctx.clearRect(0, 0, w, h)

    if (isReverse) {
      // Top-down descending veil for smooth return home
      const coverBottom = h * eased
      if (coverBottom > 0) {
        ctx.fillStyle = rgba(pal.voidBg, veilAlpha)
        ctx.fillRect(0, 0, w, coverBottom)

        const edgeFade = clamp01(1 - Math.max(0, p - 0.8) / 0.2)
        const edgeGrad = ctx.createLinearGradient(0, coverBottom - 26, 0, coverBottom + 24)
        edgeGrad.addColorStop(0, rgba(pal.accent, 0))
        edgeGrad.addColorStop(0.5, rgba(pal.accentBright, 0.2 * edgeFade))
        edgeGrad.addColorStop(1, rgba(pal.accentBright, 0))

        ctx.fillStyle = edgeGrad
        ctx.fillRect(0, coverBottom - 26, w, 50)
      }
    } else {
      const leadY = h * (1 - eased)
      if (leadY < h) {
        const coverHeight = h - leadY
        ctx.fillStyle = rgba(pal.voidBg, veilAlpha)
        ctx.fillRect(0, leadY, w, coverHeight)

        const edgeFade = clamp01(1 - Math.max(0, p - 0.8) / 0.2)
        const edgeGrad = ctx.createLinearGradient(0, leadY - 22, 0, leadY + 26)
        edgeGrad.addColorStop(0, rgba(pal.accentBright, 0))
        edgeGrad.addColorStop(0.45, rgba(pal.accentBright, 0.22 * edgeFade))
        edgeGrad.addColorStop(1, rgba(pal.accent, 0))

        ctx.fillStyle = edgeGrad
        ctx.fillRect(0, leadY - 22, w, 48)
      }
    }

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawHolding: (ctx, state, elapsed, w, h, mode) => {
    ctx.save()
    const t = elapsed > 100 ? elapsed * 0.001 : elapsed
    const pal = state.palette

    ctx.fillStyle = pal.voidBg
    ctx.fillRect(0, 0, w, h)

    const sweepProgress = ((t * 1.0) % 2) - 0.5
    const sweepCenterX = sweepProgress * (w + 400) - 200

    const sheenGrad = ctx.createLinearGradient(sweepCenterX - 180, 0, sweepCenterX + 180, h)
    sheenGrad.addColorStop(0, rgba(pal.accentBright, 0))
    sheenGrad.addColorStop(0.45, rgba(pal.accent, 0.05))
    sheenGrad.addColorStop(0.5, rgba(pal.accentBright, 0.1))
    sheenGrad.addColorStop(0.55, rgba(pal.accent, 0.05))
    sheenGrad.addColorStop(1, rgba(pal.accentBright, 0))

    ctx.fillStyle = sheenGrad
    ctx.fillRect(0, 0, w, h)

    const breath = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 1.0)
    const dotY = h - 45

    ctx.strokeStyle = rgba(pal.accentBright, 0.14)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(32, h - 30)
    ctx.lineTo(w - 32, h - 30)
    ctx.stroke()

    ctx.fillStyle = pal.accent
    for (let i = 0; i < state.microGridDots.length; i++) {
      const dot = state.microGridDots[i]
      if (dot.x >= w - 32) break
      ctx.globalAlpha = clamp01((0.2 + 0.2 * breath) * dot.baseAlpha)
      ctx.fillRect(dot.x - 0.75, dotY - 0.75, 1.5, 1.5)
    }
    ctx.globalAlpha = 1

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawReveal: (ctx, state, p, w, h, _mode, _dt, direction = "forward") => {
    ctx.save()
    const eased = easeCubicBezier016(p)
    const remainingAlpha = clamp01(1 - p)
    const pal = state.palette
    const isReverse = direction === "reverse"

    ctx.clearRect(0, 0, w, h)

    if (isReverse) {
      // Descend downward to uncover home from the top smoothly
      const topY = h * eased
      if (topY < h) {
        ctx.fillStyle = pal.voidBg
        ctx.fillRect(0, topY, w, h - topY)

        const currentDotY = topY + 38
        if (currentDotY > topY + 8 && currentDotY < h - 10) {
          ctx.fillStyle = pal.accent
          for (let i = 0; i < state.microGridDots.length; i++) {
            const dot = state.microGridDots[i]
            if (dot.x >= w - 32) break
            ctx.globalAlpha = clamp01(dot.baseAlpha * remainingAlpha * 0.42)
            ctx.fillRect(dot.x - 0.75, currentDotY - 0.75, 1.5, 1.5)
          }
          ctx.globalAlpha = 1
        }

        if (remainingAlpha > 0.01) {
          const edgeGrad = ctx.createLinearGradient(0, topY - 14, 0, topY + 26)
          edgeGrad.addColorStop(0, rgba(pal.accent, 0))
          edgeGrad.addColorStop(0.4, rgba(pal.accentBright, 0.22 * remainingAlpha))
          edgeGrad.addColorStop(1, rgba(pal.accentBright, 0))

          ctx.fillStyle = edgeGrad
          ctx.fillRect(0, topY - 14, w, 40)
        }
      }
    } else {
      const bottomY = h * (1 - eased)
      if (bottomY > 0) {
        ctx.fillStyle = pal.voidBg
        ctx.fillRect(0, 0, w, bottomY)

        const currentDotY = h - 45 - (h - bottomY)
        if (currentDotY > 0 && currentDotY < bottomY - 10) {
          ctx.fillStyle = pal.accent
          for (let i = 0; i < state.microGridDots.length; i++) {
            const dot = state.microGridDots[i]
            if (dot.x >= w - 32) break
            ctx.globalAlpha = clamp01(dot.baseAlpha * remainingAlpha * 0.45)
            ctx.fillRect(dot.x - 0.75, currentDotY - 0.75, 1.5, 1.5)
          }
          ctx.globalAlpha = 1
        }

        if (remainingAlpha > 0.01) {
          const edgeGrad = ctx.createLinearGradient(0, bottomY - 24, 0, bottomY + 14)
          edgeGrad.addColorStop(0, rgba(pal.accentBright, 0))
          edgeGrad.addColorStop(0.65, rgba(pal.accentBright, 0.22 * remainingAlpha))
          edgeGrad.addColorStop(1, rgba(pal.accent, 0))

          ctx.fillStyle = edgeGrad
          ctx.fillRect(0, bottomY - 24, w, 38)
        }
      }
    }

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  updateOrigin: (state, origin) => {
    state.origin = origin
  },
}
