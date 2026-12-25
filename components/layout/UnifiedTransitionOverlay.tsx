"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { isPathMatch, normalizePath, useNavigationStore } from "@/store/useNavigationStore"
import { useViewModeStore } from "@/store/useViewModeStore"
import { useThemeStore } from "@/store/useThemeStore"
import { usePageTransitionsStore } from "@/store/usePageTransitionsStore"
import { usePerformanceStore } from "@/store/usePerformanceStore"
import { resolveCanvasPalette } from "@/lib/theme-palette"
import type { TransitionPreset, CurtainState } from "@/types/transitions"

import { singularityRenderer } from "./transitions/renderSingularity"
import { arcaneRenderer } from "./transitions/renderArcane"
import { blueprintRenderer } from "./transitions/renderBlueprint"
import { matrixRenderer } from "./transitions/renderMatrix"
import { cleanLiftRenderer } from "./transitions/renderCleanLift"
import { resolveOrigin, clamp01, type PresetRenderer, type TransitionDirection, type TransitionOrigin } from "./transitions/types"

/**
 * Resolves the live screen-space center of the home bento tile associated with a
 * completed return-to-home navigation so the reveal aperture opens out of it.
 */
function resolveReturnHomeOrigin(
  lastHomeTileId: string | null,
  returnSourcePath: string | null,
  w: number,
  h: number
): TransitionOrigin {
  if (typeof document !== "undefined") {
    const pickCenter = (el: Element | null): TransitionOrigin | null => {
      if (!el) return null
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0 && Number.isFinite(rect.left)) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        }
      }
      return null
    }

    if (lastHomeTileId) {
      const escaped =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(lastHomeTileId)
          : lastHomeTileId.replace(/"/g, '\\"')
      const tileCenter = pickCenter(document.querySelector(`[data-id="${escaped}"]`))
      if (tileCenter) return tileCenter
    }

    if (returnSourcePath) {
      const target = normalizePath(returnSourcePath)
      const tiles = Array.from(document.querySelectorAll("[data-id]"))
      for (const tile of tiles) {
        const link = tile.querySelector("a[href]")
        const href = link?.getAttribute("href")
        if (href && normalizePath(href) === target) {
          const center = pickCenter(tile)
          if (center) return center
        }
      }
      if (target === "/cv") {
        const heroCenter = pickCenter(document.querySelector("[data-hero-anchor]"))
        if (heroCenter) return heroCenter
      }
    }
  }

  return { x: w / 2, y: h / 2 }
}

/**
 * Maps the active transition preset to its dedicated high-performance canvas renderer.
 */
