import { LayerContext, rgbaToString } from '../types'
import { drawGlowSprite, getSparkSprite } from '../sprites'

export interface StarNode {
  x: number
  y: number
  depth: number // 0.3 (distant) to 1.0 (near)
  size: number
  twinkleFreq: number
  phase: number
  isBrightTint: boolean
}

export interface CometState {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  age: number
  maxAge: number
  length: number
}

export function getResponsiveStarCount(width: number): number {
  if (width <= 480) return 18
  if (width <= 768) return 30
  if (width <= 1024) return 45
  return 72
}

export function initStars(count: number, width: number, height: number): StarNode[] {
  const safeCount = Math.max(0, Math.min(200, Math.floor(count)))
  const safeW = Math.max(1, width)
  const safeH = Math.max(1, height)
  const stars: StarNode[] = []

  for (let i = 0; i < safeCount; i++) {
    const depth = 0.3 + Math.random() * 0.7
    stars.push({
      x: Math.random() * safeW,
      y: Math.random() * safeH,
      depth,
      size: 0.65 + depth * 1.05,
      twinkleFreq: 0.8 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
      isBrightTint: Math.random() < 0.38,
    })
  }

  return stars
}

export function createCometState(): CometState {
  return {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    maxAge: 1.5,
    length: 120,
  }
}

export function spawnComet(comet: CometState, width: number, height: number, isDeep: boolean): void {
  const fromLeft = Math.random() < 0.65
  const startX = fromLeft ? -40 : width + 40
  const startY = Math.random() * height * 0.42
  const speed = isDeep ? 620 + Math.random() * 220 : 420 + Math.random() * 180
  const angle = fromLeft ? 0.24 + Math.random() * 0.22 : Math.PI - (0.24 + Math.random() * 0.22)

  comet.active = true
  comet.x = startX
  comet.y = startY
  comet.vx = Math.cos(angle) * speed
  comet.vy = Math.sin(angle) * speed
  comet.age = 0
  comet.maxAge = isDeep ? 1.55 : 2.1
  comet.length = isDeep ? 140 : 125
}

/**
 * Renders a multi-depth twinkling starfield (batched into 3 alpha strata)
 * plus periodic shooting comets (Quick-Pitch) or telemetry tracers (Deep-Dive).
 */
