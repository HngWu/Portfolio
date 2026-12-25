import { describe, it, expect } from 'bun:test'
import { type DustMote, renderDust } from '@/components/background/layers/dust'
import { DEFAULT_CONFIG, type LayerContext } from '@/components/background/types'

describe('dust.ts twinkle alpha strata', () => {
  it('draws motes at distinct globalAlpha strata based on individual lifecycle & twinkle', () => {
    const fillAlphas: number[] = []
    const ctx = {
      save: () => {},
      restore: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      arc: () => {},
      stroke: () => {},
      fill: () => { fillAlphas.push(ctx.globalAlpha) },
      globalAlpha: 1,
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
    } as unknown as CanvasRenderingContext2D

    const motes: DustMote[] = [
      // Near start of life (dim stratum)
      { x: 100, y: 100, vx: 0, vy: 0, size: 1.5, baseAlpha: 0.3, phase: 0, life: 0.3, maxLife: 10 },
      // Mid-life bright stratum
      { x: 500, y: 300, vx: 0, vy: 0, size: 2.0, baseAlpha: 0.85, phase: Math.PI / 2, life: 5, maxLife: 10 },
    ]

    const layerCtx: LayerContext = {
      ctx,
      width: 1280,
      height: 720,
      dpr: 1,
      time: 0.75,
      dt: 0.016,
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
    }

    renderDust(layerCtx, motes)
    const uniqueAlphas = new Set(fillAlphas.map((a) => Number(a.toFixed(3))))
    // Two distinct strata * (halo + core) => >= 4 distinct alpha levels
    expect(uniqueAlphas.size).toBeGreaterThanOrEqual(4)
  })
})
