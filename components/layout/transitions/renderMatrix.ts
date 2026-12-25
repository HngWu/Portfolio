import { resolveCanvasPalette, type ThemeCanvasPalette } from "@/lib/theme-palette"
import type { PresetRenderer, TransitionMode, TransitionOrigin } from "./types"
import { rgba, clamp01, easeInOutQuart, easeOutQuint } from "./types"

const GLYPH_TABLE = [
  "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
  "A", "B", "C", "D", "E", "F", "X", "Z", "λ", "Ω",
  "Ψ", "Ξ", "0x", "::", "10", "FF",
]

export interface MatrixColumn {
  x: number
  y: number
  speed: number
  length: number
  charIndices: number[]
}

export interface MatrixCircuitNode {
  x: number
  y: number
  targetX: number
  targetY: number
  seed: number
}

export interface MatrixDissolveParticle {
  angle: number
  speed: number
  size: number
  baseAlpha: number
  isAlt: boolean
  seed: number
}

export interface MatrixState {
  origin: TransitionOrigin
  maxRadius: number
  mode: TransitionMode
  palette: ThemeCanvasPalette
  columns: MatrixColumn[]
  circuitNodes: MatrixCircuitNode[]
  dissolveParticles: MatrixDissolveParticle[]
  oscilloscopePointsX: Float32Array
}

