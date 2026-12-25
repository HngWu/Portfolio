import type { OriginRect } from "@/store/useNavigationStore"
import type { ThemeCanvasPalette } from "@/lib/theme-palette"

export type TransitionMode = "quick" | "deep"
export type TransitionDirection = "forward" | "reverse"

export interface TransitionOrigin {
  x: number
  y: number
}

/**
 * Modular canvas renderer interface for page transition presets.
 */
export interface PresetRenderer<TState = unknown> {
  initState: (
    mode: TransitionMode,
    w: number,
    h: number,
    origin: TransitionOrigin,
    palette?: ThemeCanvasPalette,
    direction?: TransitionDirection
  ) => TState
  drawCover: (
    ctx: CanvasRenderingContext2D,
    state: TState,
    p: number,
    w: number,
    h: number,
    mode: TransitionMode,
    dt: number,
    direction?: TransitionDirection
  ) => void
  drawHolding: (
    ctx: CanvasRenderingContext2D,
    state: TState,
    elapsed: number,
    w: number,
    h: number,
    mode: TransitionMode,
    dt: number,
    direction?: TransitionDirection
  ) => void
  drawReveal: (
    ctx: CanvasRenderingContext2D,
    state: TState,
    p: number,
    w: number,
    h: number,
    mode: TransitionMode,
    dt: number,
    direction?: TransitionDirection
  ) => void
  updateOrigin?: (
    state: TState,
    origin: TransitionOrigin,
    w: number,
    h: number
  ) => void
  dispose?: (state: TState) => void
}

export function clamp01(t: number): number {
  if (Number.isNaN(t)) return 0
  return t < 0 ? 0 : t > 1 ? 1 : t
}

export function easeInOutCubic(t: number): number {
  const clamped = clamp01(t)
  if (clamped < 0.5) {
    return 4 * clamped * clamped * clamped
  }
  const f = -2 * clamped + 2
  return 1 - (f * f * f) / 2
}

export function easeInOutQuart(t: number): number {
  const clamped = clamp01(t)
  if (clamped < 0.5) {
    return 8 * clamped * clamped * clamped * clamped
  }
  const f = -2 * clamped + 2
  return 1 - (f * f * f * f) / 2
}

export function easeOutQuint(t: number): number {
  const clamped = clamp01(t)
  const inv = 1 - clamped
  return 1 - inv * inv * inv * inv * inv
}

const HEX_CACHE = new Map<string, [number, number, number]>()

function parseHex(hex: string): [number, number, number] {
  const cached = HEX_CACHE.get(hex)
  if (cached) return cached

  let clean = hex.startsWith("#") ? hex.slice(1) : hex
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("")
  }
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)

  const rgb: [number, number, number] = [
    Number.isFinite(r) ? r : 0,
    Number.isFinite(g) ? g : 0,
    Number.isFinite(b) ? b : 0,
  ]

  HEX_CACHE.set(hex, rgb)
  return rgb
}

export function rgba(hex: string, a: number): string {
  const [r, g, b] = parseHex(hex)
  const safeAlpha = clamp01(a)
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`
}

export function resolveOrigin(
  rect: OriginRect | null,
  w: number,
  h: number
): TransitionOrigin {
  const safeW = Number.isFinite(w) && w > 0 ? w : 0
  const safeH = Number.isFinite(h) && h > 0 ? h : 0

  if (
    !rect ||
    !Number.isFinite(rect.left) ||
    !Number.isFinite(rect.top) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height)
  ) {
    return { x: safeW / 2, y: safeH / 2 }
  }

  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  }
}

export interface SimpleParticle {
  x: number
  y: number
  size: number
  isAlt: boolean
}

/**
 * Draws a set of particles in 2 batched fill passes per color group (no shadowBlur).
 */
export function drawBatchedCircleParticles(
  ctx: CanvasRenderingContext2D,
  particles: SimpleParticle[],
  primaryColor: string,
  altColor: string,
  alpha: number
): void {
  const safeAlpha = clamp01(alpha)
  if (safeAlpha <= 0.005 || particles.length === 0) return

  // Primary group
  ctx.fillStyle = primaryColor
  ctx.globalAlpha = safeAlpha * 0.25
  ctx.beginPath()
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i]
    if (pt.isAlt) continue
    const r = pt.size * 2
    ctx.moveTo(pt.x + r, pt.y)
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2)
  }
  ctx.fill()

  ctx.globalAlpha = safeAlpha
  ctx.beginPath()
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i]
    if (pt.isAlt) continue
    ctx.moveTo(pt.x + pt.size, pt.y)
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2)
  }
  ctx.fill()

  // Alternate group
  ctx.fillStyle = altColor
  ctx.globalAlpha = safeAlpha * 0.25
  ctx.beginPath()
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i]
    if (!pt.isAlt) continue
    const r = pt.size * 2
    ctx.moveTo(pt.x + r, pt.y)
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2)
  }
  ctx.fill()

  ctx.globalAlpha = safeAlpha
  ctx.beginPath()
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i]
    if (!pt.isAlt) continue
    ctx.moveTo(pt.x + pt.size, pt.y)
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2)
  }
  ctx.fill()

  ctx.globalAlpha = 1
}
