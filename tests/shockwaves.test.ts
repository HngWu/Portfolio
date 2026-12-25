import { describe, it, expect } from 'bun:test'
import {
  createShockwave,
  getShockwaveForceAt,
  pushShockwave,
  renderShockwaves,
} from '@/components/background/layers/shockwaves'
import { DEFAULT_CONFIG, type LayerContext, type Shockwave } from '@/components/background/types'

function makeMockLayerCtx(overrides: Partial<LayerContext> = {}) {
  let saveCount = 0
  let restoreCount = 0
  let strokeCount = 0
  const ctx = {
    save: () => { saveCount++ },
    restore: () => { restoreCount++ },
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    stroke: () => { strokeCount++ },
    fill: () => {},
    setLineDash: () => {},
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
  } as unknown as CanvasRenderingContext2D

  const layerCtx: LayerContext = {
    ctx,
    width: 1280,
    height: 720,
    dpr: 1,
    time: 2,
    dt: 0.1,
    mix: 0,
    palette: {
      accent: { r: 201, g: 162, b: 39, a: 1 },
      accentBright: { r: 255, g: 232, b: 117, a: 1 },
      accentDeep: { r: 122, g: 94, b: 18, a: 1 },
      accentSoft: { r: 255, g: 180, b: 74, a: 1 },
      glowRgb: { r: 201, g: 162, b: 39 },
      secondaryAmethyst: { r: 142, g: 68, b: 173, a: 1 },
      lumePrimary: { r: 74, g: 255, b: 180, a: 1 },
      lumeSecondary: { r: 74, g: 143, b: 255, a: 1 },
      isLight: false,
    },
    pointer: { x: 0, y: 0, targetX: 0, targetY: 0, active: false, isCoarse: false },
    trail: [],
    tile: { rect: null, targetRect: null, intensity: 0, targetIntensity: 0, tileId: null },
    reducedMotion: false,
    config: DEFAULT_CONFIG,
    hexLatticePath: null,
    hexCenters: [],
    ...overrides,
  }

  return { layerCtx, getStats: () => ({ saveCount, restoreCount, strokeCount }) }
}

describe('layers/shockwaves.ts', () => {
  it('caps concurrent shockwaves at 6 and culls expired waves after maxAge', () => {
    const waves: Shockwave[] = []
    for (let i = 0; i < 9; i++) {
      pushShockwave(waves, createShockwave(i * 10, 100, 'ripple'))
    }
    expect(waves.length).toBe(6)

    const { layerCtx, getStats } = makeMockLayerCtx({ dt: 0.1 })
    renderShockwaves(layerCtx, waves)
    const stats = getStats()
    expect(stats.saveCount).toBe(stats.restoreCount)
    expect(stats.strokeCount).toBeGreaterThan(0)

    // Advance past maxAge
    waves.forEach((w) => { w.age = w.maxAge - 0.01 })
    renderShockwaves(layerCtx, waves)
    expect(waves.length).toBe(0)
  })

  it('computes outward radial force near the active wavefront', () => {
    const w = createShockwave(100, 100, 'ripple', { maxRadius: 200 })
    w.age = w.maxAge * 0.5 // eased = 1 - 0.125 = 0.875 => radius = 175
    const force = getShockwaveForceAt([w], 275, 100)
    expect(force.intensity).toBeGreaterThan(0.2)
    expect(force.dx).toBeGreaterThan(0)
    expect(Math.abs(force.dy)).toBeLessThan(0.01)

    const farForce = getShockwaveForceAt([w], 600, 100)
    expect(farForce.intensity).toBe(0)
  })

  it('suppresses shockwave rendering when reducedMotion is true', () => {
    const waves = [createShockwave(300, 300, 'emp')]
    const { layerCtx, getStats } = makeMockLayerCtx({ reducedMotion: true, mix: 1.0 })
    renderShockwaves(layerCtx, waves)
    expect(getStats().strokeCount).toBe(0)
  })
})
