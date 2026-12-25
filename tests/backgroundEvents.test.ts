import { describe, it, expect, beforeEach } from 'bun:test'
import {
  clearBackgroundEventListeners,
  emitBackgroundEvent,
  subscribeBackgroundEvents,
  type BackgroundEvent,
} from '@/lib/background/events'
import { classifyClickShockwaveTarget, lerpPalette } from '@/hooks/useArcaneLoop'
import type { RuntimePalette } from '@/components/background/types'

describe('lib/background/events.ts', () => {
  beforeEach(() => {
    clearBackgroundEventListeners()
  })

  it('delivers emitted events to all active subscribers and stops after unsubscribe', () => {
    const seenA: BackgroundEvent[] = []
    const seenB: BackgroundEvent[] = []

    const unsubA = subscribeBackgroundEvents((e) => seenA.push(e))
    const unsubB = subscribeBackgroundEvents((e) => seenB.push(e))

    emitBackgroundEvent({ type: 'shockwave', x: 100, y: 200, kind: 'ripple' })
    expect(seenA.length).toBe(1)
    expect(seenB.length).toBe(1)

    unsubA()
    emitBackgroundEvent({ type: 'ignite', active: true })
    expect(seenA.length).toBe(1)
    expect(seenB.length).toBe(2)

    unsubB()
    emitBackgroundEvent({ type: 'lockdown', active: false })
    expect(seenB.length).toBe(2)
  })

  it('isolates subscriber exceptions so other listeners and callers keep running', () => {
    const seen: BackgroundEvent[] = []
    subscribeBackgroundEvents(() => {
      throw new Error('boom')
    })
    subscribeBackgroundEvents((e) => seen.push(e))

    expect(() => emitBackgroundEvent({ type: 'pulse' })).not.toThrow()
    expect(seen.length).toBe(1)
  })
})

describe('classifyClickShockwaveTarget & lerpPalette', () => {
  it('classifies void, tile/interactive, and input/dialog targets correctly', () => {
    const makeEl = (matches: Record<string, boolean>) => ({
      closest: (selector: string) => {
        for (const key of Object.keys(matches)) {
          if (matches[key] && selector.includes(key)) return {} as Element
        }
        return null
      },
    }) as unknown as EventTarget

    expect(classifyClickShockwaveTarget(null)).toBe('full')
    expect(classifyClickShockwaveTarget(makeEl({}))).toBe('full')
    expect(classifyClickShockwaveTarget(makeEl({ '[data-bento-tile]': true }))).toBe('mini')
    expect(classifyClickShockwaveTarget(makeEl({ button: true }))).toBe('mini')
    expect(classifyClickShockwaveTarget(makeEl({ input: true }))).toBe('ignore')
    expect(classifyClickShockwaveTarget(makeEl({ '[role="dialog"]': true }))).toBe('ignore')
  })

  it('smoothly interpolates voidBg and accent colors independently of mix', () => {
    const a: RuntimePalette = {
      accent: { r: 200, g: 160, b: 40, a: 1 },
      accentBright: { r: 255, g: 230, b: 120, a: 1 },
      accentDeep: { r: 100, g: 80, b: 20, a: 1 },
      accentSoft: { r: 255, g: 180, b: 70, a: 1 },
      glowRgb: { r: 200, g: 160, b: 40 },
      secondaryAmethyst: { r: 140, g: 68, b: 173, a: 1 },
      secondary: { r: 140, g: 68, b: 173, a: 1 },
      lumePrimary: { r: 74, g: 255, b: 180, a: 1 },
      lumeSecondary: { r: 74, g: 143, b: 255, a: 1 },
      voidBg: { r: 8, g: 8, b: 8, a: 1 },
      isLight: false,
    }
    const b: RuntimePalette = {
      ...a,
      accent: { r: 10, g: 180, b: 200, a: 1 },
      glowRgb: { r: 10, g: 180, b: 200 },
      voidBg: { r: 11, g: 46, b: 32, a: 1 },
    }
    const mid = lerpPalette(a, b, 0.5)
    expect(mid.accent.r).toBe(105)
    expect(mid.accent.g).toBe(170)
    expect(mid.voidBg?.g).toBe(27)
  })
})