export function renderStarsAndComets(
  ctx: LayerContext,
  stars: StarNode[],
  comet?: CometState
): void {
  const { ctx: c, width, height, time, dt, mix, palette, reducedMotion, scroll, runtime, sprites } = ctx
  if (width <= 0 || height <= 0 || !Number.isFinite(width) || !Number.isFinite(height)) {
    return
  }

  const lightMult = palette.isLight ? 0.4 : 1.0
  const modeMult = 1.0 - mix * 0.35 // slightly crisper night sky in Quick-Pitch
  const baseAlpha = lightMult * modeMult
  const safeTime = reducedMotion ? 0 : Number.isFinite(time) ? time : 0
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0.016
  const scrollY = reducedMotion ? 0 : scroll?.smoothY ?? 0

  c.save()

  // 1. Twinkling Starfield batched into 3 alpha strata (only 3 fill calls!)
  if (stars.length > 0 && baseAlpha > 0.01) {
    const dimStars: Array<{ x: number; y: number; r: number }> = []
    const midStars: Array<{ x: number; y: number; r: number }> = []
    const brightStars: Array<{ x: number; y: number; r: number }> = []

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i]
      const rawY = s.y - scrollY * (0.04 + s.depth * 0.06)
      const sy = ((rawY % height) + height) % height
      const twinkle = reducedMotion
        ? 0.65
        : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(safeTime * s.twinkleFreq + s.phase))
      const intensity = twinkle * s.depth

      if (intensity < 0.38) {
        dimStars.push({ x: s.x, y: sy, r: s.size * 0.85 })
      } else if (intensity < 0.72) {
        midStars.push({ x: s.x, y: sy, r: s.size })
      } else {
        brightStars.push({ x: s.x, y: sy, r: s.size * 1.18 })
      }
    }

    const starColor = rgbaToString(palette.accentBright, 1)
    const softColor = rgbaToString(palette.accent, 1)

    if (dimStars.length > 0) {
      c.fillStyle = softColor
      c.globalAlpha = 0.16 * baseAlpha
      c.beginPath()
      for (let i = 0; i < dimStars.length; i++) {
        const p = dimStars[i]
        c.moveTo(p.x + p.r, p.y)
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      }
      c.fill()
    }

    if (midStars.length > 0) {
      c.fillStyle = starColor
      c.globalAlpha = 0.34 * baseAlpha
      c.beginPath()
      for (let i = 0; i < midStars.length; i++) {
        const p = midStars[i]
        c.moveTo(p.x + p.r, p.y)
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      }
      c.fill()
    }

    if (brightStars.length > 0) {
      c.fillStyle = '#FFFFFF'
      c.globalAlpha = 0.52 * baseAlpha
      c.beginPath()
      for (let i = 0; i < brightStars.length; i++) {
        const p = brightStars[i]
        c.moveTo(p.x + p.r, p.y)
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      }
      c.fill()
    }
  }

  // 2. Periodic Shooting Comet (Quick-Pitch) / Telemetry Streak (Deep-Dive)
  if (comet && !reducedMotion) {
    const isDeep = mix >= 0.5
    if (!comet.active && runtime) {
      runtime.nextCometTimer -= safeDt
      if (runtime.nextCometTimer <= 0) {
        spawnComet(comet, width, height, isDeep)
        runtime.nextCometTimer = isDeep ? 7 + Math.random() * 5 : 9 + Math.random() * 6
      }
    }

    if (comet.active) {
      comet.age += safeDt
      comet.x += comet.vx * safeDt
      comet.y += comet.vy * safeDt

      const lifeRatio = comet.age / comet.maxAge
      if (lifeRatio >= 1.0 || comet.x < -220 || comet.x > width + 220 || comet.y > height + 200) {
        comet.active = false
      } else {
        const speed = Math.hypot(comet.vx, comet.vy) || 1
        const dirX = comet.vx / speed
        const dirY = comet.vy / speed
        const tailX = comet.x - dirX * comet.length
        const tailY = comet.y - dirY * comet.length
        const fade = Math.sin(lifeRatio * Math.PI)
        const cometAlpha = fade * (isDeep ? 0.55 : 0.72) * lightMult

        const prevOp = c.globalCompositeOperation
        if (!palette.isLight) {
          c.globalCompositeOperation = 'lighter'
        }

        const grad = c.createLinearGradient(tailX, tailY, comet.x, comet.y)
        const headRgb = palette.accentBright
        grad.addColorStop(0, rgbaToString(headRgb, 0))
        grad.addColorStop(0.65, rgbaToString(palette.accent, cometAlpha * 0.45))
        grad.addColorStop(1, rgbaToString(headRgb, cometAlpha))

        c.strokeStyle = grad
        c.lineWidth = isDeep ? 1.2 : 1.7
        c.lineCap = 'round'
        c.beginPath()
        c.moveTo(tailX, tailY)
        c.lineTo(comet.x, comet.y)
        c.stroke()

        // Deep-Dive micro-tick markers along the tracer
        if (isDeep) {
          c.fillStyle = rgbaToString(headRgb, cometAlpha * 0.85)
          c.beginPath()
          for (let k = 1; k <= 3; k++) {
            const tx = comet.x - dirX * (comet.length * 0.22 * k)
            const ty = comet.y - dirY * (comet.length * 0.22 * k)
            c.moveTo(tx + 1.2, ty)
            c.arc(tx, ty, 1.2, 0, Math.PI * 2)
          }
          c.fill()
        }

        const sparkSprite = getSparkSprite(sprites, 'bright', headRgb)
        if (!drawGlowSprite(c, sparkSprite, comet.x, comet.y, isDeep ? 10 : 14, cometAlpha)) {
          c.fillStyle = '#FFFFFF'
          c.globalAlpha = cometAlpha
          c.beginPath()
          c.arc(comet.x, comet.y, isDeep ? 1.8 : 2.3, 0, Math.PI * 2)
          c.fill()
        }

        c.globalCompositeOperation = prevOp
      }
    }
  }

  c.restore()
}
