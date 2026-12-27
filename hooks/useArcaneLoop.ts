'use client'

import { useEffect, useRef } from 'react'
import type React from 'react'
import {
  ArcaneConfig,
  ArcanePointer,
  ArcaneTrailPoint,
  BackgroundRuntimeState,
  BackgroundThemeId,
  createBackgroundRuntimeState,
  HexCenter,
  LayerContext,
  lerpRGBA,
  parseColorToRGBA,
  PointerVelocity,
  RGB,
  RGBA,
  RuntimePalette,
  ScrollParallaxState,
  Shockwave,
  SparkParticle,
  TileTrackingState,
} from '@/components/background/types'
import {
  renderFog,
  createFogSpriteHolders,
  releaseFogSpriteHolders,
  type FogSpriteHolders,
} from '@/components/background/layers/fog'
import { renderAurora } from '@/components/background/layers/aurora'
import {
  type CometState,
  createCometState,
  getResponsiveStarCount,
  initStars,
  renderStarsAndComets,
  type StarNode,
} from '@/components/background/layers/comets'
import { renderSigil } from '@/components/background/layers/sigil'
import { buildHexLattice, renderLattice } from '@/components/background/layers/lattice'
import {
  createCrystalOverloadState,
  type CrystalOverloadState,
  renderCrystalOverload,
  triggerCrystalOverload,
} from '@/components/background/layers/crystalOverload'
import {
  DataPulse,
  initDataPulses,
  renderPulses,
  spawnRadialPulses,
} from '@/components/background/layers/pulses'
import { renderCircuit } from '@/components/background/layers/circuit'
import { renderSpellCircle } from '@/components/background/layers/spellCircle'
import {
  createShockwave,
  pushShockwave,
  renderShockwaves,
} from '@/components/background/layers/shockwaves'
import { EmberParticle, initTileEmbers, renderEmbers } from '@/components/background/layers/embers'
import { initRunes, renderRunes, RuneNode } from '@/components/background/layers/runes'
import { DustMote, initDustMotes, renderDust } from '@/components/background/layers/dust'
import { type ConstellationAnchor, renderTrail } from '@/components/background/layers/trail'
import { renderScanline } from '@/components/background/layers/scan'
import {
  type BackgroundSpriteBank,
  createSpriteBank,
  releaseSpriteBank,
} from '@/components/background/sprites'
import {
  type BackgroundEvent,
  subscribeBackgroundEvents,
} from '@/lib/background/events'
import { usePerformanceStore } from '@/store/usePerformanceStore'
import { useIgniteStore } from '@/store/useIgniteStore'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useSiteLoaderStore } from '@/store/useSiteLoaderStore'

/**
 * Calculates responsive star/dust count scaling down with smaller viewports.
 * Full count on desktop, scaled down on tablet, and compact on mobile.
 */
export function getResponsiveDustCount(width: number, baseCount = arcaneConfig.density.dustCount): number {
  if (width <= 480) {
    return Math.round(baseCount * 0.25) // ~28 stars on small mobile
  }
  if (width <= 768) {
    return Math.round(baseCount * 0.45) // ~50 stars on tablet / larger mobile
  }
  if (width <= 1024) {
    return Math.round(baseCount * 0.70) // ~77 stars on landscape tablet / small laptops
  }
  return baseCount // 110 stars on desktop
}

export type ClickShockwaveKind = 'full' | 'mini' | 'ignore'

/**
 * Classifies a pointerdown target for click-to-cast shockwaves:
 * - `'ignore'`: editable inputs, selects, textareas, contentEditable, modal dialogs.
 * - `'mini'`: bento tiles, links, buttons (subtle mini-ring so UI clicks feel alive without noise).
 * - `'full'`: empty void space (full golden runic ripple or Deep-Dive hex EMP wave).
 */
export function classifyClickShockwaveTarget(target: EventTarget | null): ClickShockwaveKind {
  const el = target as { closest?: (selector: string) => Element | null } | null
  if (!el || typeof el.closest !== 'function') {
    return 'full'
  }
  if (el.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) {
    return 'ignore'
  }
  if (el.closest('[data-bento-tile], a, button, [role="button"]')) {
    return 'mini'
  }
  return 'full'
}

export const arcaneConfig: ArcaneConfig = {
  density: {
    dustCount: 110,
    runeCount: 36,
    maxPulses: 24,
    hexRadius: 44,
  },
  intensity: {
    lanternRadius: 180,
    lanternFalloff: 0.85,
    lightThemeAlphaMult: 0.5,
    trailFadeSpeed: 0.04,
    spellCircleRadiusPadding: 28,
  },
  speed: {
    sigilRotationSpeed: 0.0006,
    dustRiseSpeed: 24,
    pulseSpeed: 1.2,
    morphDurationMs: 700,
    cursorLerp: 0.14,
  },
  stretch: {
    enableRuneCascade: true,
    enableCrystalOverload: true,
  },
}

const DEFAULT_QUICK_PALETTE: RuntimePalette = {
  accent: { r: 201, g: 162, b: 39, a: 1 }, // #C9A227
  accentBright: { r: 255, g: 232, b: 117, a: 1 }, // #FFE875
  accentDeep: { r: 122, g: 94, b: 18, a: 1 }, // #7A5E12
  accentSoft: { r: 255, g: 180, b: 74, a: 1 }, // #FFB44A
  glowRgb: { r: 201, g: 162, b: 39 },
  secondaryAmethyst: { r: 142, g: 68, b: 173, a: 1 }, // #8E44AD
  secondary: { r: 142, g: 68, b: 173, a: 1 },
  lumePrimary: { r: 74, g: 255, b: 180, a: 1 }, // #4AFFB4
  lumeSecondary: { r: 74, g: 143, b: 255, a: 1 }, // #4A8FFF
  voidBg: { r: 8, g: 8, b: 8, a: 1 },
  isLight: false,
}

