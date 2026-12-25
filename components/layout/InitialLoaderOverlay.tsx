"use client"

import React, { useEffect, useState, useRef, useMemo, useCallback } from "react"
import { useSiteLoaderStore } from "@/store/useSiteLoaderStore"
import { useViewModeStore } from "@/store/useViewModeStore"
import { useThemeStore } from "@/store/useThemeStore"
import { usePerformanceStore } from "@/store/usePerformanceStore"
import { emitBackgroundEvent } from "@/lib/background/events"
import { resolveCanvasPalette } from "@/lib/theme-palette"
import type { ThemeDefaults } from "@/app/actions/theme-settings"
import { usePathname } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { ArrowRight } from "lucide-react"
import {
  initGyroscope,
  drawGyroscope,
  resizeGyroscope,
  triggerImplosion,
  triggerPulse,
  disposeGyroscope,
  toGyroPalette,
  type GyroscopeState,
  type GyroPalette,
} from "./gyroscope-engine"

const MILESTONE_THRESHOLDS = [25, 50, 75, 95] as const
const STORE_MILESTONES = [25, 50, 75, 92] as const
const HANDOFF_FAILSAFE_MS = 1800

function measureHeroAnchor(
  w: number,
  h: number,
  fallback: { x: number; y: number } | null
): { x: number; y: number } {
  if (typeof document !== "undefined") {
    const el = document.querySelector<HTMLElement>("[data-hero-anchor]")
    if (el) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        }
      }
    }
  }
  if (fallback) {
    return fallback
  }
  return {
    x: w < 768 ? w * 0.5 : w * 0.28,
    y: w < 768 ? h * 0.42 : h * 0.36,
  }
}

export interface InitialLoaderOverlayProps {
  initialDefaults?: ThemeDefaults
}

