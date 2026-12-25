import { LayerContext, RGBA, rgbaToString, Shockwave } from '../types'
import type { ShockwaveKind } from '@/lib/background/events'
import { drawGlowSprite, getBloomSprite } from '../sprites'

const LOCKDOWN_EMBER: Readonly<RGBA> = Object.freeze({ r: 245, g: 112, b: 66, a: 1 })
const IGNITE_GOLD: Readonly<RGBA> = Object.freeze({ r: 255, g: 204, b: 92, a: 1 })

const MAX_CONCURRENT_SHOCKWAVES = 6

export function createShockwave(
  x: number,
  y: number,
  kind: ShockwaveKind,
  options?: { strength?: number; maxRadius?: number; ringCount?: number }
): Shockwave {
  const isMini = (options?.strength ?? 1.0) < 0.7
  const defaultRadius =
    kind === 'ignite' || kind === 'shatter' || kind === 'lockdown'
      ? 480
      : kind === 'nav'
      ? 360
      : kind === 'pulse' || kind === 'overload'
      ? 380
      : 340
  const defaultAge =
    kind === 'shatter' || kind === 'ignite' ? 1.15 : isMini ? 0.72 : 1.05
  const defaultRings = kind === 'shatter' ? 1 : isMini ? 1 : 2

  return {
    x,
    y,
    age: 0,
    maxAge: defaultAge,
    maxRadius: options?.maxRadius ?? defaultRadius,
    kind,
    strength: Math.max(0.1, Math.min(1.5, options?.strength ?? 1.0)),
    ringCount: options?.ringCount ?? defaultRings,
    seed: Math.random() * Math.PI * 2,
  }
}

export function pushShockwave(list: Shockwave[], wave: Shockwave): void {
  if (list.length >= MAX_CONCURRENT_SHOCKWAVES) {
    list.shift()
  }
  list.push(wave)
}

/**
 * Pure physics query returning the cumulative radial force & glow intensity
 * exerted by active shockwave rings at point (px, py).
 * Consumed by dust.ts, runes.ts, and lattice.ts so the whole scene reacts physically.
 */
export function getShockwaveForceAt(
  shockwaves: Shockwave[] | undefined,
  px: number,
  py: number
): { dx: number; dy: number; intensity: number } {
  if (!shockwaves || shockwaves.length === 0) {
    return { dx: 0, dy: 0, intensity: 0 }
  }

  let outDx = 0
  let outDy = 0
  let maxIntensity = 0

  for (let i = 0; i < shockwaves.length; i++) {
    const w = shockwaves[i]
    const progress = Math.max(0, Math.min(1, w.age / w.maxAge))
    const eased = 1 - Math.pow(1 - progress, 3)
    const ringRadius = w.maxRadius * eased
    const bandWidth = 46 + (w.kind === 'shatter' ? 24 : 0)

    const dx = px - w.x
    const dy = py - w.y
    const dist = Math.hypot(dx, dy)
    if (dist < 0.001) continue

    const diff = Math.abs(dist - ringRadius)
    if (diff < bandWidth) {
      const bandFalloff = 1 - diff / bandWidth
      const fade = (1 - progress) * w.strength
      const force = bandFalloff * fade
      outDx += (dx / dist) * force
      outDy += (dy / dist) * force
      if (force > maxIntensity) maxIntensity = force
    }
  }

  return { dx: outDx, dy: outDy, intensity: Math.min(1, maxIntensity) }
}

function traceHexagon(c: CanvasRenderingContext2D, cx: number, cy: number, radius: number, rot: number): void {
  c.beginPath()
  for (let k = 0; k < 6; k++) {
    const a = rot + (k * Math.PI) / 3
    const vx = cx + Math.cos(a) * radius
    const vy = cy + Math.sin(a) * radius
    if (k === 0) c.moveTo(vx, vy)
    else c.lineTo(vx, vy)
  }
  c.closePath()
}

/**
 * Advances and renders expanding click / Hexcore / navigation shockwaves.
 * - Quick-Pitch (`ripple`, `nav`, `ignite`): golden concentric runic rings with radial ticks.
 * - Deep-Dive (`emp`, `pulse`, `overload`): flat-top hexagonal sonar EMP polygons.
 * - `shatter`: dispersing radial shard burst.
 * - `lockdown`: desaturated amber/crimson quarantine pulse.
 */