export const matrixRenderer: PresetRenderer<MatrixState> = {
  initState: (mode, w, h, origin, palette) => {
    const resolvedPalette = palette ?? resolveCanvasPalette("legacy", mode)
    const dx = Math.max(origin.x, w - origin.x)
    const dy = Math.max(origin.y, h - origin.y)
    const maxRadius = Math.sqrt(dx * dx + dy * dy) + 80

    const colSpacing = 22
    const colCount = Math.max(10, Math.floor(w / colSpacing))
    const columns: MatrixColumn[] = new Array(colCount)

    for (let c = 0; c < colCount; c++) {
      const len = 12 + ((c * 7) % 14)
      const indices = new Array(len)
      for (let i = 0; i < len; i++) {
        indices[i] = (c * 13 + i * 17) % GLYPH_TABLE.length
      }

      columns[c] = {
        x: c * colSpacing + 10,
        y: ((c * 37) % Math.max(h, 400)) - 100,
        speed: 2.5 + (c % 5) * 0.9,
        length: len,
        charIndices: indices,
      }
    }

    const sampleCount = 90
    const oscilloscopePointsX = new Float32Array(sampleCount)
    for (let i = 0; i < sampleCount; i++) {
      oscilloscopePointsX[i] = (i / (sampleCount - 1)) * w
    }

    const nodeCount = 14
    const circuitNodes: MatrixCircuitNode[] = new Array(nodeCount)
    for (let i = 0; i < nodeCount; i++) {
      const nx = 40 + ((i * 173) % Math.max(w - 80, 100))
      const ny = 40 + ((i * 137) % Math.max(h - 80, 100))
      const tx = 40 + (((i + 1) * 173) % Math.max(w - 80, 100))
      circuitNodes[i] = { x: nx, y: ny, targetX: tx, targetY: ny, seed: i * 0.35 }
    }

    const particleCount = mode === "quick" ? 80 : 108
    const dissolveParticles: MatrixDissolveParticle[] = new Array(particleCount)
    for (let i = 0; i < particleCount; i++) {
      dissolveParticles[i] = {
        angle: (i / particleCount) * Math.PI * 2 + (i % 3) * 0.2,
        speed: 1.2 + Math.random() * 2.8,
        size: 1.5 + Math.random() * 2.4,
        baseAlpha: 0.4 + Math.random() * 0.5,
        isAlt: i % 2 === 1,
        seed: Math.random() * 50,
      }
    }

    return {
      origin,
      maxRadius,
      mode,
      palette: resolvedPalette,
      columns,
      circuitNodes,
      dissolveParticles,
      oscilloscopePointsX,
    }
  },

  drawCover: (ctx, state, p, w, h, _mode, _dt, direction = "forward") => {
    ctx.save()
    const eased = easeInOutQuart(p)
    const isReverse = direction === "reverse"
    const currentR = isReverse
      ? (1 - eased * 0.92) * state.maxRadius * 1.15
      : eased * state.maxRadius * 1.15
    const ox = state.origin.x
    const oy = state.origin.y
    const pal = state.palette

    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = rgba(pal.voidBg, clamp01(0.14 + p * 1.02))
    ctx.fillRect(0, 0, w, h)

    if (currentR > 2) {
      const rot = (isReverse ? -1 : 1) * eased * 0.25
      ctx.beginPath()
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2 + rot
        const hx = ox + Math.cos(ang) * currentR
        const hy = oy + Math.sin(ang) * currentR
        if (s === 0) ctx.moveTo(hx, hy)
        else ctx.lineTo(hx, hy)
      }
      ctx.closePath()

      const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, currentR)
      grad.addColorStop(0, rgba(pal.voidBg, isReverse ? clamp01(p * 1.2) : 1))
      grad.addColorStop(0.7, rgba(pal.accentDeep, clamp01(0.62 * (1 - p * 0.3))))
      grad.addColorStop(0.92, rgba(pal.primary, clamp01(0.7 * (1 - Math.max(0, p - 0.72) / 0.28))))
      grad.addColorStop(1, rgba(pal.accentBright, 0))

      ctx.fillStyle = grad
      ctx.fill()

      ctx.strokeStyle = rgba(pal.primary, clamp01(0.85 * (1 - p * 0.55)))
      ctx.lineWidth = 2.2
      ctx.stroke()

      const innerR = currentR * 0.65
      ctx.beginPath()
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2 + Math.PI / 6 - rot
        const hx = ox + Math.cos(ang) * innerR
        const hy = oy + Math.sin(ang) * innerR
        if (s === 0) ctx.moveTo(hx, hy)
        else ctx.lineTo(hx, hy)
      }
      ctx.closePath()
      ctx.strokeStyle = rgba(pal.accentBright, 0.38 * p * (1 - Math.max(0, p - 0.78) / 0.22))
      ctx.lineWidth = 1.4
      ctx.stroke()
    }

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawHolding: (ctx, state, elapsed, w, h, mode, dt) => {
    ctx.save()
    const t = elapsed > 100 ? elapsed * 0.001 : elapsed
    const delta = dt > 0 && dt < 0.1 ? dt : 0.016
    const pal = state.palette

    ctx.fillStyle = pal.voidBg
    ctx.fillRect(0, 0, w, h)

    // 1. Pulsing network circuit traces & nodes
    ctx.strokeStyle = rgba(pal.accentDeep, 0.65)
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let i = 0; i < state.circuitNodes.length; i++) {
      const node = state.circuitNodes[i]
      ctx.moveTo(node.x, node.y)
      ctx.lineTo(node.targetX, node.targetY)
    }
    ctx.stroke()

    for (let i = 0; i < state.circuitNodes.length; i++) {
      const node = state.circuitNodes[i]
      const packetT = (t * 0.8 + node.seed) % 1
      const px = node.x + (node.targetX - node.x) * packetT
      const py = node.y + (node.targetY - node.y) * packetT

      ctx.fillStyle = rgba(i % 2 === 0 ? pal.primary : pal.accentBright, 0.85)
      ctx.fillRect(px - 2, py - 2, 4, 4)

      ctx.strokeStyle = rgba(pal.accent, 0.5)
      ctx.strokeRect(node.x - 3, node.y - 3, 6, 6)
    }

    // 2. Vertical falling cyber data streams batched by tier (shadowBlur on heads only)
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace"
    for (let c = 0; c < state.columns.length; c++) {
      const col = state.columns[c]
      col.y = (col.y + col.speed * delta * 60) % (h + col.length * 16)
    }

    // Pass A: Body tail glyphs (accent, no shadowBlur)
    ctx.fillStyle = pal.accent
    ctx.globalAlpha = 0.36
    for (let c = 0; c < state.columns.length; c++) {
      const col = state.columns[c]
      for (let g = 3; g < col.length; g++) {
        const charY = col.y - g * 16
        if (charY < -20 || charY > h + 20) continue
        ctx.fillText(GLYPH_TABLE[col.charIndices[g] % GLYPH_TABLE.length], col.x, charY)
      }
    }

    // Pass B: Near-head glyphs (primary, no shadowBlur)
    ctx.fillStyle = pal.primary
    ctx.globalAlpha = 0.72
    for (let c = 0; c < state.columns.length; c++) {
      const col = state.columns[c]
      for (let g = 1; g < Math.min(3, col.length); g++) {
        const charY = col.y - g * 16
        if (charY < -20 || charY > h + 20) continue
        ctx.fillText(GLYPH_TABLE[col.charIndices[g] % GLYPH_TABLE.length], col.x, charY)
      }
    }

    // Pass C: Head glyphs (single shared shadowBlur)
    ctx.fillStyle = pal.text
    ctx.globalAlpha = 0.95
    ctx.shadowColor = pal.accentBright
    ctx.shadowBlur = 8
    for (let c = 0; c < state.columns.length; c++) {
      const col = state.columns[c]
      const charY = col.y
      if (charY < -20 || charY > h + 20) continue
      ctx.fillText(GLYPH_TABLE[col.charIndices[0] % GLYPH_TABLE.length], col.x, charY)
    }
    ctx.shadowBlur = 0
    ctx.globalAlpha = 1

    // 3. Digital oscilloscope beam
    const baseY = h * 0.52
    const ptLen = state.oscilloscopePointsX.length
    ctx.strokeStyle = rgba(pal.primary, 0.85)
    ctx.lineWidth = 1.8
    ctx.shadowColor = pal.primary
    ctx.shadowBlur = 12
    ctx.beginPath()
    for (let i = 0; i < ptLen; i++) {
      const px = (i / (ptLen - 1)) * w
      const wave =
        Math.sin(px * 0.015 + t * 4.2) * 22 * Math.cos(px * 0.025 - t * 2.1) +
        Math.sin(px * 0.06 + t * 9) * 5
      if (i === 0) ctx.moveTo(px, baseY + wave)
      else ctx.lineTo(px, baseY + wave)
    }
    ctx.stroke()
    ctx.shadowBlur = 0

    ctx.strokeStyle = rgba(pal.accentDeep, 0.5)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, baseY)
    ctx.lineTo(w, baseY)
    ctx.stroke()

    ctx.restore()
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  },

  drawReveal: (ctx, state, p, w, h, _mode, _dt, direction = "forward") => {
    ctx.save()
    const eased = easeOutQuint(p)
    const dirSign = direction === "reverse" ? -1 : 1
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
      ctx.beginPath()
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2 + dirSign * eased * 0.5
        const hx = ox + Math.cos(ang) * apertureR
        const hy = oy + Math.sin(ang) * apertureR
        if (s === 0) ctx.moveTo(hx, hy)
        else ctx.lineTo(hx, hy)
      }
      ctx.closePath()
      ctx.strokeStyle = rgba(pal.primary, remainingAlpha * 0.85)
      ctx.lineWidth = 2.2
      ctx.stroke()

      for (let i = 0; i < state.dissolveParticles.length; i++) {
        const pt = state.dissolveParticles[i]
        const burstDist = apertureR + eased * (pt.speed * 45)
        const curAng = pt.angle + dirSign * eased * 1.5
        const px = ox + Math.cos(curAng) * burstDist
        const py = oy + Math.sin(curAng) * burstDist

        ctx.fillStyle = pt.isAlt ? pal.accentBright : pal.primary
        ctx.globalAlpha = clamp01(remainingAlpha * pt.baseAlpha)
        ctx.fillRect(px - pt.size / 2, py - pt.size / 2, pt.size, pt.size)
      }
      ctx.globalAlpha = 1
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
    state.maxRadius = Math.sqrt(dx * dx + dy * dy) + 80
  },
}