const DEFAULT_DEEP_PALETTE: RuntimePalette = {
  accent: { r: 74, g: 143, b: 255, a: 1 }, // #4A8FFF
  accentBright: { r: 106, g: 255, b: 255, a: 1 }, // #6AFFFF
  accentDeep: { r: 12, g: 10, b: 26, a: 1 }, // #0C0A1A
  accentSoft: { r: 106, g: 13, b: 173, a: 1 }, // #6A0DAD
  glowRgb: { r: 74, g: 143, b: 255 },
  secondaryAmethyst: { r: 142, g: 68, b: 173, a: 1 },
  secondary: { r: 142, g: 68, b: 173, a: 1 },
  lumePrimary: { r: 74, g: 255, b: 180, a: 1 },
  lumeSecondary: { r: 74, g: 143, b: 255, a: 1 },
  voidBg: { r: 6, g: 8, b: 14, a: 1 },
  isLight: false,
}

const LOCKDOWN_TINT: Readonly<RGBA> = Object.freeze({ r: 235, g: 104, b: 68, a: 1 })
const IGNITE_TINT: Readonly<RGBA> = Object.freeze({ r: 255, g: 196, b: 82, a: 1 })

const MAX_SPARKS = 48
const SPARK_SPEED_THRESHOLD = 420

function lerpRGB(a: RGB, b: RGB, t: number): RGB {
  const safeT = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0
  return {
    r: Math.round(a.r + (b.r - a.r) * safeT),
    g: Math.round(a.g + (b.g - a.g) * safeT),
    b: Math.round(a.b + (b.b - a.b) * safeT),
  }
}

export function lerpPalette(current: RuntimePalette, target: RuntimePalette, t: number): RuntimePalette {
  const secondaryAmethyst = lerpRGBA(current.secondaryAmethyst, target.secondaryAmethyst, t)
  return {
    accent: lerpRGBA(current.accent, target.accent, t),
    accentBright: lerpRGBA(current.accentBright, target.accentBright, t),
    accentDeep: lerpRGBA(current.accentDeep, target.accentDeep, t),
    accentSoft: lerpRGBA(current.accentSoft, target.accentSoft, t),
    glowRgb: lerpRGB(current.glowRgb, target.glowRgb, t),
    secondaryAmethyst,
    secondary: secondaryAmethyst,
    lumePrimary: lerpRGBA(current.lumePrimary, target.lumePrimary, t),
    lumeSecondary: lerpRGBA(current.lumeSecondary, target.lumeSecondary, t),
    voidBg: current.voidBg && target.voidBg ? lerpRGBA(current.voidBg, target.voidBg, t) : target.voidBg,
    isLight: target.isLight,
  }
}

function normalizeThemeId(raw: string | null): BackgroundThemeId {
  return raw === 'emerald' || raw === 'frozen' ? raw : 'legacy'
}

function samplePalette(): {
  palette: RuntimePalette
  isDeep: boolean
  isLight: boolean
  theme: BackgroundThemeId
} {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { palette: DEFAULT_QUICK_PALETTE, isDeep: false, isLight: false, theme: 'legacy' }
  }

  const root = document.documentElement
  const isDeep = root.getAttribute('data-mode') === 'deep'
  const theme = normalizeThemeId(root.getAttribute('data-theme'))
  const isLight = false
  const computed = window.getComputedStyle(root)

  const fallback = isDeep ? DEFAULT_DEEP_PALETTE : DEFAULT_QUICK_PALETTE

  const accentStr = computed.getPropertyValue('--mode-accent').trim()
  const accentBrightStr = computed.getPropertyValue('--mode-accent-bright').trim()
  const accentDeepStr = computed.getPropertyValue('--mode-accent-deep').trim()
  const accentSoftStr = computed.getPropertyValue('--mode-accent-soft').trim()
  const secondaryAmethystStr = computed.getPropertyValue('--mode-secondary-amethyst').trim()
  const lumePrimaryStr = computed.getPropertyValue('--lume-primary').trim()
  const lumeSecondaryStr = computed.getPropertyValue('--lume-secondary').trim()
  const voidBgStr = computed.getPropertyValue('--bg-void').trim()
  const glowRgbStr = computed.getPropertyValue('--mode-glow-rgb').trim()

  const glowParsed = parseColorToRGBA(glowRgbStr, { ...fallback.glowRgb, a: 1 })

  return {
    isDeep,
    isLight,
    theme,
    palette: {
      accent: parseColorToRGBA(accentStr, fallback.accent),
      accentBright: parseColorToRGBA(accentBrightStr, fallback.accentBright),
      accentDeep: parseColorToRGBA(accentDeepStr, fallback.accentDeep),
      accentSoft: parseColorToRGBA(accentSoftStr, fallback.accentSoft),
      glowRgb: { r: glowParsed.r, g: glowParsed.g, b: glowParsed.b },
      secondaryAmethyst: parseColorToRGBA(secondaryAmethystStr, fallback.secondaryAmethyst),
      secondary: parseColorToRGBA(secondaryAmethystStr, fallback.secondaryAmethyst),
      lumePrimary: parseColorToRGBA(lumePrimaryStr, fallback.lumePrimary),
      lumeSecondary: parseColorToRGBA(lumeSecondaryStr, fallback.lumeSecondary),
      voidBg: isDeep
        ? { r: 6, g: 8, b: 14, a: 1 }
        : parseColorToRGBA(voidBgStr, fallback.voidBg ?? { r: 8, g: 8, b: 8, a: 1 }),
      isLight,
    },
  }
}