function getPresetRenderer(preset: TransitionPreset | null): PresetRenderer<unknown> {
  switch (preset) {
    case "singularity-bloom":
      return singularityRenderer as unknown as PresetRenderer<unknown>
    case "arcane-rune":
      return arcaneRenderer as unknown as PresetRenderer<unknown>
    case "blueprint-draft":
    case "blueprint-slide":
      return blueprintRenderer as unknown as PresetRenderer<unknown>
    case "matrix-pulse":
      return matrixRenderer as unknown as PresetRenderer<unknown>
    case "clean-lift":
      return cleanLiftRenderer as unknown as PresetRenderer<unknown>
    default:
      return singularityRenderer as unknown as PresetRenderer<unknown>
  }
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {}
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
  mq.addEventListener("change", callback)
  return () => mq.removeEventListener("change", callback)
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function getReducedMotionServerSnapshot() {
  return false
}

/**
 * UnifiedTransitionOverlay
 *
 * Universal 60FPS canvas transition overlay orchestrating seamless route transitions
 * between application views across five deterministic lifecycle phases:
 *   covering   → Canvas sweep expands outward from origin until page A is fully occluded
 *   holding    → Screen held occluded with active breathing animation while Next.js loads page B
 *   peak       → Route swap apex held for 50ms once isPageLoaded === true
 *   revealing  → Canvas unwinds / unmasks, revealing page B
 *   idle       → Zero render and zero rAF cost; store parameters reset
 */
export function UnifiedTransitionOverlay() {
  const router = useRouter()
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const rafRef = React.useRef<number | null>(null)
  const initialPathRef = React.useRef<string | null>(null)
  const hasPushedRef = React.useRef(false)

  // 1. Navigation Store connections
  const curtainState = useNavigationStore((s) => s.curtainState)
  const setCurtainState = useNavigationStore((s) => s.setCurtainState)
  const isPageLoaded = useNavigationStore((s) => s.isPageLoaded)
  const setPageLoaded = useNavigationStore((s) => s.setPageLoaded)
  const targetPath = useNavigationStore((s) => s.targetPath)
  const setTargetPath = useNavigationStore((s) => s.setTargetPath)
  const activePreset = useNavigationStore((s) => s.activePreset)
  const setActivePreset = useNavigationStore((s) => s.setActivePreset)
  const originRect = useNavigationStore((s) => s.originRect)
  const setOriginRect = useNavigationStore((s) => s.setOriginRect)
  const setOriginTileId = useNavigationStore((s) => s.setOriginTileId)
  const transitionDirection = useNavigationStore((s) => s.transitionDirection)
  const setTransitionDirection = useNavigationStore((s) => s.setTransitionDirection)
  const returnSourcePath = useNavigationStore((s) => s.returnSourcePath)
  const setReturnSourcePath = useNavigationStore((s) => s.setReturnSourcePath)
  const lastHomeTileId = useNavigationStore((s) => s.lastHomeTileId)

  // Mirror isPageLoaded to a ref for synchronous zero-latency consumption in the 60FPS renderLoop
  const isPageLoadedRef = React.useRef(isPageLoaded)
  React.useEffect(() => {
    isPageLoadedRef.current = isPageLoaded
  }, [isPageLoaded])

  // 2. View Mode, Theme & Pathname connections
  const mode = useViewModeStore((s) => s.mode)
  const theme = useThemeStore((s) => s.getThemeForMode(mode))
  const pathname = usePathname()

  // Mirror dynamic values into refs so route/theme updates never tear down an active rAF loop
  const modeRef = React.useRef(mode)
  const themeRef = React.useRef(theme)
  const pathnameRef = React.useRef(pathname)
  const targetPathRef = React.useRef(targetPath)
  const originRectRef = React.useRef(originRect)
  const activePresetRef = React.useRef(activePreset)
  const transitionDirectionRef = React.useRef<TransitionDirection>(transitionDirection)
  const returnSourcePathRef = React.useRef<string | null>(returnSourcePath)
  const lastHomeTileIdRef = React.useRef<string | null>(lastHomeTileId)
  const routerRef = React.useRef(router)

  React.useEffect(() => {
    modeRef.current = mode
  }, [mode])
  React.useEffect(() => {
    themeRef.current = theme
  }, [theme])
  React.useEffect(() => {
    pathnameRef.current = pathname
  }, [pathname])
  React.useEffect(() => {
    targetPathRef.current = targetPath
  }, [targetPath])
  React.useEffect(() => {
    originRectRef.current = originRect
  }, [originRect])
  React.useEffect(() => {
    activePresetRef.current = activePreset
  }, [activePreset])
  React.useEffect(() => {
    transitionDirectionRef.current = transitionDirection
  }, [transitionDirection])
  React.useEffect(() => {
    returnSourcePathRef.current = returnSourcePath
  }, [returnSourcePath])
  React.useEffect(() => {
    lastHomeTileIdRef.current = lastHomeTileId
  }, [lastHomeTileId])
  React.useEffect(() => {
    routerRef.current = router
  }, [router])

  const triggerPendingPush = React.useCallback(() => {
    if (hasPushedRef.current) return
    const dest = targetPathRef.current || useNavigationStore.getState().targetPath
    if (!dest) return
    hasPushedRef.current = true
    routerRef.current.push(dest)
  }, [])

  // Track initial path to reliably detect route changes when targetPath is not explicitly set
  React.useEffect(() => {
    if (curtainState === "covering") {
      if (initialPathRef.current === null) {
        initialPathRef.current = pathname
      }
    } else if (curtainState === "idle") {
      initialPathRef.current = null
    }
  }, [curtainState, pathname])

  // 3. Baseline auto-detection via usePathname():
  // when pathname matches targetPath, waits 2 rAF frames and calls setPageLoaded(true) if not already set.
  React.useEffect(() => {
    if (curtainState !== "covering" && curtainState !== "holding") return

    const isMatch = targetPath
      ? isPathMatch(targetPath, pathname)
      : initialPathRef.current !== null && pathname !== initialPathRef.current

    if (isMatch) {
      // Let /education self-report once Leaflet mounts (with its own 600ms failsafe)
      // so the curtain reveals the ready map instead of flashing the loading skeleton.
      if (normalizePath(pathname) === "/education") {
        return
      }

      let handle1: number | null = null
      let handle2: number | null = null

      handle1 = requestAnimationFrame(() => {
        handle2 = requestAnimationFrame(() => {
          if (!useNavigationStore.getState().isPageLoaded) {
            setPageLoaded(true)
          }
        })
      })

      return () => {
        if (handle1 !== null) cancelAnimationFrame(handle1)
        if (handle2 !== null) cancelAnimationFrame(handle2)
      }
    }
  }, [pathname, targetPath, curtainState, setPageLoaded])

  // 4. Safety Watchdog: 4000ms timer while in covering or holding to force setPageLoaded(true)
  // and transition to revealing so UI never freezes.
  const isCoveringOrHolding = curtainState === "covering" || curtainState === "holding"
  React.useEffect(() => {
    let timeoutId: number | null = null

    if (isCoveringOrHolding) {
      timeoutId = window.setTimeout(() => {
        triggerPendingPush()
        setPageLoaded(true)
        setCurtainState("revealing")
      }, 4000)
    }

    return () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId)
      }
    }
  }, [isCoveringOrHolding, triggerPendingPush, setPageLoaded, setCurtainState])

  // 5. Reduced motion accessibility check using useSyncExternalStore
  const prefersReduced = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  )

  // If reduced motion is active while curtain is not idle, immediately push & clean up store
  React.useEffect(() => {
    if (prefersReduced && curtainState !== "idle") {
      triggerPendingPush()
      setCurtainState("idle")
      setActivePreset(null)
      setPageLoaded(false)
      setTargetPath(null)
      setOriginRect(null)
      setOriginTileId(null)
      setTransitionDirection("forward")
      setReturnSourcePath(null)
    }
  }, [
    prefersReduced,
    curtainState,
    triggerPendingPush,
    setCurtainState,
    setActivePreset,
    setPageLoaded,
    setTargetPath,
    setOriginRect,
    setOriginTileId,
    setTransitionDirection,
    setReturnSourcePath,
  ])

  // Transition is active only when not idle and reduced motion is disabled
  const isTransitionActive = curtainState !== "idle" && !prefersReduced

  // 6. Popstate Event Listener: handle browser Back/Forward navigation during active transition
  React.useEffect(() => {
    if (!isTransitionActive) return
    const handlePopState = () => {
      hasPushedRef.current = true
      setPageLoaded(true)
      setCurtainState("revealing")
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [isTransitionActive, setPageLoaded, setCurtainState])

  // 7. 60FPS Canvas Animation Loop & Deterministic 5-Phase State Machine
  React.useEffect(() => {
    if (!isTransitionActive) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const perf = usePerformanceStore.getState()
    const lowFx = !perf.enableBackgroundFx || perf.isLagging
    const getDpr = () => (lowFx ? 1 : Math.min(window.devicePixelRatio || 1, 1.5))

    let dpr = getDpr()
    let w = window.innerWidth
    let h = window.innerHeight
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const handleResize = () => {
      dpr = getDpr()
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    window.addEventListener("resize", handleResize)

    hasPushedRef.current = false

    let renderer = getPresetRenderer(activePresetRef.current)
    let activeDirection: TransitionDirection = transitionDirectionRef.current
    const origin = resolveOrigin(originRectRef.current, w, h)
    let palette = resolveCanvasPalette(themeRef.current, modeRef.current)
    let state = renderer.initState(modeRef.current, w, h, origin, palette, activeDirection)

    let isDisposed = false
    const safeDispose = () => {
      if (!isDisposed && renderer.dispose) {
        isDisposed = true
        renderer.dispose(state)
      }
    }

    let currentPhase: CurtainState = useNavigationStore.getState().curtainState
    let phaseStartTime: number | null = null
    let lastTime: number | null = null
    let holdingStartTime: number | null = null
    let peakHoldStarted: number | null = null

    const renderLoop = (now: number) => {
      const dt = lastTime !== null && lastTime > 0 ? clamp01((now - lastTime) / 1000) : 0.016
      lastTime = now

      const storeState = useNavigationStore.getState().curtainState
      if (storeState === "idle") {
        return
      }

      // External sync: if store jumped to revealing (e.g. from watchdog or external call)
      if (storeState === "revealing" && currentPhase !== "revealing") {
        if (activeDirection === "reverse" && normalizePath(targetPathRef.current || "/") === "/") {
          const liveOrigin = resolveReturnHomeOrigin(
            lastHomeTileIdRef.current,
            returnSourcePathRef.current,
            w,
            h
          )
          renderer.updateOrigin?.(state, liveOrigin, w, h)
        }
        currentPhase = "revealing"
        phaseStartTime = now
      }

      // Rapid Click / Interrupted Transition Resynchronization:
      // if store re-entered covering from another phase, resynchronize clocks and state
      if (storeState === "covering" && currentPhase !== "covering") {
        safeDispose()
        isDisposed = false
        hasPushedRef.current = false
        renderer = getPresetRenderer(activePresetRef.current)
        activeDirection = transitionDirectionRef.current
        palette = resolveCanvasPalette(themeRef.current, modeRef.current)
        const nextOrigin = resolveOrigin(originRectRef.current, w, h)
        state = renderer.initState(modeRef.current, w, h, nextOrigin, palette, activeDirection)
        currentPhase = "covering"
        phaseStartTime = now
        holdingStartTime = null
        peakHoldStarted = null
      }

      if (phaseStartTime === null) {
        phaseStartTime = now
      }

      const activeMode = modeRef.current
      const isDeep = activeMode === "deep"
      const currentModeValue = isDeep ? "deep" : "quick"
      const defaultDuration = isDeep ? 260 : 300

      // Resolve duration from leaving subpage on reverse return, or destination on forward nav
      const ruleRoute =
        activeDirection === "reverse"
          ? returnSourcePathRef.current || pathnameRef.current
          : targetPathRef.current || pathnameRef.current
      const configuredDuration = usePageTransitionsStore
        .getState()
        .resolveTransition(ruleRoute, activeMode)?.durationMs
      const rawDuration =
        typeof configuredDuration === "number" && configuredDuration > 0
          ? configuredDuration
          : defaultDuration
      const coverDuration =
        activeDirection === "reverse"
          ? Math.min(420, Math.max(280, rawDuration))
          : rawDuration
      const revealDuration = coverDuration

      if (currentPhase === "covering") {
        canvas.style.opacity = "1"
        const elapsed = now - phaseStartTime
        const p = clamp01(elapsed / coverDuration)
        renderer.drawCover(ctx, state, p, w, h, currentModeValue, dt, activeDirection)

        if (elapsed >= coverDuration) {
          // Swap route only after the curtain fully occludes the leaving view
          triggerPendingPush()

          if (isPageLoadedRef.current || useNavigationStore.getState().isPageLoaded) {
            currentPhase = "peak"
            phaseStartTime = now
            peakHoldStarted = now
            setCurtainState("peak")
          } else {
            currentPhase = "holding"
            phaseStartTime = now
            holdingStartTime = now
            setCurtainState("holding")
          }
        }
      } else if (currentPhase === "holding") {
        canvas.style.opacity = "1"
        if (holdingStartTime === null) {
          holdingStartTime = now
        }
        const elapsed = now - holdingStartTime
        renderer.drawHolding(ctx, state, elapsed, w, h, currentModeValue, dt, activeDirection)

        if (isPageLoadedRef.current || useNavigationStore.getState().isPageLoaded) {
          currentPhase = "peak"
          phaseStartTime = now
          peakHoldStarted = now
          setCurtainState("peak")
        }
      } else if (currentPhase === "peak") {
        canvas.style.opacity = "1"
        if (peakHoldStarted === null) {
          peakHoldStarted = now
        }
        const elapsed = holdingStartTime !== null ? now - holdingStartTime : now - phaseStartTime
        renderer.drawHolding(ctx, state, elapsed, w, h, currentModeValue, dt, activeDirection)

        if (now - peakHoldStarted >= 50) {
          if (activeDirection === "reverse" && normalizePath(targetPathRef.current || "/") === "/") {
            const liveOrigin = resolveReturnHomeOrigin(
              lastHomeTileIdRef.current,
              returnSourcePathRef.current,
              w,
              h
            )
            renderer.updateOrigin?.(state, liveOrigin, w, h)
          }
          currentPhase = "revealing"
          phaseStartTime = now
          setCurtainState("revealing")
        }
      } else if (currentPhase === "revealing") {
        const elapsed = now - phaseStartTime
        const p = clamp01(elapsed / revealDuration)
        renderer.drawReveal(ctx, state, p, w, h, currentModeValue, dt, activeDirection)
        // Soft tail fade prevents any single-frame unmount flash on residual glows
        canvas.style.opacity = p > 0.86 ? String(clamp01((1 - p) / 0.14)) : "1"

        if (elapsed >= revealDuration) {
          canvas.style.opacity = "0"
          currentPhase = "idle"
          setCurtainState("idle")
          setActivePreset(null)
          setPageLoaded(false)
          setTargetPath(null)
          setOriginRect(null)
          setOriginTileId(null)
          setTransitionDirection("forward")
          setReturnSourcePath(null)
          safeDispose()
          return
        }
      }

      rafRef.current = requestAnimationFrame(renderLoop)
    }

    rafRef.current = requestAnimationFrame(renderLoop)

    return () => {
      window.removeEventListener("resize", handleResize)
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      safeDispose()
    }
  }, [
    isTransitionActive,
    triggerPendingPush,
    setCurtainState,
    setActivePreset,
    setPageLoaded,
    setTargetPath,
    setOriginRect,
    setOriginTileId,
    setTransitionDirection,
    setReturnSourcePath,
  ])

  // Accessibility check: if prefers-reduced-motion matches, returns null.
  // Visible only when curtainState !== "idle".
  if (prefersReduced || curtainState === "idle") {
    return null
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10003,
        pointerEvents: "none",
      }}
    />
  )
}
