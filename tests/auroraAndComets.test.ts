import { describe, it, expect } from 'bun:test'
import { renderAurora } from '@/components/background/layers/aurora'
import {
  createCometState,
  getResponsiveStarCount,
  initStars,
  renderStarsAndComets,
  spawnComet,
} from '@/components/background/layers/comets'
import {
  type BackgroundThemeId,
  DEFAULT_CONFIG,
  type LayerContext,
} from '@/components/background/types'

function makeMockCtx(overrides: Partial<LayerContext> = {}) {
  let saveCount = 0
  let restoreCount = 0
  let fillCount = 0
  let strokeCount = 0
  const ctx = {
    save: () => { saveCount++ },
    restore: () => { restoreCount++ },
    translate: () => {},
    rotate: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    ellipse: () => {},
    fill: () => { fillCount++ },
    stroke: () => { strokeCount++ },
    createLinearGradient: () => ({ addColorStop: () => {} }),
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
  } as unknown as CanvasRenderingContext2D

  const layerCtx: LayerContext = {
    ctx,
    width: 1440,
    height: 900,
    dpr: 1,
    time: 4.2,
    dt: 0.05,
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

  return { layerCtx, getStats: () => ({ saveCount, restoreCount, fillCount, strokeCount }) }
}

describe('layers/aurora.ts & layers/comets.ts', () => {
  it('renders aurora motifs cleanly with balanced save/restore across legacy, emerald, and frozen', () => {
    const themes: BackgroundThemeId[] = ['legacy', 'emerald', 'frozen']
    for (const theme of themes) {
      const { layerCtx, getStats } = makeMockCtx({ theme })
      renderAurora(layerCtx)
      const stats = getStats()
      expect(stats.saveCount).toBe(stats.restoreCount)
      expect(stats.fillCount).toBeGreaterThanOrEqual(2)
    }
  })

  it('scales star counts responsively and batches starfield into at most 3 fills', () => {
    expect(getResponsiveStarCount(375)).toBeLessThan(getResponsiveStarCount(1440))
    const stars = initStars(getResponsiveStarCount(1440), 1440, 900)
    expect(stars.length).toBe(72)

    const { layerCtx, getStats } = makeMockCtx()
    renderStarsAndComets(layerCtx, stars)
    const stats = getStats()
    expect(stats.saveCount).toBe(stats.restoreCount)
    expect(stats.fillCount).toBeLessThanOrEqual(3)
    expect(stats.fillCount).toBeGreaterThanOrEqual(1)
  })

  it('renders active comets normally and suppresses them when reducedMotion is true', () => {
    const comet = createCometState()
    spawnComet(comet, 1440, 900, false)
    comet.age = 0.25

    const active = makeMockCtx({ reducedMotion: false })
    renderStarsAndComets(active.layerCtx, [], comet)
    expect(active.getStats().strokeCount).toBeGreaterThanOrEqual(1)

    const frozen = makeMockCtx({ reducedMotion: true })
    renderStarsAndComets(frozen.layerCtx, [], comet)
    expect(frozen.getStats().strokeCount).toBe(0)
  })
})