function createDOMRect(x: number, y: number, width: number, height: number): DOMRect {
  if (typeof DOMRect !== 'undefined') {
    return new DOMRect(x, y, width, height)
  }
  return {
    x,
    y,
    width,
    height,
    top: y,
    bottom: y + height,
    left: x,
    right: x + width,
    toJSON: () => ({}),
  } as DOMRect
}

function applyReactiveTint(
  base: RuntimePalette,
  lockdownAmt: number,
  igniteAmt: number
): RuntimePalette {
  if (lockdownAmt <= 0.01 && igniteAmt <= 0.01) {
    return base
  }
  const lT = Math.min(0.68, lockdownAmt * 0.68)
  const iT = Math.min(0.45, igniteAmt * 0.45)

  let accent = base.accent
  let accentBright = base.accentBright
  let accentSoft = base.accentSoft

  if (lT > 0.01) {
    accent = lerpRGBA(accent, LOCKDOWN_TINT, lT)
    accentBright = lerpRGBA(accentBright, LOCKDOWN_TINT, lT * 0.7)
    accentSoft = lerpRGBA(accentSoft, LOCKDOWN_TINT, lT * 0.55)
  } else if (iT > 0.01) {
    accent = lerpRGBA(accent, IGNITE_TINT, iT)
    accentBright = lerpRGBA(accentBright, { r: 255, g: 244, b: 196, a: 1 }, iT * 0.8)
  }

  return {
    ...base,
    accent,
    accentBright,
    accentSoft,
    glowRgb: { r: accent.r, g: accent.g, b: accent.b },
  }
}

