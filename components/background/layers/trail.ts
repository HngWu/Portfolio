import { LayerContext, lerpRGBA, rgbaToString, SparkParticle } from '../types'
import { drawGlowSprite, getSparkSprite } from '../sprites'

export interface ConstellationAnchor {
  x: number
  y: number
}

/**
 * Renders:
 * 1. An ethereal additive cursor wisp (zero `shadowBlur` overhead).
 * 2. Velocity-reactive drifting spark particles shed on fast flicks.
 * 3. Delicate cursor constellation threads linking the pointer to the nearest
 *    3–4 runes (Quick-Pitch) or crystal hexes (Deep-Dive) within 200px.
 */
export function renderTrail(
  ctx: LayerContext,
  anchors?: ConstellationAnchor[]
): void {
  if (ctx.pointer.isCoarse || ctx.reducedMotion) {
    return
  }

  const { ctx: c, trail, mix, palette, pointer, dt, sprites, sparks } = ctx
  const hasTrail = trail.length >= 2
  const hasSparks = Boolean(sparks && sparks.length > 0)
  const hasAnchors = Boolean(pointer.active && anchors && anchors.length > 0)
  if (!hasTrail && !hasSparks && !hasAnchors) {
    return
  }

  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0.016
  const trailColor = lerpRGBA(palette.secondaryAmethyst, palette.accentBright, mix)
  const lightMult = palette.isLight ? 0.5 : 1.0

  c.save()
  const prevOp = c.globalCompositeOperation
  if (!palette.isLight) {
    c.globalCompositeOperation = 'lighter'
  }

  // 1. Cursor Constellation Threads to nearest 4 anchors within 200px
  if (hasAnchors && anchors) {
    const maxDist = 200
    const maxDistSq = maxDist * maxDist
    const nearest: Array<{ x: number; y: number; distSq: number }> = []

    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i]
      const dx = a.x - pointer.x
      const dy = a.y - pointer.y
      const distSq = dx * dx + dy * dy
      if (distSq > 16 && distSq < maxDistSq) {
        nearest.push({ x: a.x, y: a.y, distSq })
      }
    }

    if (nearest.length > 0) {
      nearest.sort((a, b) => a.distSq - b.distSq)
      const count = Math.min(4, nearest.length)
      c.lineWidth = 0.75
      for (let i = 0; i < count; i++) {
        const n = nearest[i]
        const dist = Math.sqrt(n.distSq)
        const falloff = 1 - dist / maxDist
        const alpha = falloff * falloff * 0.28 * lightMult
        if (alpha <= 0.004) continue
        c.strokeStyle = rgbaToString(palette.accentBright, alpha)
        c.beginPath()
        c.moveTo(pointer.x, pointer.y)
        c.lineTo(n.x, n.y)
        c.stroke()
      }
    }
  }

  // 2. Two-pass additive cursor ribbon (soft outer bloom + crisp core, zero shadowBlur)
  if (hasTrail) {
    const isHeadFirst = trail[0].alpha >= trail[trail.length - 1].alpha
    const total = trail.length
    c.lineCap = 'round'
    c.lineJoin = 'round'

    for (let i = 0; i < total - 1; i++) {
      const p0 = trail[i]
      const p1 = trail[i + 1]
      const avgAlpha = (p0.alpha + p1.alpha) * 0.5
      const effAlpha = avgAlpha * (palette.isLight ? 0.55 : 0.9)
      if (effAlpha <= 0.005) continue

      const headRatio = isHeadFirst
        ? 1 - i / (total - 1)
        : (i + 0.5) / (total - 1)
      const coreWidth = 0.5 + 2.2 * Math.max(0, Math.min(1, headRatio))

      c.beginPath()
      if (i === 0) {
        const midX = (p0.x + p1.x) * 0.5
        const midY = (p0.y + p1.y) * 0.5
        c.moveTo(p0.x, p0.y)
        c.lineTo(midX, midY)
      } else {
        const prev = trail[i - 1]
        const prevMidX = (prev.x + p0.x) * 0.5
        const prevMidY = (prev.y + p0.y) * 0.5
        const nextMidX = (p0.x + p1.x) * 0.5
        const nextMidY = (p0.y + p1.y) * 0.5
        c.moveTo(prevMidX, prevMidY)
        c.quadraticCurveTo(p0.x, p0.y, nextMidX, nextMidY)
      }

      // Soft wide halo pass
      c.lineWidth = coreWidth * 3.2
      c.strokeStyle = rgbaToString(trailColor, effAlpha * 0.22)
      c.stroke()

      // Crisp inner filament pass
      c.lineWidth = coreWidth
      c.strokeStyle = rgbaToString(trailColor, effAlpha)
      c.stroke()
    }

    // Final connecting segment
    const lastP = trail[total - 1]
    const secondLastP = trail[total - 2]
    const lastEffAlpha = lastP.alpha * (palette.isLight ? 0.55 : 0.9)
    if (lastEffAlpha > 0.005) {
      const lastHeadRatio = isHeadFirst ? 0 : 1
      const lastWidth = 0.5 + 2.2 * lastHeadRatio
      c.lineWidth = lastWidth
      c.strokeStyle = rgbaToString(trailColor, lastEffAlpha)
      c.beginPath()
      c.moveTo((secondLastP.x + lastP.x) * 0.5, (secondLastP.y + lastP.y) * 0.5)
      c.lineTo(lastP.x, lastP.y)
      c.stroke()
    }
  }

  // 3. Velocity-Reactive Flick Sparks
  if (sparks && sparks.length > 0) {
    const sparkAccent = getSparkSprite(sprites, 'accent', palette.accent)
    const sparkBright = getSparkSprite(sprites, 'bright', palette.accentBright)
    const sparkSecondary = getSparkSprite(sprites, 'secondary', palette.secondaryAmethyst)

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp: SparkParticle = sparks[i]
      sp.life += safeDt
      if (sp.life >= sp.maxLife) {
        sparks.splice(i, 1)
        continue
      }

      const drag = Math.exp(-3.2 * safeDt)
      sp.vx *= drag
      sp.vy *= drag
      sp.vy -= 18 * safeDt // gentle buoyant lift
      sp.x += sp.vx * safeDt
      sp.y += sp.vy * safeDt

      const lifeRatio = sp.life / sp.maxLife
      const fade = (1 - lifeRatio) * lightMult
      const sprite =
        sp.colorRole === 'bright'
          ? sparkBright
          : sp.colorRole === 'secondary'
          ? sparkSecondary
          : sparkAccent
      const radius = sp.size * (3.8 - lifeRatio * 1.4)

      if (!drawGlowSprite(c, sprite, sp.x, sp.y, radius, fade * 0.85)) {
        const rgb =
          sp.colorRole === 'bright'
            ? palette.accentBright
            : sp.colorRole === 'secondary'
            ? palette.secondaryAmethyst
            : palette.accent
        c.fillStyle = rgbaToString(rgb, fade * 0.78)
        c.beginPath()
        c.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2)
        c.fill()
      }
    }
  }

  c.globalCompositeOperation = prevOp
  c.restore()
}
