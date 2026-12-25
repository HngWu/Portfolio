import { BackgroundThemeId, LayerContext, rgbaToString } from '../types'
import { drawGlowSprite, getBloomSprite } from '../sprites'

export interface BotanicalSpore {
  xNorm: number
  yNorm: number
  radius: number
  phase: number
  speed: number
}

export interface FrostCrystal {
  xNorm: number
  yNorm: number
  size: number
  rotOffset: number
  rotSpeed: number
  phase: number
}

function seededRand(seed: number): number {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return n - Math.floor(n)
}

const BOTANICAL_SPORES: readonly BotanicalSpore[] = Object.freeze(
  Array.from({ length: 16 }, (_, i) => ({
    xNorm: seededRand(i * 3.1 + 1.7),
    yNorm: seededRand(i * 5.3 + 2.9),
    radius: 3 + seededRand(i * 7.7) * 6,
    phase: seededRand(i * 11.3) * Math.PI * 2,
    speed: 0.008 + seededRand(i * 13.9) * 0.014,
  }))
)

const FROST_CRYSTALS: readonly FrostCrystal[] = Object.freeze(
  Array.from({ length: 10 }, (_, i) => ({
    xNorm: 0.06 + seededRand(i * 4.7 + 19.1) * 0.88,
    yNorm: 0.08 + seededRand(i * 6.1 + 23.3) * 0.84,
    size: 8 + seededRand(i * 9.3 + 5.1) * 14,
    rotOffset: seededRand(i * 3.7) * Math.PI * 2,
    rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.04 + seededRand(i * 8.1) * 0.06),
    phase: seededRand(i * 14.3) * Math.PI * 2,
  }))
)

/**
 * Draws a translucent sinusoidal aurora ribbon across the viewport.
 */
function drawRibbon(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  yBase: number,
  amplitude: number,
  thickness: number,
  phase: number,
  tilt: number,
  colorStr: string,
  alpha: number
): void {
  if (alpha <= 0.001) return

  const segments = 14
  const stepX = (width + 160) / segments

  c.save()
  c.beginPath()

  // Upper edge
  for (let i = 0; i <= segments; i++) {
    const x = -80 + i * stepX
    const u = i / segments
    const y =
      yBase +
      (u - 0.5) * tilt +
      Math.sin(u * Math.PI * 2.2 + phase) * amplitude +
      Math.cos(u * Math.PI * 4.0 - phase * 0.65) * (amplitude * 0.35)
    const halfBand = thickness * (0.45 + 0.55 * Math.sin(u * Math.PI))
    if (i === 0) c.moveTo(x, y - halfBand)
    else c.lineTo(x, y - halfBand)
  }

  // Lower edge reversed
  for (let i = segments; i >= 0; i--) {
    const x = -80 + i * stepX
    const u = i / segments
    const y =
      yBase +
      (u - 0.5) * tilt +
      Math.sin(u * Math.PI * 2.2 + phase) * amplitude +
      Math.cos(u * Math.PI * 4.0 - phase * 0.65) * (amplitude * 0.35)
    const halfBand = thickness * (0.45 + 0.55 * Math.sin(u * Math.PI))
    c.lineTo(x, y + halfBand)
  }

  c.closePath()
  c.globalAlpha = Math.max(0, Math.min(1, alpha))
  c.fillStyle = colorStr
  c.fill()
  c.restore()
}

function drawSixPointCrystal(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  rotation: number
): void {
  c.save()
  c.translate(cx, cy)
  c.rotate(rotation)
  c.beginPath()
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    c.moveTo(0, 0)
    c.lineTo(cos * size, sin * size)

    // Delicate crystalline side barbs
    const barbBase = size * 0.6
    const barbLen = size * 0.28
    const bx = cos * barbBase
    const by = sin * barbBase
    const a1 = angle + Math.PI / 4
    const a2 = angle - Math.PI / 4
    c.moveTo(bx, by)
    c.lineTo(bx + Math.cos(a1) * barbLen, by + Math.sin(a1) * barbLen)
    c.moveTo(bx, by)
    c.lineTo(bx + Math.cos(a2) * barbLen, by + Math.sin(a2) * barbLen)
  }
  c.stroke()
  c.restore()
}

/**
 * Renders flowing aurora silk ribbons and theme-specific atmospheric motifs:
 * - `legacy`: Amethyst-gold celestial ink ribbons & faint ecliptic arc wisps.
 * - `emerald`: Verdigris-gold bioluminescent curtains & gently rising botanical spore blooms.
 * - `frozen`: Glacial cyan-indigo aurora veils, caustic curves & rotating 6-point frost crystals.
 */
