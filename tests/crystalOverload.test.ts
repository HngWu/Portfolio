import { describe, it, expect } from 'bun:test'
import {
  createCrystalOverloadState,
  renderCrystalOverload,
  resetCrystalOverload,
  triggerCrystalOverload,
} from '@/components/background/layers/crystalOverload'
import { DEFAULT_CONFIG, type HexCenter, type LayerContext } from '@/components/background/types'

function makeCrystals(): HexCenter[] {
  const list: HexCenter[] = []
  for (let i = 0; i < 20; i++) {
    list.push({
      x: 100 + (i % 5) * 90,
      y: 100 + Math.floor(i / 5) * 90,
      col: i % 5,
      row: Math.floor(i / 5),
      isCrystal: true,
    })
  }
  return list
}

function makeMockCtx(overrides: Partial<LayerContext> = {}) {
  let saveCount = 0
  let restoreCount = 0
  let strokeCount = 0
  let fillCount = 0
  const ctx = {
    save: () => { saveCount++ },
    restore: () => { restoreCount++ },
    translate: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    stroke: () => { strokeCount++ },
    fill: () => { fillCount++ },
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
    time: 1,
    dt: 0.05,
    mix: 1.0,
    palette: {
      accent: { r: 74, g: 143, b: 255, a: 1 },
      accentBright: { r: 106, g: 255, b: 255, a: 1 },
      accentDeep: { r: 12, g: 10, b: 26, a: 1 },
      accentSoft: { r: 106, g: 13, b: 173, a: 1 },
      glowRgb: { r: 74, g: 143, b: 255 },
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
    hexCenters: makeCrystals(),
    ...overrides,
  }

  return { layerCtx, getStats: () => ({ saveCount, restoreCount, strokeCount, fillCount }) }
}

describe('layers/crystalOverload.ts', () => {
  it('chains up to MAX_CHAIN_CELLS (14) crystals via BFS', () => {
    const state = createCrystalOverloadState()
    const ok = triggerCrystalOverload(state, makeCrystals(), { x: 100, y: 100 })
    expect(ok).toBe(true)
    expect(state.active).toBe(true)
    expect(state.nodes.length).toBeLessThanOrEqual(14)
    expect(state.links.length).toBe(state.nodes.length - 1)
  })

  it('renders elbow filaments in Deep-Dive and cleans up after maxDuration', () => {
    const state = createCrystalOverloadState()
    const crystals = makeCrystals()
    triggerCrystalOverload(state, crystals, { x: 190, y: 190 })

    const { layerCtx, getStats } = makeMockCtx({ hexCenters: crystals, dt: 0.1 })
    renderCrystalOverload(layerCtx, state)
    const stats = getStats()
    expect(stats.saveCount).toBe(stats.restoreCount)
    expect(stats.strokeCount).toBeGreaterThan(0)

    state.elapsed = state.maxDuration
    renderCrystalOverload(layerCtx, state)
    expect(state.active).toBe(false)
    resetCrystalOverload(state)
  })

  it('bails in Quick-Pitch, reducedMotion, or when enableCrystalOverload is false', () => {
    const state = createCrystalOverloadState()
    const crystals = makeCrystals()
    triggerCrystalOverload(state, crystals)

    const m1 = makeMockCtx({ mix: 0.0, hexCenters: crystals })
    renderCrystalOverload(m1.layerCtx, state)
    expect(m1.getStats().strokeCount).toBe(0)

    const m2 = makeMockCtx({ reducedMotion: true, hexCenters: crystals })
    renderCrystalOverload(m2.layerCtx, state)
    expect(m2.getStats().strokeCount).toBe(0)

    const m3 = makeMockCtx({
      hexCenters: crystals,
      config: {
        ...DEFAULT_CONFIG,
        stretch: { ...DEFAULT_CONFIG.stretch, enableCrystalOverload: false },
      },
    })
    renderCrystalOverload(m3.layerCtx, state)
    expect(m3.getStats().strokeCount).toBe(0)
  })
})