export function InitialLoaderOverlay({ initialDefaults }: InitialLoaderOverlayProps = {}) {
  const pathname = usePathname()
  const isModelReady = useSiteLoaderStore((s) => s.isModelReady)
  const markModelReady = useSiteLoaderStore((s) => s.markModelReady)
  const setProgress = useSiteLoaderStore((s) => s.setProgress)
  const forceComplete = useSiteLoaderStore((s) => s.forceComplete)
  const phase = useSiteLoaderStore((s) => s.phase)
  const heroAnchorRect = useSiteLoaderStore((s) => s.heroAnchorRect)
  const startTransition = useSiteLoaderStore((s) => s.startTransition)
  const triggerIgnition = useSiteLoaderStore((s) => s.triggerIgnition)
  const completeTransition = useSiteLoaderStore((s) => s.completeTransition)

  const mode = useViewModeStore((s) => s.mode)
  const storedTheme = useThemeStore((s) => s.themeByMode[mode])
  const storeDefaultTheme = useThemeStore((s) => s.defaultThemeByMode[mode])
  const theme = storedTheme ?? initialDefaults?.[mode] ?? storeDefaultTheme

  const themePalette = useMemo(
    () => resolveCanvasPalette(theme, mode),
    [theme, mode]
  )
  const gyroPalette: GyroPalette = useMemo(
    () => toGyroPalette(themePalette),
    [themePalette]
  )

  const [finishedSequence, setFinishedSequence] = useState(false)
  const [readyForHandoff, setReadyForHandoff] = useState(false)

  const isOverchargingRef = useRef(false)
  const handoffStartedRef = useRef(false)
  const progressRef = useRef(0)
  const lastStoreMilestoneRef = useRef(0)
  const failsafeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const veilRef = useRef<HTMLDivElement | null>(null)
  const progressBarRef = useRef<HTMLDivElement | null>(null)
  const progressTextRef = useRef<HTMLSpanElement | null>(null)
  const milestonePipRefs = useRef<Array<HTMLDivElement | null>>([])
  const stateRef = useRef<GyroscopeState | null>(null)
  const rafRef = useRef<number | null>(null)
  const paletteRef = useRef(gyroPalette)
  const modeRef = useRef(mode)

  useEffect(() => {
    paletteRef.current = gyroPalette
  }, [gyroPalette])
  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  const clearFailsafe = useCallback(() => {
    if (failsafeTimerRef.current !== null) {
      clearTimeout(failsafeTimerRef.current)
      failsafeTimerRef.current = null
    }
  }, [])

  // Update bar scaleX, numeric readout, and milestone pips directly on DOM (zero React churn)
  const paintProgressDom = useCallback(
    (value: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(value)))
      progressRef.current = clamped

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${clamped / 100})`
      }
      if (progressTextRef.current) {
        progressTextRef.current.textContent = `${clamped}%`
      }

      const pal = paletteRef.current
      for (let i = 0; i < MILESTONE_THRESHOLDS.length; i++) {
        const pip = milestonePipRefs.current[i]
        if (!pip) continue
        const active = clamped >= MILESTONE_THRESHOLDS[i]
        pip.style.backgroundColor = active ? pal.accentBright : "rgba(255, 255, 255, 0.1)"
        pip.style.boxShadow = active ? `0 0 8px rgba(${pal.glowRgb}, 0.5)` : "none"
      }

      // Sync store strictly at milestones to avoid ~92 React re-renders
      for (let i = 0; i < STORE_MILESTONES.length; i++) {
        const m = STORE_MILESTONES[i]
        if (clamped >= m && lastStoreMilestoneRef.current < m) {
          lastStoreMilestoneRef.current = m
          setProgress(m)
        }
      }

      if (clamped >= 90) {
        setReadyForHandoff(true)
      }
    },
    [setProgress]
  )

  // Immediately settle loader on subpages so they render without delay
  useEffect(() => {
    if (pathname && pathname !== "/") {
      forceComplete()
    }
  }, [pathname, forceComplete])

  // 1. Canvas Lifecycle & Single-Shot rAF Loop
  useEffect(() => {
    if (pathname && pathname !== "/") return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    let reducedMotion = motionQuery.matches
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches
    }
    motionQuery.addEventListener("change", onMotionChange)

    const updateCanvasDimensions = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (stateRef.current) {
        resizeGyroscope(stateRef.current, w, h)
      }
    }

    updateCanvasDimensions()
    stateRef.current = initGyroscope(window.innerWidth, window.innerHeight)

    window.addEventListener("resize", updateCanvasDimensions)

    const callbacks = {
      onImpact: (tx: number, ty: number) => {
        // Hide solid veil synchronously AFTER frame 0 of evenodd opaque iris is painted
        if (veilRef.current) {
          veilRef.current.style.opacity = "0"
          veilRef.current.style.pointerEvents = "none"
        }
        triggerIgnition()
        emitBackgroundEvent({
          type: "shockwave",
          x: tx,
          y: ty,
          kind: modeRef.current === "deep" ? "emp" : "ignite",
          strength: 1.0,
          maxRadius: Math.max(window.innerWidth, window.innerHeight) * 0.65,
          ringCount: 2,
        })
      },
      onComplete: () => {
        clearFailsafe()
        completeTransition()
      },
    }

    const loop = (now: number) => {
      if (!stateRef.current) return
      const currentModelReady = useSiteLoaderStore.getState().isModelReady
      const overcharging = isOverchargingRef.current || progressRef.current >= 95

      const alive = drawGyroscope(
        ctx,
        stateRef.current,
        progressRef.current,
        currentModelReady,
        overcharging,
        now,
        window.innerWidth,
        window.innerHeight,
        paletteRef.current,
        reducedMotion,
        callbacks
      )

      if (alive) {
        rafRef.current = requestAnimationFrame(loop)
      } else {
        rafRef.current = null
      }
    }

    rafRef.current = requestAnimationFrame(loop)

    return () => {
      clearFailsafe()
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      if (stateRef.current) {
        disposeGyroscope(stateRef.current)
        stateRef.current = null
      }
      motionQuery.removeEventListener("change", onMotionChange)
      window.removeEventListener("resize", updateCanvasDimensions)
    }
  }, [pathname, triggerIgnition, completeTransition, clearFailsafe])

  // 2. Fast ready in Template Mode (!enable3DModel), plus 4.5s fail-safe for Live 3D stalls
  useEffect(() => {
    if (pathname && pathname !== "/") {
      markModelReady()
      return
    }

    const enable3D = usePerformanceStore.getState().enable3DModel
    const quickTemplateTimer = !enable3D
      ? setTimeout(() => {
          if (!useSiteLoaderStore.getState().isModelReady) {
            markModelReady()
          }
        }, 150)
      : null

    const fallbackTimer = setTimeout(() => {
      if (!useSiteLoaderStore.getState().isModelReady) {
        markModelReady()
      }
    }, 4500)

    return () => {
      if (quickTemplateTimer) clearTimeout(quickTemplateTimer)
      clearTimeout(fallbackTimer)
    }
  }, [pathname, markModelReady])

  // 3. Smooth rAF-paced progress simulation (~1.35s ease-out cubic to 92%)
  useEffect(() => {
    if (finishedSequence || (pathname && pathname !== "/")) return

    let rafId: number | null = null
    let startTime: number | null = null
    const DURATION_MS = 1350

    const tick = (now: number) => {
      if (startTime === null) startTime = now
      const t = Math.min(1, (now - startTime) / DURATION_MS)
      const eased = 1 - Math.pow(1 - t, 3)
      const target = Math.min(92, Math.round(eased * 92))
      if (target > progressRef.current) {
        paintProgressDom(target)
      }
      if (t < 1 && progressRef.current < 92) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [paintProgressDom, finishedSequence, pathname])

  const launchHandoff = useCallback(() => {
    if (handoffStartedRef.current) return
    handoffStartedRef.current = true
    isOverchargingRef.current = true
    setFinishedSequence(true)
    paintProgressDom(100)
    setProgress(100)

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (prefersReduced || (pathname && pathname !== "/")) {
      triggerIgnition()
      completeTransition()
      return
    }

    const w = window.innerWidth
    const h = window.innerHeight
    const target = measureHeroAnchor(
      w,
      h,
      heroAnchorRect ? { x: heroAnchorRect.x, y: heroAnchorRect.y } : null
    )

    if (stateRef.current) {
      triggerImplosion(stateRef.current, target.x, target.y, w, h)
    }
    startTransition()

    // Single safety failsafe if browser tab sleeps mid-handoff
    clearFailsafe()
    failsafeTimerRef.current = setTimeout(() => {
      if (veilRef.current) {
        veilRef.current.style.opacity = "0"
        veilRef.current.style.pointerEvents = "none"
      }
      triggerIgnition()
      completeTransition()
    }, HANDOFF_FAILSAFE_MS)
  }, [
    pathname,
    heroAnchorRect,
    paintProgressDom,
    setProgress,
    startTransition,
    triggerIgnition,
    completeTransition,
    clearFailsafe,
  ])

  // 4. Instant Skip Keyboard Shortcut (Space, Enter, Escape)
  useEffect(() => {
    if (phase !== "booting" || (pathname && pathname !== "/")) return

    const handleKeySkip = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter" || e.key === "Escape") {
        e.preventDefault()
        markModelReady()
        launchHandoff()
      }
    }

    window.addEventListener("keydown", handleKeySkip)
    return () => window.removeEventListener("keydown", handleKeySkip)
  }, [phase, pathname, markModelReady, launchHandoff])

  // 5. Trigger Singularity Conduit when both model and progress are ready
  useEffect(() => {
    if (finishedSequence || handoffStartedRef.current) return
    if (isModelReady && (readyForHandoff || progressRef.current >= 90)) {
      const frame = requestAnimationFrame(() => launchHandoff())
      return () => cancelAnimationFrame(frame)
    }
  }, [isModelReady, readyForHandoff, finishedSequence, launchHandoff])

  // 6. Prevent scrollbar issues during loading
  useEffect(() => {
    if (phase === "booting") {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [phase])

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!stateRef.current) return
    stateRef.current.pointer.x = e.clientX
    stateRef.current.pointer.y = e.clientY
    stateRef.current.pointer.active = true
  }, [])

  const handlePointerLeave = useCallback(() => {
    if (!stateRef.current) return
    stateRef.current.pointer.active = false
  }, [])

  const handleCanvasCharge = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (phase !== "booting") return
      if (stateRef.current) {
        triggerPulse(stateRef.current, e.clientX, e.clientY, paletteRef.current, true)
      }
      if (progressRef.current < 92) {
        paintProgressDom(Math.min(92, progressRef.current + 4))
      }
    },
    [phase, paintProgressDom]
  )

  if (phase === "settled" || (pathname && pathname !== "/")) return null

  return (
    <div
      className="fixed inset-0 z-[10002] font-mono select-none overflow-hidden pointer-events-none"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* 1. Solid Blocking Backdrop Veil: hidden synchronously on exact iris frame 0 */}
      <div
        ref={veilRef}
        data-loader-veil
        onPointerDown={handleCanvasCharge}
        className={cn(
          "absolute inset-0 z-0",
          phase === "booting"
            ? "opacity-100 pointer-events-auto cursor-pointer"
            : phase === "collapsing"
            ? "opacity-100 pointer-events-none"
            : "opacity-0 pointer-events-none"
        )}
        style={{
          backgroundColor: `var(--bg-void, ${themePalette.voidBg})`,
          backgroundImage: `radial-gradient(ellipse 68% 58% at 50% 42%, rgba(${themePalette.accentRgb}, 0.055) 0%, rgba(${themePalette.secondaryRgb}, 0.025) 44%, transparent 78%)`,
        }}
      />

      {/* 2. Zero-shadowBlur Gyroscope + Conduit Bolt + Iris Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none z-10"
        aria-hidden
      />

      {/* 3. Subtle Theme-Tinted Scanline Overlay */}
      <motion.div
        animate={{ opacity: phase === "booting" ? 0.1 : 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-[size:100%_2px,6px_100%] pointer-events-none z-10"
        style={{
          backgroundImage: `linear-gradient(rgba(${themePalette.voidBgRgb}, 0) 50%, rgba(${themePalette.accentDeepRgb}, 0.14) 50%), linear-gradient(90deg, rgba(${themePalette.accentRgb}, 0.012), rgba(${themePalette.accentBrightRgb}, 0.008))`,
        }}
      />

      {/* 4. Center Gyroscope Spacer */}
      <div className="w-64 h-64 sm:w-80 sm:h-80 pointer-events-none relative z-10 mx-auto my-auto" />

      {/* 5. Minimal Floating Progress Line (ref-driven scaleX, zero React churn) */}
      <AnimatePresence initial={false}>
        {phase === "booting" && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
            exit={{
              opacity: 0,
              y: -8,
              transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
            }}
            className="absolute inset-x-0 bottom-12 sm:bottom-16 z-20 w-full max-w-xs mx-auto px-6 pointer-events-none"
          >
            <div className="pointer-events-auto">
              <div className="h-[3px] w-full bg-white/[0.08] rounded-full overflow-hidden relative mb-3">
                <div
                  ref={progressBarRef}
                  data-loader-progress-bar
                  className="h-full w-full origin-left rounded-full relative overflow-hidden will-change-transform"
                  style={{
                    transform: "scaleX(0)",
                    background: `linear-gradient(90deg, ${themePalette.secondary}, ${themePalette.accent}, ${themePalette.accentBright})`,
                    boxShadow: `0 0 12px rgba(${themePalette.glowRgb}, 0.65)`,
                  }}
                >
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent)] bg-[length:200%_100%] animate-shimmer-pulse" />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 mb-2.5">
                {MILESTONE_THRESHOLDS.map((threshold, idx) => (
                  <div
                    key={threshold}
                    ref={(el) => {
                      milestonePipRefs.current[idx] = el
                    }}
                    className="h-[2px] rounded-full transition-[background-color,box-shadow] duration-300 ease-out"
                    style={{
                      backgroundColor: "rgba(255, 255, 255, 0.1)",
                      boxShadow: "none",
                    }}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono">
                <span
                  ref={progressTextRef}
                  className="tracking-[0.14em] tabular-nums opacity-85"
                  style={{ color: themePalette.accentBright }}
                >
                  0%
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    markModelReady()
                    launchHandoff()
                  }}
                  aria-label="Skip boot sequence"
                  className="inline-flex items-center gap-1 p-1.5 -m-1.5 rounded-full text-white/45 hover:text-white/90 hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
                >
                  <ArrowRight className="size-3.5" aria-hidden />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