export function useArcaneLoop(canvasRef: React.RefObject<HTMLCanvasElement | null>): void {
  const timeRef = useRef<number>(0)
  const mixRef = useRef<number>(0)
  const targetMixRef = useRef<number>(0)
  const themeRef = useRef<BackgroundThemeId>('legacy')
  const pointerRef = useRef<ArcanePointer>({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    active: false,
    isCoarse: false,
  })
  const prevPointerRef = useRef<{ x: number; y: number; initialized: boolean }>({
    x: 0,
    y: 0,
    initialized: false,
  })
  const velocityRef = useRef<PointerVelocity>({ vx: 0, vy: 0, speed: 0 })
  const scrollRef = useRef<ScrollParallaxState>({ x: 0, y: 0, smoothY: 0, velocity: 0 })
  const trailRef = useRef<ArcaneTrailPoint[]>([])
  const sparksRef = useRef<SparkParticle[]>([])
  const shockwavesRef = useRef<Shockwave[]>([])
  const tileRef = useRef<TileTrackingState>({
    rect: null,
    targetRect: null,
    intensity: 0,
    targetIntensity: 0,
    tileId: null,
  })
  const neighborRectsRef = useRef<DOMRect[]>([])
  const paletteRef = useRef<RuntimePalette>(DEFAULT_QUICK_PALETTE)
  const fromPaletteRef = useRef<RuntimePalette>(DEFAULT_QUICK_PALETTE)
  const targetPaletteRef = useRef<RuntimePalette>(DEFAULT_QUICK_PALETTE)
  const paletteProgressRef = useRef<number>(1)
  const dustRef = useRef<DustMote[]>([])
  const starsRef = useRef<StarNode[]>([])
  const cometRef = useRef<CometState>(createCometState())
  const overloadRef = useRef<CrystalOverloadState>(createCrystalOverloadState())
  const runtimeRef = useRef<BackgroundRuntimeState>(createBackgroundRuntimeState())
  const runesRef = useRef<RuneNode[]>([])
  const pulsesRef = useRef<DataPulse[]>([])
  const embersRef = useRef<EmberParticle[]>([])
  const hexLatticePathRef = useRef<Path2D | null>(null)
  const hexCentersRef = useRef<HexCenter[]>([])
  const hoveredTileElRef = useRef<HTMLElement | null>(null)
  const reducedMotionRef = useRef<boolean>(false)
  const fogSpritesRef = useRef<FogSpriteHolders | null>(null)
  const spriteBankRef = useRef<BackgroundSpriteBank | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    // Lifecycle-scoped offscreen sprite banks (freed immediately on unmount / HMR)
    fogSpritesRef.current = createFogSpriteHolders()
    spriteBankRef.current = createSpriteBank()
    runtimeRef.current = createBackgroundRuntimeState()
    cometRef.current = createCometState()
    overloadRef.current = createCrystalOverloadState()

    let animationFrameId: number | null = null
    let resizeTimer: ReturnType<typeof setTimeout> | null = null
    let scrollRafId: number | null = null
    let sparkCooldown = 0
    let isPaused = typeof document !== 'undefined' && document.hidden
    const isLoaderOccluding = () => {
      if (typeof window === 'undefined' || window.location.pathname !== '/') {
        return false
      }
      const phase = useSiteLoaderStore.getState().phase
      return phase !== 'settled'
    }
    if (isLoaderOccluding()) {
      canvas.style.opacity = '0'
      canvas.style.transition = 'opacity 450ms ease-out'
    } else {
      canvas.style.opacity = '1'
      canvas.style.transition = ''
    }
    let lastTime = performance.now()
    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let lastActivityTime = performance.now()
    const bumpActivity = () => {
      lastActivityTime = performance.now()
    }

    scrollRef.current.y = window.scrollY || 0
    scrollRef.current.smoothY = scrollRef.current.y

    const paintStaticBackdrop = () => {
      if (!ctx || !canvasRef.current) return
      ctx.clearRect(0, 0, Math.round(width * dpr), Math.round(height * dpr))
      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.fillStyle = paletteRef.current.isLight
        ? 'rgba(250, 250, 252, 0.35)'
        : paletteRef.current.voidBg
        ? `rgb(${paletteRef.current.voidBg.r}, ${paletteRef.current.voidBg.g}, ${paletteRef.current.voidBg.b})`
        : mixRef.current > 0.5
        ? '#06080e'
        : '#050409'
      ctx.fillRect(0, 0, width, height)
      ctx.restore()
    }

    const resumeLoop = () => {
      if (isPaused || isLoaderOccluding()) return
      if (animationFrameId === null) {
        lastTime = performance.now()
        animationFrameId = requestAnimationFrame(render)
      }
    }

    const stopLoop = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }
    }

    const resolveOrigin = (origin?: { x: number; y: number }): { x: number; y: number } => {
      if (origin && Number.isFinite(origin.x) && Number.isFinite(origin.y)) {
        return origin
      }
      const bounds = useNavigationStore.getState().bentoTilesBounds
      if (bounds) {
        const heroKey = Object.keys(bounds).find((k) => k.includes('hero') || k.includes('polyhedron'))
        const rect = heroKey ? bounds[heroKey] : undefined
        if (rect && rect.width > 0 && rect.height > 0) {
          return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 }
        }
      }
      return { x: width * 0.5, y: height * 0.45 }
    }

    const refreshNeighborRects = (activeEl: HTMLElement | null) => {
      if (!activeEl) {
        neighborRectsRef.current = []
        return
      }
      const bounds = useNavigationStore.getState().bentoTilesBounds
      const activeId = activeEl.getAttribute('data-bento-tile') || activeEl.id || ''
      if (bounds && Object.keys(bounds).length > 1) {
        const rects: DOMRect[] = []
        for (const [id, r] of Object.entries(bounds)) {
          if (id === activeId || r.width <= 0 || r.height <= 0) continue
          rects.push(createDOMRect(r.left, r.top, r.width, r.height))
        }
        neighborRectsRef.current = rects
        return
      }
      const nodes = document.querySelectorAll<HTMLElement>('[data-bento-tile]')
      const rects: DOMRect[] = []
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i]
        if (node === activeEl) continue
        const r = node.getBoundingClientRect()
        if (r.width > 0 && r.height > 0 && r.bottom > -40 && r.top < height + 40) {
          rects.push(r)
        }
      }
      neighborRectsRef.current = rects
    }

    const spawnEmpSideEffects = (x: number, y: number, isFull: boolean) => {
      if (reducedMotionRef.current) return
      if (isFull) {
        spawnRadialPulses(
          pulsesRef.current,
          hexCentersRef.current,
          x,
          y,
          4,
          arcaneConfig.density.hexRadius,
          arcaneConfig.density.maxPulses
        )
        if (!overloadRef.current.active && arcaneConfig.stretch.enableCrystalOverload) {
          triggerCrystalOverload(overloadRef.current, hexCentersRef.current, { x, y }, { width, height })
        }
      }
    }

    // 1. Initial palette and mode setup (decoupled from mix so same-mode theme swaps morph smoothly)
    const updatePaletteAndMode = (initial = false) => {
      const { palette, isDeep, isLight, theme } = samplePalette()
      themeRef.current = theme
      targetPaletteRef.current = palette
      targetMixRef.current = isDeep ? 1.0 : 0.0

      if (canvasRef.current) {
        canvasRef.current.style.mixBlendMode = isLight ? 'multiply' : 'normal'
      }

      if (initial) {
        paletteRef.current = { ...palette }
        fromPaletteRef.current = { ...palette }
        paletteProgressRef.current = 1
        mixRef.current = targetMixRef.current
      } else {
        fromPaletteRef.current = { ...paletteRef.current }
        paletteProgressRef.current = 0
      }
    }

    updatePaletteAndMode(true)

    // 2. MutationObserver for [data-mode] and [data-theme] on <html>
    const observer = new MutationObserver(() => {
      const enableFx = usePerformanceStore.getState().enableBackgroundFx
      if (!enableFx) {
        updatePaletteAndMode(true)
        paintStaticBackdrop()
      } else {
        bumpActivity()
        updatePaletteAndMode(false)
      }
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-mode', 'data-theme'],
    })

    // 3. Performance store subscription for background FX toggle
    const unsubPerformance = usePerformanceStore.subscribe((state, prevState) => {
      if (state.enableBackgroundFx !== prevState?.enableBackgroundFx) {
        if (state.enableBackgroundFx) {
          resumeLoop()
        } else {
          stopLoop()
          mixRef.current = targetMixRef.current
          paletteRef.current = targetPaletteRef.current
          paletteProgressRef.current = 1
          canvas.style.opacity = '1'
          paintStaticBackdrop()
        }
      }
    })

    // 4. Cross-system background event bus (Hexcore, Terminal, navigation)
    const handleBackgroundEvent = (event: BackgroundEvent) => {
      if (!usePerformanceStore.getState().enableBackgroundFx || reducedMotionRef.current) {
        return
      }
      bumpActivity()
      const rt = runtimeRef.current

      if (event.type === 'shockwave') {
        const wave = createShockwave(event.x, event.y, event.kind, {
          strength: event.strength,
          maxRadius: event.maxRadius,
          ringCount: event.ringCount,
        })
        pushShockwave(shockwavesRef.current, wave)
        if (event.kind === 'emp') {
          spawnEmpSideEffects(event.x, event.y, (event.strength ?? 1) >= 0.7)
        }
        return
      }

      if (event.type === 'pulse') {
        const o = resolveOrigin(event.origin)
        pushShockwave(shockwavesRef.current, createShockwave(o.x, o.y, 'pulse'))
        if (targetMixRef.current >= 0.5) {
          spawnEmpSideEffects(o.x, o.y, true)
        }
        return
      }

      if (event.type === 'shatter') {
        const o = resolveOrigin(event.origin)
        rt.shatterBurst = 1.0
        pushShockwave(shockwavesRef.current, createShockwave(o.x, o.y, 'shatter'))
        return
      }

      if (event.type === 'ignite') {
        rt.targetIgnite = event.active ? 1.0 : 0.0
        if (event.active) {
          const o = resolveOrigin(event.origin)
          pushShockwave(shockwavesRef.current, createShockwave(o.x, o.y, 'ignite'))
        }
        return
      }

      if (event.type === 'lockdown') {
        rt.targetLockdown = event.active ? 1.0 : 0.0
        if (event.active) {
          const o = resolveOrigin(event.origin)
          pushShockwave(shockwavesRef.current, createShockwave(o.x, o.y, 'lockdown'))
        }
        return
      }

      if (event.type === 'overload') {
        const o = resolveOrigin(event.origin)
        triggerCrystalOverload(overloadRef.current, hexCentersRef.current, o, { width, height })
        pushShockwave(shockwavesRef.current, createShockwave(o.x, o.y, 'overload'))
      }
    }

    const unsubEvents = subscribeBackgroundEvents(handleBackgroundEvent)

    // Sync with useIgniteStore so Terminal-initiated ignites trigger even if Hexcore is unmounted
    let prevIgnited = useIgniteStore.getState().isIgnited
    if (prevIgnited) {
      runtimeRef.current.targetIgnite = 1.0
      runtimeRef.current.igniteAmount = 1.0
    }
    const unsubIgnite = useIgniteStore.subscribe((state) => {
      if (state.isIgnited !== prevIgnited) {
        prevIgnited = state.isIgnited
        handleBackgroundEvent({ type: 'ignite', active: state.isIgnited })
      }
    })

    // Pause 15-pass background loop until InitialLoaderOverlay fully settles at 2.86s,
    // then compositor-fade opacity 0 -> 1 over 450ms above the pre-hydrated --bg-void surface.
    const unsubLoader = useSiteLoaderStore.subscribe((state, prevState) => {
      if (state.phase === prevState?.phase) return
      if (isLoaderOccluding()) {
        stopLoop()
        canvas.style.opacity = '0'
      } else {
        canvas.style.transition = 'opacity 450ms ease-out'
        canvas.style.opacity = '1'
        if (usePerformanceStore.getState().enableBackgroundFx && !isPaused) {
          bumpActivity()
          resumeLoop()
        }
      }
    })

    // 5. Media query bindings
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarseQuery = window.matchMedia('(pointer: coarse)')
    reducedMotionRef.current = motionQuery.matches
    pointerRef.current.isCoarse = coarseQuery.matches

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches
    }
    const onCoarseChange = (e: MediaQueryListEvent) => {
      pointerRef.current.isCoarse = e.matches
    }
    motionQuery.addEventListener('change', onMotionChange)
    coarseQuery.addEventListener('change', onCoarseChange)

    // 6. Viewport sizing and lattice geometry
    const handleResize = () => {
      if (!canvasRef.current) return
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)

      canvasRef.current.width = Math.round(width * dpr)
      canvasRef.current.height = Math.round(height * dpr)
      canvasRef.current.style.width = `${width}px`
      canvasRef.current.style.height = `${height}px`

      const { path, centers } = buildHexLattice(width, height, arcaneConfig.density.hexRadius)
      hexLatticePathRef.current = path
      hexCentersRef.current = centers

      pulsesRef.current = initDataPulses(
        arcaneConfig.density.maxPulses,
        centers,
        arcaneConfig.density.hexRadius
      )

      // Responsive dust motes
      const targetDustCount = getResponsiveDustCount(width, arcaneConfig.density.dustCount)
      if (dustRef.current.length > targetDustCount) {
        dustRef.current = dustRef.current.slice(0, targetDustCount)
      } else if (dustRef.current.length < targetDustCount) {
        const additional = initDustMotes(targetDustCount - dustRef.current.length, width, height)
        dustRef.current = [...dustRef.current, ...additional]
      }
      dustRef.current.forEach((mote) => {
        if (mote.x > width) mote.x = Math.random() * width
        if (mote.y > height) mote.y = Math.random() * height
      })

      // Responsive twinkling starfield
      const targetStarCount = getResponsiveStarCount(width)
      if (starsRef.current.length > targetStarCount) {
        starsRef.current = starsRef.current.slice(0, targetStarCount)
      } else if (starsRef.current.length < targetStarCount) {
        const extra = initStars(targetStarCount - starsRef.current.length, width, height)
        starsRef.current = [...starsRef.current, ...extra]
      }
      starsRef.current.forEach((s) => {
        if (s.x > width) s.x = Math.random() * width
        if (s.y > height) s.y = Math.random() * height
      })

      if (hoveredTileElRef.current?.isConnected) {
        refreshNeighborRects(hoveredTileElRef.current)
      }

      if (!usePerformanceStore.getState().enableBackgroundFx) {
        paintStaticBackdrop()
      }
    }

    dustRef.current = []
    starsRef.current = []
    handleResize()

    runesRef.current = initRunes(arcaneConfig.density.runeCount, width, height)
    embersRef.current = initTileEmbers(40)

    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        handleResize()
      }, 150)
    }
    window.addEventListener('resize', onResize)

    // 7. Delegated pointer & click shockwave events
    const cachedTileRectRef = { current: null as DOMRect | null }

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.targetX = e.clientX
      pointerRef.current.targetY = e.clientY
      pointerRef.current.active = true
      bumpActivity()

      const target = e.target as Element | null
      const tileEl = target?.closest?.('[data-bento-tile]') as HTMLElement | null
      const tileChanged = tileEl !== hoveredTileElRef.current
      hoveredTileElRef.current = tileEl
      if (tileEl) {
        if (tileChanged || !cachedTileRectRef.current) {
          tileRef.current.tileId = tileEl.getAttribute('data-bento-tile') || tileEl.id || null
          cachedTileRectRef.current = tileEl.getBoundingClientRect()
          refreshNeighborRects(tileEl)
        }
      } else {
        cachedTileRectRef.current = null
        if (tileChanged) {
          neighborRectsRef.current = []
        }
      }
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotionRef.current || !usePerformanceStore.getState().enableBackgroundFx) return
      const clickKind = classifyClickShockwaveTarget(e.target)
      if (clickKind === 'ignore') return

      bumpActivity()
      const isDeep = targetMixRef.current >= 0.5
      const kind = isDeep ? 'emp' : 'ripple'
      const isMini = clickKind === 'mini'
      const wave = createShockwave(e.clientX, e.clientY, kind, {
        strength: isMini ? 0.45 : 1.0,
        maxRadius: isMini ? 150 : 340,
        ringCount: isMini ? 1 : 2,
      })
      pushShockwave(shockwavesRef.current, wave)

      if (isDeep && !isMini) {
        spawnEmpSideEffects(e.clientX, e.clientY, true)
      }
    }
    window.addEventListener('pointerdown', onPointerDown, { passive: true })

    const refreshHoveredTileRect = () => {
      scrollRafId = null
      const tileEl = hoveredTileElRef.current
      if (tileEl?.isConnected) {
        cachedTileRectRef.current = tileEl.getBoundingClientRect()
        refreshNeighborRects(tileEl)
      } else {
        hoveredTileElRef.current = null
        cachedTileRectRef.current = null
        neighborRectsRef.current = []
      }
    }

    const onScroll = () => {
      scrollRef.current.y = window.scrollY || 0
      if (scrollRafId === null && hoveredTileElRef.current) {
        scrollRafId = requestAnimationFrame(refreshHoveredTileRect)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('resize', onScroll, { passive: true })

    const onPointerLeave = () => {
      pointerRef.current.active = false
      prevPointerRef.current.initialized = false
      hoveredTileElRef.current = null
      cachedTileRectRef.current = null
      neighborRectsRef.current = []
    }
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('blur', onPointerLeave)

    // 8. Visibility change (pause/resume rAF)
    const onVisibilityChange = () => {
      if (document.hidden) {
        isPaused = true
        stopLoop()
      } else {
        isPaused = false
        if (usePerformanceStore.getState().enableBackgroundFx) {
          resumeLoop()
        }
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    // Silky 24 FPS ambient idle (replaces choppy 8 FPS throttle) & full 60 FPS on interaction
    const IDLE_FRAME_INTERVAL = 42
    const IDLE_GRACE_MS = 1500

    // Reusable scratch buffer for cursor constellation anchors
    const constellationAnchors: ConstellationAnchor[] = []

    // 9. Render loop
    const render = (now: number) => {
      animationFrameId = null
      if (isPaused || isLoaderOccluding()) return

      const enableFx = usePerformanceStore.getState().enableBackgroundFx
      if (!enableFx) {
        paintStaticBackdrop()
        return
      }

      const rt = runtimeRef.current
      const scroll = scrollRef.current
      const sinceActivity = now - lastActivityTime
      const isIdleEligible =
        sinceActivity > IDLE_GRACE_MS &&
        tileRef.current.intensity <= 0.005 &&
        trailRef.current.length === 0 &&
        sparksRef.current.length === 0 &&
        shockwavesRef.current.length === 0 &&
        !overloadRef.current.active &&
        !cometRef.current.active &&
        paletteProgressRef.current >= 1 &&
        Math.abs(targetMixRef.current - mixRef.current) <= 0.002 &&
        Math.abs(scroll.y - scroll.smoothY) <= 0.5 &&
        rt.igniteAmount <= 0.01 &&
        rt.lockdownAmount <= 0.01

      if (isIdleEligible && now - lastTime < IDLE_FRAME_INTERVAL) {
        animationFrameId = requestAnimationFrame(render)
        return
      }

      const rawDt = (now - lastTime) / 1000
      const safeDt = Math.max(0.001, Math.min(rawDt, 0.1))
      lastTime = now

      timeRef.current += safeDt

      // Smooth scroll parallax state
      const prevSmoothY = scroll.smoothY
      scroll.smoothY += (scroll.y - scroll.smoothY) * (1 - Math.exp(-safeDt * 8))
      scroll.velocity = (scroll.smoothY - prevSmoothY) / safeDt

      // Mode morph easing (~700ms ease)
      const mixEase = 1 - Math.exp(-safeDt / 0.18)
      mixRef.current += (targetMixRef.current - mixRef.current) * mixEase
      if (Math.abs(targetMixRef.current - mixRef.current) < 0.0005) {
        mixRef.current = targetMixRef.current
      }

      // Decoupled palette morphing (smoothly animates theme swaps even inside the same mode!)
      if (paletteProgressRef.current < 1) {
        const morphSec = Math.max(0.1, arcaneConfig.speed.morphDurationMs / 1000)
        paletteProgressRef.current = Math.min(1, paletteProgressRef.current + safeDt / morphSec)
        if (paletteProgressRef.current >= 1) {
          paletteRef.current = targetPaletteRef.current
        } else {
          const eased = 1 - Math.pow(1 - paletteProgressRef.current, 3)
          paletteRef.current = lerpPalette(fromPaletteRef.current, targetPaletteRef.current, eased)
        }
      }

      // Smooth reactive Hexcore states
      const fxEase = 1 - Math.exp(-safeDt * 4.5)
      rt.igniteAmount += (rt.targetIgnite - rt.igniteAmount) * fxEase
      rt.lockdownAmount += (rt.targetLockdown - rt.lockdownAmount) * fxEase
      rt.shatterBurst = Math.max(0, rt.shatterBurst - safeDt * 1.4)
      rt.overloadFlash = overloadRef.current.active ? 1.0 : Math.max(0, rt.overloadFlash - safeDt * 2.2)

      const framePalette = applyReactiveTint(paletteRef.current, rt.lockdownAmount, rt.igniteAmount)

      // Pointer smoothing & velocity computation
      const pointer = pointerRef.current
      const prevPtr = prevPointerRef.current
      const vel = velocityRef.current

      if (pointer.active) {
        if (pointer.x === 0 && pointer.y === 0 && (pointer.targetX !== 0 || pointer.targetY !== 0)) {
          pointer.x = pointer.targetX
          pointer.y = pointer.targetY
        } else {
          const pFactor = 1 - Math.pow(Math.max(0, 1 - arcaneConfig.speed.cursorLerp), safeDt * 60)
          pointer.x += (pointer.targetX - pointer.x) * pFactor
          pointer.y += (pointer.targetY - pointer.y) * pFactor
        }

        if (prevPtr.initialized) {
          const instVx = (pointer.x - prevPtr.x) / safeDt
          const instVy = (pointer.y - prevPtr.y) / safeDt
          const vEase = 1 - Math.exp(-safeDt * 14)
          vel.vx += (instVx - vel.vx) * vEase
          vel.vy += (instVy - vel.vy) * vEase
          vel.speed = Math.hypot(vel.vx, vel.vy)
        } else {
          prevPtr.initialized = true
          vel.vx = 0
          vel.vy = 0
          vel.speed = 0
        }
        prevPtr.x = pointer.x
        prevPtr.y = pointer.y
      } else {
        vel.vx *= Math.exp(-safeDt * 6)
        vel.vy *= Math.exp(-safeDt * 6)
        vel.speed = Math.hypot(vel.vx, vel.vy)
      }

      // Spawn velocity-reactive sparks on fast pointer flicks
      sparkCooldown = Math.max(0, sparkCooldown - safeDt)
      if (
        pointer.active &&
        !pointer.isCoarse &&
        !reducedMotionRef.current &&
        vel.speed > SPARK_SPEED_THRESHOLD &&
        sparkCooldown <= 0
      ) {
        const sparks = sparksRef.current
        const spawnCount = vel.speed > 950 ? 2 : 1
        for (let s = 0; s < spawnCount; s++) {
          if (sparks.length >= MAX_SPARKS) sparks.shift()
          const spread = (Math.random() - 0.5) * 140
          const nx = vel.vx / (vel.speed || 1)
          const ny = vel.vy / (vel.speed || 1)
          const backSpeed = 35 + Math.random() * 85
          sparks.push({
            x: pointer.x + (Math.random() - 0.5) * 6,
            y: pointer.y + (Math.random() - 0.5) * 6,
            vx: -nx * backSpeed - ny * spread,
            vy: -ny * backSpeed + nx * spread,
            life: 0,
            maxLife: 0.38 + Math.random() * 0.36,
            size: 1.1 + Math.random() * 1.3,
            colorRole: Math.random() < 0.5 ? 'bright' : Math.random() < 0.65 ? 'accent' : 'secondary',
          })
        }
        sparkCooldown = 0.025
      }

      // Trail wisp update
      const trail = trailRef.current
      if (pointer.active && !pointer.isCoarse) {
        const lastPoint = trail[0]
        const distSq = lastPoint
          ? (pointer.x - lastPoint.x) ** 2 + (pointer.y - lastPoint.y) ** 2
          : 999
        if (distSq > 4) {
          trail.unshift({ x: pointer.x, y: pointer.y, alpha: 1.0 })
        }
      }

      const fadeSpeed = arcaneConfig.intensity.trailFadeSpeed * (safeDt * 60)
      for (let i = 0; i < trail.length; i++) {
        trail[i].alpha -= fadeSpeed
      }
      while (trail.length > 0 && trail[trail.length - 1].alpha <= 0.005) {
        trail.pop()
      }
      if (trail.length > 36) {
        trail.length = 36
      }

      // Tile rect & intensity easing (cached rect avoids getBoundingClientRect in rAF)
      const tile = tileRef.current
      const hoveredEl = hoveredTileElRef.current
      if (hoveredEl && hoveredEl.isConnected && cachedTileRectRef.current) {
        const currentRect = cachedTileRectRef.current
        tile.targetRect = currentRect
        tile.targetIntensity = 1.0
        tile.tileId = hoveredEl.getAttribute('data-bento-tile') || hoveredEl.id || null

        if (!tile.rect) {
          tile.rect = createDOMRect(currentRect.x, currentRect.y, currentRect.width, currentRect.height)
        } else {
          const rectEase = 1 - Math.exp(-safeDt / 0.12)
          tile.rect = createDOMRect(
            tile.rect.x + (currentRect.x - tile.rect.x) * rectEase,
            tile.rect.y + (currentRect.y - tile.rect.y) * rectEase,
            tile.rect.width + (currentRect.width - tile.rect.width) * rectEase,
            tile.rect.height + (currentRect.height - tile.rect.height) * rectEase
          )
        }
      } else {
        tile.targetIntensity = 0.0
        tile.targetRect = null
      }

      const intensityEase = 1 - Math.exp(-safeDt / 0.15)
      tile.intensity += (tile.targetIntensity - tile.intensity) * intensityEase
      if (tile.intensity <= 0.005 && tile.targetIntensity === 0) {
        tile.intensity = 0
        tile.rect = null
        tile.tileId = null
      }

      // Populate cursor constellation anchors (runes in Quick-Pitch, crystal hexes in Deep-Dive)
      constellationAnchors.length = 0
      if (pointer.active && !pointer.isCoarse && !reducedMotionRef.current) {
        if (mixRef.current < 0.5) {
          const runeParallax = scroll.smoothY * 0.1
          const runes = runesRef.current
          for (let i = 0; i < runes.length; i++) {
            const ry = ((runes[i].y - runeParallax) % height + height) % height
            constellationAnchors.push({ x: runes[i].x, y: ry })
          }
        } else {
          const hexParallax = Math.max(-42, Math.min(42, scroll.smoothY * 0.06))
          const centers = hexCentersRef.current
          for (let i = 0; i < centers.length; i++) {
            if (!centers[i].isCrystal) continue
            constellationAnchors.push({ x: centers[i].x, y: centers[i].y - hexParallax })
          }
        }
      }

      // Compose LayerContext
      const layerCtx: LayerContext = {
        ctx,
        width,
        height,
        dpr,
        time: timeRef.current,
        dt: safeDt,
        mix: mixRef.current,
        palette: framePalette,
        pointer: pointerRef.current,
        trail: trailRef.current,
        tile: tileRef.current,
        reducedMotion: reducedMotionRef.current,
        config: arcaneConfig,
        hexLatticePath: hexLatticePathRef.current,
        hexCenters: hexCentersRef.current,
        theme: themeRef.current,
        scroll,
        velocity: vel,
        shockwaves: shockwavesRef.current,
        sparks: sparksRef.current,
        neighborRects: neighborRectsRef.current,
        sprites: spriteBankRef.current,
        runtime: rt,
        fxState: {
          ignite: rt.igniteAmount,
          lockdown: rt.lockdownAmount,
          overload: rt.overloadFlash,
        },
      }

      // Execute full 15-pass Living Celestial Chamber pipeline
      ctx.save()
      ctx.scale(dpr, dpr)

      renderFog(layerCtx, fogSpritesRef.current!)
      renderAurora(layerCtx)
      renderStarsAndComets(layerCtx, starsRef.current, cometRef.current)
      renderSigil(layerCtx)
      renderLattice(layerCtx)
      renderCrystalOverload(layerCtx, overloadRef.current)
      renderPulses(layerCtx, pulsesRef.current)
      renderCircuit(layerCtx)
      renderSpellCircle(layerCtx)
      renderShockwaves(layerCtx, shockwavesRef.current)
      renderEmbers(layerCtx, embersRef.current)
      renderRunes(layerCtx, runesRef.current)
      renderDust(layerCtx, dustRef.current)
      renderTrail(layerCtx, constellationAnchors)
      renderScanline(layerCtx)

      ctx.restore()

      if (!isPaused) {
        animationFrameId = requestAnimationFrame(render)
      }
    }

    if (usePerformanceStore.getState().enableBackgroundFx) {
      resumeLoop()
    } else if (!isLoaderOccluding()) {
      paintStaticBackdrop()
    }

    // Complete lifecycle cleanup
    return () => {
      canvas.style.transition = ''
      canvas.style.opacity = '1'
      if (fogSpritesRef.current) {
        releaseFogSpriteHolders(fogSpritesRef.current)
        fogSpritesRef.current = null
      }
      if (spriteBankRef.current) {
        releaseSpriteBank(spriteBankRef.current)
        spriteBankRef.current = null
      }
      stopLoop()
      if (resizeTimer) {
        clearTimeout(resizeTimer)
      }
      if (scrollRafId !== null) {
        cancelAnimationFrame(scrollRafId)
        scrollRafId = null
      }
      unsubPerformance()
      unsubEvents()
      unsubIgnite()
      unsubLoader()
      observer.disconnect()
      motionQuery.removeEventListener('change', onMotionChange)
      coarseQuery.removeEventListener('change', onCoarseChange)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('blur', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [canvasRef])
}
