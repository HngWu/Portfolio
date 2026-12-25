import type { RGBA } from './types'

interface CachedSprite {
  canvas: HTMLCanvasElement | null
  ctx: CanvasRenderingContext2D | null
  colorKey: string
}

export interface BackgroundSpriteBank {
  sparkAccent: CachedSprite
  sparkBright: CachedSprite
  sparkSecondary: CachedSprite
  haloAccent: CachedSprite
  haloBright: CachedSprite
  haloPrimary: CachedSprite
  bloomAccent: CachedSprite
  bloomBright: CachedSprite
  bloomSecondary: CachedSprite
}

const SPARK_SIZE = 64
const HALO_SIZE = 128
const BLOOM_SIZE = 256

function createSlot(): CachedSprite {
  return { canvas: null, ctx: null, colorKey: '' }
}

/**
 * Creates a lifecycle-scoped offscreen radial glow sprite bank tied to a
 * `useArcaneLoop` mount rather than module singletons (avoids HMR canvas leaks).
 */
export function createSpriteBank(): BackgroundSpriteBank {
  return {
    sparkAccent: createSlot(),
    sparkBright: createSlot(),
    sparkSecondary: createSlot(),
    haloAccent: createSlot(),
    haloBright: createSlot(),
    haloPrimary: createSlot(),
    bloomAccent: createSlot(),
    bloomBright: createSlot(),
    bloomSecondary: createSlot(),
  }
}

/**
 * Eagerly frees GPU-backed offscreen canvas stores on component unmount.
 */
export function releaseSpriteBank(bank: BackgroundSpriteBank): void {
  const slots = Object.values(bank) as CachedSprite[]
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i]
    if (slot.canvas) {
      slot.canvas.width = 0
      slot.canvas.height = 0
    }
    slot.canvas = null
    slot.ctx = null
    slot.colorKey = ''
  }
}

type GradientKind = 'spark' | 'halo' | 'bloom'

function ensureSprite(
  slot: CachedSprite,
  color: RGBA,
  size: number,
  kind: GradientKind
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null

  const r = Math.round(color.r)
  const g = Math.round(color.g)
  const b = Math.round(color.b)
  const colorKey = `${r},${g},${b}:${kind}`
  if (slot.canvas && slot.ctx && slot.colorKey === colorKey) {
    return slot.canvas
  }

  if (!slot.canvas || !slot.ctx) {
    slot.canvas = document.createElement('canvas')
    slot.canvas.width = size
    slot.canvas.height = size
    slot.ctx = slot.canvas.getContext('2d')
  }

  const sCtx = slot.ctx
  if (!sCtx) return null

  const half = size * 0.5
  sCtx.clearRect(0, 0, size, size)
  const grad = sCtx.createRadialGradient(half, half, 0, half, half, half)

  if (kind === 'spark') {
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
    grad.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, 0.92)`)
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.28)`)
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
  } else if (kind === 'halo') {
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.85)`)
    grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.36)`)
    grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 0.09)`)
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
  } else {
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.72)`)
    grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.26)`)
    grad.addColorStop(0.8, `rgba(${r}, ${g}, ${b}, 0.06)`)
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
  }

  sCtx.fillStyle = grad
  sCtx.fillRect(0, 0, size, size)
  slot.colorKey = colorKey
  return slot.canvas
}

export function getSparkSprite(
  bank: BackgroundSpriteBank | null | undefined,
  role: 'accent' | 'bright' | 'secondary',
  color: RGBA
): HTMLCanvasElement | null {
  if (!bank) return null
  const slot =
    role === 'bright'
      ? bank.sparkBright
      : role === 'secondary'
      ? bank.sparkSecondary
      : bank.sparkAccent
  return ensureSprite(slot, color, SPARK_SIZE, 'spark')
}

export function getHaloSprite(
  bank: BackgroundSpriteBank | null | undefined,
  role: 'accent' | 'bright' | 'primary',
  color: RGBA
): HTMLCanvasElement | null {
  if (!bank) return null
  const slot =
    role === 'bright'
      ? bank.haloBright
      : role === 'primary'
      ? bank.haloPrimary
      : bank.haloAccent
  return ensureSprite(slot, color, HALO_SIZE, 'halo')
}

export function getBloomSprite(
  bank: BackgroundSpriteBank | null | undefined,
  role: 'accent' | 'bright' | 'secondary',
  color: RGBA
): HTMLCanvasElement | null {
  if (!bank) return null
  const slot =
    role === 'bright'
      ? bank.bloomBright
      : role === 'secondary'
      ? bank.bloomSecondary
      : bank.bloomAccent
  return ensureSprite(slot, color, BLOOM_SIZE, 'bloom')
}

/**
 * Draws a cached glow sprite centered at (x, y) using additive blending when available.
 * Safe no-op if the sprite is null, radius <= 0, or alpha <= 0.002.
 */
export function drawGlowSprite(
  c: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement | null,
  x: number,
  y: number,
  radius: number,
  alpha: number
): boolean {
  if (!sprite || typeof c.drawImage !== 'function' || radius <= 0 || alpha <= 0.002) {
    return false
  }
  const prevOp = c.globalCompositeOperation
  const prevAlpha = c.globalAlpha
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = Math.max(0, Math.min(1, alpha))
  c.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2)
  c.globalCompositeOperation = prevOp
  c.globalAlpha = prevAlpha
  return true
}