export function renderShockwaves(ctx: LayerContext, shockwaves: Shockwave[]): void {
  if (ctx.reducedMotion || shockwaves.length === 0 || ctx.width <= 0 || ctx.height <= 0) {
    return
  }

  const { ctx: c, dt, mix, palette, sprites } = ctx
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0.016
  const lightMult = palette.isLight ? 0.45 : 1.0

  c.save()
  const prevOp = c.globalCompositeOperation
  if (!palette.isLight) {
    c.globalCompositeOperation = 'lighter'
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const w = shockwaves[i]
    w.age += safeDt
    if (w.age >= w.maxAge) {
      shockwaves.splice(i, 1)
      continue
    }

    const progress = Math.max(0, Math.min(1, w.age / w.maxAge))
    const eased = 1 - Math.pow(1 - progress, 3)
    const fade = (1 - progress) * (1 - progress * 0.25) * w.strength * lightMult

    const isHexStyle =
      w.kind === 'emp' || w.kind === 'overload' || (w.kind === 'pulse' && mix >= 0.45)

    const waveColor =
      w.kind === 'lockdown'
        ? LOCKDOWN_EMBER
        : w.kind === 'ignite'
        ? IGNITE_GOLD
        : w.kind === 'emp' || w.kind === 'overload'
        ? palette.accentBright
        : palette.accentBright

    const ringRadius = Math.max(4, w.maxRadius * eased)

    // Brief initial flash bloom at click epicenter (first 240ms)
    if (w.age < 0.24) {
      const flashAlpha = (1 - w.age / 0.24) * 0.34 * w.strength * lightMult
      const bloomSprite = getBloomSprite(sprites, 'bright', waveColor)
      drawGlowSprite(c, bloomSprite, w.x, w.y, 44 + eased * 68, flashAlpha)
    }

    // Main expanding rings
    for (let rIdx = 0; rIdx < w.ringCount; rIdx++) {
      const delayFactor = rIdx === 0 ? 1.0 : 0.72
      const r = Math.max(3, ringRadius * delayFactor)
      const ringAlpha = fade * (rIdx === 0 ? 0.52 : 0.24)
      if (ringAlpha <= 0.004) continue

      c.strokeStyle = rgbaToString(waveColor, ringAlpha)
      c.lineWidth = rIdx === 0 ? 1.4 : 0.9

      if (isHexStyle) {
        if (rIdx === 1) c.setLineDash([6, 6])
        traceHexagon(c, w.x, w.y, r, w.seed * 0.08 + eased * 0.12)
        c.stroke()
        if (rIdx === 1) c.setLineDash([])
      } else {
        if (rIdx === 1) c.setLineDash([4, 7])
        c.beginPath()
        c.arc(w.x, w.y, r, 0, Math.PI * 2)
        c.stroke()
        if (rIdx === 1) c.setLineDash([])

        // Delicate runic compass ticks around the primary ring
        if (rIdx === 0 && w.strength >= 0.7 && w.kind !== 'shatter') {
          const tickCount = 12
          const tickLen = 7 + (1 - progress) * 5
          c.beginPath()
          for (let k = 0; k < tickCount; k++) {
            const a = w.seed + (k * Math.PI * 2) / tickCount + eased * 0.25
            const cos = Math.cos(a)
            const sin = Math.sin(a)
            c.moveTo(w.x + cos * (r - tickLen * 0.5), w.y + sin * (r - tickLen * 0.5))
            c.lineTo(w.x + cos * (r + tickLen * 0.5), w.y + sin * (r + tickLen * 0.5))
          }
          c.strokeStyle = rgbaToString(palette.accent, ringAlpha * 0.8)
          c.lineWidth = 0.8
          c.stroke()
        }
      }
    }

    // Radial shard dashes for Hexcore `shatter`
    if (w.kind === 'shatter') {
      const shardCount = 12
      c.strokeStyle = rgbaToString(palette.accentBright, fade * 0.68)
      c.lineWidth = 1.6
      c.beginPath()
      for (let k = 0; k < shardCount; k++) {
        const a = w.seed + (k * Math.PI * 2) / shardCount
        const inner = ringRadius * 0.62
        const outer = ringRadius * 0.92 + 14 * (1 - progress)
        c.moveTo(w.x + Math.cos(a) * inner, w.y + Math.sin(a) * inner)
        c.lineTo(w.x + Math.cos(a) * outer, w.y + Math.sin(a) * outer)
      }
      c.stroke()
    }
  }

  c.globalCompositeOperation = prevOp
  c.restore()
}
