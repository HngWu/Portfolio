import { resolveCanvasPalette, type ThemeCanvasPalette } from "@/lib/theme-palette"
import type { PresetRenderer, TransitionMode, TransitionOrigin } from "./types"
import { rgba, clamp01, easeInOutQuart, easeOutQuint } from "./types"

export interface BlueprintPulse {
  x: number
  y: number
  seed: number
}

export interface BlueprintState {
  origin: TransitionOrigin
  w: number
  h: number
  mode: TransitionMode
  palette: ThemeCanvasPalette
  gridSpacing: number
  majorGridSpacing: number
  intersectionPulses: BlueprintPulse[]
  rulerCountX: number
  rulerCountY: number
}

export const blueprintRenderer: PresetRenderer<BlueprintState> = {
  initState: (mode, w, h, origin, palette) => {
    const resolvedPalette = palette ?? resolveCanvasPalette("legacy", mode)
    const gridSpacing = 40
    const majorGridSpacing = 200

    const cols = Math.min(12, Math.floor(w / majorGridSpacing) + 1)
    const rows = Math.min(8, Math.floor(h / majorGridSpacing) + 1)
    const totalPulses = cols * rows
    const intersectionPulses: BlueprintPulse[] = new Array(totalPulses)

    let idx = 0
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        intersectionPulses[idx++] = {
          x: c * majorGridSpacing,
          y: r * majorGridSpacing,
          seed: (c * 17 + r * 31) % 100,
        }
      }
    }

    return {
      origin,
      w,
      h,
      mode,
      palette: resolvedPalette,
      gridSpacing,
      majorGridSpacing,
      intersectionPulses,
      rulerCountX: Math.floor(w / 50) + 1,
      rulerCountY: Math.floor(h / 50) + 1,
    }
  },

  drawCover: (ctx, state, p, w, h, _mode, _dt, direction = "forward") => {
    ctx.save()
    const eased = easeInOutQuart(p)
    const isReverse = direction === "reverse"
    const scanX = isReverse ? w * (1 - eased) : eased * w
    const coverStartX = isReverse ? scanX : 0
    const coverWidth = isReverse ? w - scanX : scanX
    const pal = state.palette

    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = rgba(pal.voidBg, clamp01(0.16 + p * 0.96))
    ctx.fillRect(0, 0, w, h)

    if (coverWidth > 2) {
      const startGridX = isReverse ? Math.ceil(scanX / state.gridSpacing) * state.gridSpacing : 0
      const endGridX = isReverse ? w : scanX
      ctx.strokeStyle = rgba(pal.accentBright, 0.08 * p)
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let x = startGridX; x <= endGridX; x += state.gridSpacing) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
      }
      for (let y = 0; y <= h; y += state.gridSpacing) {
        ctx.moveTo(coverStartX, y)
        ctx.lineTo(coverStartX + coverWidth, y)
      }
      ctx.stroke()

      const startMajorX = isReverse ? Math.ceil(scanX / state.majorGridSpacing) * state.majorGridSpacing : 0
      ctx.strokeStyle = rgba(pal.accent, 0.2 * p)
      ctx.lineWidth = 1.2
      ctx.beginPath()
      for (let x = startMajorX; x <= endGridX; x += state.majorGridSpacing) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
      }
      for (let y = 0; y <= h; y += state.majorGridSpacing) {
        ctx.moveTo(coverStartX, y)
        ctx.lineTo(coverStartX + coverWidth, y)
      }
      ctx.stroke()
    }

    const rulerAlpha = clamp01(p * 1.5)
    if (rulerAlpha > 0.01) {
      ctx.fillStyle = rgba(pal.voidBg, 0.88 * rulerAlpha)
      ctx.fillRect(coverStartX, 0, coverWidth, 22)
      ctx.fillRect(0, 0, 22, h)

      ctx.strokeStyle = rgba(pal.accent, 0.34 * rulerAlpha)
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(coverStartX, 22)
      ctx.lineTo(coverStartX + coverWidth, 22)
      ctx.moveTo(22, 0)
      ctx.lineTo(22, h)
      ctx.stroke()

      ctx.strokeStyle = rgba(pal.accentBright, 0.45 * rulerAlpha)
      ctx.beginPath()
      const startTickX = isReverse ? Math.max(30, Math.ceil(scanX / 10) * 10) : 30
      const endTickX = isReverse ? w : scanX
      for (let x = startTickX; x <= endTickX; x += 10) {
        ctx.moveTo(x, 22)
        ctx.lineTo(x, 22 - (x % 50 === 0 ? 8 : 4))
      }
      ctx.stroke()
    }

    if (scanX > -20 && scanX < w + 20) {
      const edgeFade = clamp01(1 - Math.max(0, p - 0.82) / 0.18)
      const beamGrad = ctx.createLinearGradient(scanX - 25, 0, scanX + 25, 0)
      beamGrad.addColorStop(0, rgba(pal.accentBright, 0))
      beamGrad.addColorStop(0.5, rgba(pal.accent, 0.28 * edgeFade))
      beamGrad.addColorStop(1, rgba(pal.accentBright, 0))

      ctx.fillStyle = beamGrad
      ctx.fillRect(scanX - 25, 0, 50, h)

      ctx.strokeStyle = rgba(pal.text, 0.9 * edgeFade)
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.moveTo(scanX, 0)
      ctx.lineTo(scanX, h)
      ctx.stroke()
    }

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

    ctx.strokeStyle = rgba(pal.accentBright, 0.07)
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 0; x <= w; x += state.gridSpacing) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
    }
    for (let y = 0; y <= h; y += state.gridSpacing) {
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
    }
    ctx.stroke()

    ctx.strokeStyle = rgba(pal.accent, 0.18)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let x = 0; x <= w; x += state.majorGridSpacing) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
    }
    for (let y = 0; y <= h; y += state.majorGridSpacing) {
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
    }
    ctx.stroke()

    const scanY = h * (0.5 + 0.44 * Math.sin(t * 1.8))
    const beamGrad = ctx.createLinearGradient(0, scanY - 30, 0, scanY + 30)
    beamGrad.addColorStop(0, rgba(pal.accentBright, 0))
    beamGrad.addColorStop(0.5, rgba(pal.accent, 0.22))
    beamGrad.addColorStop(0.51, rgba(pal.text, 0.85))
    beamGrad.addColorStop(0.52, rgba(pal.accent, 0.22))
    beamGrad.addColorStop(1, rgba(pal.accentBright, 0))

    ctx.fillStyle = beamGrad
    ctx.fillRect(0, scanY - 30, w, 60)

    ctx.strokeStyle = rgba(pal.text, 0.9)
    ctx.lineWidth = 1.6
    ctx.shadowColor = pal.accentBright
    ctx.shadowBlur = 10
    ctx.beginPath()
    for (let x = 0; x <= w; x += 24) {
      const jitter = Math.sin(x * 0.05 + t * 14) * 1.8
      if (x === 0) ctx.moveTo(x, scanY + jitter)
      else ctx.lineTo(x, scanY + jitter)
    }
    ctx.stroke()
    ctx.shadowBlur = 0

    ctx.fillStyle = rgba(pal.voidBg, 0.92)
    ctx.fillRect(0, 0, w, 22)
    ctx.fillRect(0, 0, 22, h)

    ctx.strokeStyle = rgba(pal.accent, 0.36)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, 22)
    ctx.lineTo(w, 22)
    ctx.moveTo(22, 0)
    ctx.lineTo(22, h)
    ctx.stroke()

    ctx.strokeStyle = rgba(pal.accentBright, 0.5)
    ctx.beginPath()
    for (let x = 30; x <= w; x += 10) {
      ctx.moveTo(x, 22)
      ctx.lineTo(x, 22 - (x % 50 === 0 ? 8 : 4))
    }
    for (let y = 30; y <= h; y += 10) {
      ctx.moveTo(22, y)
      ctx.lineTo(22 - (y % 50 === 0 ? 8 : 4), y)
    }
    ctx.stroke()

    for (let i = 0; i < state.intersectionPulses.length; i++) {
      const pt = state.intersectionPulses[i]
      const pulseAlpha = 0.2 + 0.45 * Math.sin(t * 3.2 + pt.seed)
      ctx.strokeStyle = rgba(pal.accentBright, pulseAlpha)
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(pt.x - 4, pt.y)
      ctx.lineTo(pt.x + 4, pt.y)
      ctx.moveTo(pt.x, pt.y - 4)
      ctx.lineTo(pt.x, pt.y + 4)
      ctx.stroke()
    }

    const reticleAngle = t * 1.2
    const reticleR = 42
    ctx.strokeStyle = rgba(pal.accentBright, 0.65)
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(ox, oy, reticleR, reticleAngle, reticleAngle + Math.PI * 0.7)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(ox, oy, reticleR, reticleAngle + Math.PI, reticleAngle + Math.PI * 1.7)
    ctx.stroke()

    ctx.strokeStyle = rgba(pal.text, 0.8)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(ox - reticleR - 10, oy)
    ctx.lineTo(ox - 8, oy)
    ctx.moveTo(ox + 8, oy)
    ctx.lineTo(ox + reticleR + 10, oy)
    ctx.moveTo(ox, oy - reticleR - 10)
    ctx.lineTo(ox, oy - 8)
    ctx.moveTo(ox, oy + 8)
    ctx.lineTo(ox, oy + reticleR + 10)
    ctx.stroke()

    ctx.fillStyle = rgba(pal.text, 0.95)
    ctx.fillRect(ox - 1.5, oy - 1.5, 3, 3)

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawReveal: (ctx, state, p, w, h, _mode, _dt, direction = "forward") => {
    ctx.save()
    const eased = easeOutQuint(p)
    const isReverse = direction === "reverse"
    const clearW = eased * w
    const edgeX = isReverse ? w - clearW : clearW
    const remainingAlpha = clamp01(1 - p)
    const pal = state.palette

    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = pal.voidBg
    ctx.fillRect(0, 0, w, h)

    if (clearW > 0) {
      ctx.globalCompositeOperation = "destination-out"
      ctx.beginPath()
      if (isReverse) {
        ctx.rect(edgeX, 0, clearW, h)
      } else {
        ctx.rect(0, 0, clearW, h)
      }
      ctx.fill()
    }

    ctx.globalCompositeOperation = "source-over"
    if (clearW > 0 && edgeX > -20 && edgeX < w + 20 && remainingAlpha > 0.01) {
      const edgeGrad = ctx.createLinearGradient(edgeX - 24, 0, edgeX + 24, 0)
      edgeGrad.addColorStop(0, rgba(pal.accentBright, 0))
      edgeGrad.addColorStop(0.5, rgba(pal.accent, 0.28 * remainingAlpha))
      edgeGrad.addColorStop(1, rgba(pal.accentBright, 0))

      ctx.fillStyle = edgeGrad
      ctx.fillRect(edgeX - 24, 0, 48, h)

      ctx.strokeStyle = rgba(pal.text, 0.9 * remainingAlpha)
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(edgeX, 0)
      ctx.lineTo(edgeX, h)
      ctx.stroke()

      // Brief origin reticle lock on return to Projects tile
      if (isReverse) {
        const ox = state.origin.x
        const oy = state.origin.y
        const reticleR = 26 + eased * 40
        ctx.strokeStyle = rgba(pal.accentBright, 0.55 * remainingAlpha)
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.arc(ox, oy, reticleR, 0, Math.PI * 2)
        ctx.stroke()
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