export function renderAurora(ctx: LayerContext): void {
  const { ctx: c, width, height, time, mix, palette, reducedMotion, scroll, sprites } = ctx
  if (width <= 0 || height <= 0 || !Number.isFinite(width) || !Number.isFinite(height)) {
    return
  }

  const theme: BackgroundThemeId = ctx.theme ?? 'legacy'
  const t = reducedMotion ? 0 : Number.isFinite(time) ? time : 0
  const parallaxY = reducedMotion ? 0 : Math.max(-40, Math.min(40, (scroll?.smoothY ?? 0) * 0.03))
  const modeWeight = 1.0 - mix * 0.45 // richer in Quick-Pitch, subtle veil in Deep-Dive
  const lightMult = palette.isLight ? 0.45 : 1.0
  const baseAlpha = modeWeight * lightMult

  if (baseAlpha <= 0.005) return

  const accent = palette.accent
  const accentSoft = palette.accentSoft ?? accent
  const accentBright = palette.accentBright ?? accent
  const secondary = palette.secondaryAmethyst ?? palette.secondary ?? accentSoft

  c.save()
  c.translate(0, parallaxY)

  const prevOp = c.globalCompositeOperation
  if (!palette.isLight) {
    c.globalCompositeOperation = 'lighter'
  }

  if (theme === 'emerald') {
    // Organic verdigris-gold bioluminescent curtains
    drawRibbon(
      c,
      width,
      height,
      height * 0.34,
      Math.min(72, height * 0.08),
      Math.min(130, height * 0.14),
      t * 0.11,
      -height * 0.12,
      rgbaToString(accentSoft, 1),
      0.048 * baseAlpha
    )
    drawRibbon(
      c,
      width,
      height,
      height * 0.62,
      Math.min(64, height * 0.07),
      Math.min(110, height * 0.12),
      t * 0.085 + 2.1,
      height * 0.1,
      rgbaToString(accent, 1),
      0.032 * baseAlpha
    )

    // Drifting golden botanical spore blooms
    const bloomSprite = getBloomSprite(sprites, 'bright', accentBright)
    for (let i = 0; i < BOTANICAL_SPORES.length; i++) {
      const sp = BOTANICAL_SPORES[i]
      const yShift = reducedMotion ? 0 : (t * sp.speed) % 1.15
      const x =
        ((sp.xNorm + (reducedMotion ? 0 : Math.sin(t * 0.25 + sp.phase) * 0.03)) % 1.0 + 1.0) %
          1.0 *
        width
      const y = ((sp.yNorm - yShift) % 1.0 + 1.0) % 1.0 * height
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.9 + sp.phase)
      const spAlpha = 0.065 * pulse * baseAlpha
      const r = sp.radius * 4.5

      if (!drawGlowSprite(c, bloomSprite, x, y, r, spAlpha * 1.6)) {
        c.beginPath()
        c.arc(x, y, sp.radius * 1.6, 0, Math.PI * 2)
        c.fillStyle = rgbaToString(accentBright, spAlpha)
        c.fill()
      }
    }
  } else if (theme === 'frozen') {
    // Diagonal glacial aurora silk curtains
    drawRibbon(
      c,
      width,
      height,
      height * 0.26,
      Math.min(68, height * 0.075),
      Math.min(135, height * 0.15),
      t * 0.14,
      height * 0.22,
      rgbaToString(accentSoft, 1),
      0.044 * baseAlpha
    )
    drawRibbon(
      c,
      width,
      height,
      height * 0.42,
      Math.min(54, height * 0.06),
      Math.min(96, height * 0.11),
      t * 0.1 + 1.7,
      height * 0.16,
      rgbaToString(accentBright, 1),
      0.032 * baseAlpha
    )

    // Faint refracted water caustic arcs across the upper third
    c.save()
    c.strokeStyle = rgbaToString(accentBright, 0.042 * baseAlpha)
    c.lineWidth = 1.1
    for (let band = 0; band < 3; band++) {
      const y0 = height * (0.14 + band * 0.11)
      c.beginPath()
      const steps = 18
      for (let i = 0; i <= steps; i++) {
        const u = i / steps
        const x = u * width
        const y =
          y0 +
          Math.sin(u * Math.PI * 4 + t * 0.35 + band * 1.4) * 14 +
          Math.sin(u * Math.PI * 7 - t * 0.22 + band * 0.7) * 6
        if (i === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.stroke()
    }
    c.restore()

    // Rotating delicate 6-point hexagonal frost crystal glints
    c.save()
    c.strokeStyle = rgbaToString(accentBright, 0.095 * baseAlpha)
    c.lineWidth = 0.75
    for (let i = 0; i < FROST_CRYSTALS.length; i++) {
      const fc = FROST_CRYSTALS[i]
      const cx = fc.xNorm * width + (reducedMotion ? 0 : Math.sin(t * 0.18 + fc.phase) * 14)
      const cy = fc.yNorm * height + (reducedMotion ? 0 : Math.cos(t * 0.14 + fc.phase) * 10)
      const glint = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.45 + fc.phase))
      c.globalAlpha = glint
      drawSixPointCrystal(c, cx, cy, fc.size, fc.rotOffset + t * fc.rotSpeed)
    }
    c.restore()
  } else {
    // Classic (`legacy`): Amethyst-gold celestial ink ribbons
    drawRibbon(
      c,
      width,
      height,
      height * 0.36,
      Math.min(78, height * 0.085),
      Math.min(128, height * 0.14),
      t * 0.095,
      -height * 0.16,
      rgbaToString(secondary, 1),
      0.036 * baseAlpha
    )
    drawRibbon(
      c,
      width,
      height,
      height * 0.56,
      Math.min(62, height * 0.068),
      Math.min(100, height * 0.11),
      t * 0.07 + 2.8,
      height * 0.14,
      rgbaToString(accent, 1),
      0.026 * baseAlpha
    )

    // Subtle ecliptic wisp arc sweeping behind the Orrery
    if (mix < 0.85) {
      c.save()
      c.strokeStyle = rgbaToString(accentBright, 0.045 * (1 - mix) * lightMult)
      c.lineWidth = 0.9
      c.beginPath()
      c.ellipse(
        width * 0.55,
        height * 0.52,
        Math.max(width, height) * 0.58,
        Math.min(width, height) * 0.28,
        -0.24 + (reducedMotion ? 0 : Math.sin(t * 0.06) * 0.02),
        Math.PI * 0.95,
        Math.PI * 1.98
      )
      c.stroke()
      c.restore()
    }
  }

  c.globalCompositeOperation = prevOp
  c.restore()
}
