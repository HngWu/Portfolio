"use client"

import React, { useEffect, useState, useRef, useMemo, useCallback } from "react"
import { useSiteLoaderStore } from "@/store/useSiteLoaderStore"
import { useViewModeStore } from "@/store/useViewModeStore"
import { useThemeStore } from "@/store/useThemeStore"
import { resolveCanvasPalette } from "@/lib/theme-palette"
import type { ThemeDefaults } from "@/app/actions/theme-settings"
import { usePathname } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { ArrowRight } from "lucide-react"
import {
  initGyroscope,
  drawGyroscope,
  triggerImplosion,
  triggerPulse,
  toGyroPalette,
  type GyroscopeState,
  type GyroPalette,
} from "./gyroscope-engine"

const MILESTONE_THRESHOLDS = [25, 50, 75, 95] as const

export interface InitialLoaderOverlayProps {
  initialDefaults?: ThemeDefaults
}

export function InitialLoaderOverlay({ initialDefaults }: InitialLoaderOverlayProps = {}) {
  const pathname = usePathname()
  const progress = useSiteLoaderStore((s) => s.progress)
  const setProgress = useSiteLoaderStore((s) => s.setProgress)
  const isModelReady = useSiteLoaderStore((s) => s.isModelReady)
  const markModelReady = useSiteLoaderStore((s) => s.markModelReady)
  const forceComplete = useSiteLoaderStore((s) => s.forceComplete)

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

  // Immediately settle loader on subpages (e.g. /cv) so they render without delay
  useEffect(() => {
    if (pathname && pathname !== "/") {
      forceComplete()
    }
  }, [pathname, forceComplete])

  const [finishedSequence, setFinishedSequence] = useState(false)
  const isOverchargingRef = useRef(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stateRef = useRef<GyroscopeState | null>(null)
  const rafRef = useRef<number | null>(null)
  const paletteRef = useRef(gyroPalette)

  useEffect(() => {
    paletteRef.current = gyroPalette
  }, [gyroPalette])

  // 1. Canvas Lifecycle & rAF Loop (never resets during overcharge or interaction)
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
    }

    updateCanvasDimensions()
    stateRef.current = initGyroscope(window.innerWidth, window.innerHeight)

    const handleResize = () => {
      updateCanvasDimensions()
    }
    window.addEventListener("resize", handleResize)

    const loop = (now: number) => {
      if (!stateRef.current) return
      const currentProgress = useSiteLoaderStore.getState().progress
      const currentModelReady = useSiteLoaderStore.getState().isModelReady
      const overcharging = isOverchargingRef.current || currentProgress >= 95

      drawGyroscope(
        ctx,
        stateRef.current,
        currentProgress,
        currentModelReady,
        overcharging,
        now,
        window.innerWidth,
        window.innerHeight,
        paletteRef.current,
        reducedMotion
      )

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      motionQuery.removeEventListener("change", onMotionChange)
      window.removeEventListener("resize", handleResize)
    }
  }, [pathname])

  // 2. Auto-resolve 3D model loading on subpages or after fail-safe timeout
  useEffect(() => {
    if (pathname && pathname !== "/") {
      markModelReady()
      return
    }

    const fallbackTimer = setTimeout(() => {
      if (!useSiteLoaderStore.getState().isModelReady) {
        markModelReady()
      }
    }, 4500)

    return () => clearTimeout(fallbackTimer)
  }, [pathname, markModelReady])

  // 3. Smooth rAF-paced progress simulation (~1.35s natural ease-out curve to 92%)
  useEffect(() => {
    if (finishedSequence || (pathname && pathname !== "/")) return

    let rafId: number | null = null
    let startTime: number | null = null
    let lastReported = useSiteLoaderStore.getState().progress
    const DURATION_MS = 1350

    const tick = (now: number) => {
      if (startTime === null) startTime = now
      const t = Math.min(1, (now - startTime) / DURATION_MS)
      // Smooth ease-out cubic curve so progress glides quickly at first and settles organically
      const eased = 1 - Math.pow(1 - t, 3)
      const target = Math.min(92, Math.round(eased * 92))
      if (target > lastReported) {
        lastReported = target
        setProgress(target)
      }
      if (t < 1 && useSiteLoaderStore.getState().progress < 92) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [setProgress, finishedSequence, pathname])

  const phase = useSiteLoaderStore((s) => s.phase)
  const heroAnchorRect = useSiteLoaderStore((s) => s.heroAnchorRect)
  const startTransition = useSiteLoaderStore((s) => s.startTransition)
  const triggerIgnition = useSiteLoaderStore((s) => s.triggerIgnition)
  const completeTransition = useSiteLoaderStore((s) => s.completeTransition)

  // 4. Instant Skip Keyboard Shortcut (Space, Enter, Escape)
  useEffect(() => {
    if (phase !== "booting" || (pathname && pathname !== "/")) return

    const handleKeySkip = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter" || e.key === "Escape") {
        e.preventDefault()
        markModelReady()
        setProgress(100)
      }
    }

    window.addEventListener("keydown", handleKeySkip)
    return () => window.removeEventListener("keydown", handleKeySkip)
  }, [phase, pathname, markModelReady, setProgress])

  // 5. Singularity Implosion & Arcane Handoff Sequence
  useEffect(() => {
    if (finishedSequence) return

    if (isModelReady && progress >= 90) {
      isOverchargingRef.current = true
      const frame = requestAnimationFrame(() => setFinishedSequence(true))

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches

      const successSequence = async () => {
        setProgress(100)

        if (prefersReduced || (pathname && pathname !== "/")) {
          triggerIgnition()
          completeTransition()
          return
        }

        const w = window.innerWidth
        const h = window.innerHeight
        let targetX = w < 768 ? w * 0.5 : w * 0.28
        let targetY = w < 768 ? h * 0.42 : h * 0.36

        if (heroAnchorRect) {
          targetX = heroAnchorRect.x
          targetY = heroAnchorRect.y
        }

        if (stateRef.current) {
          triggerImplosion(stateRef.current, targetX, targetY)
        }
        startTransition()

        await new Promise((r) => setTimeout(r, 320))
        triggerIgnition()

        await new Promise((r) => setTimeout(r, 620))
        completeTransition()
      }

      successSequence()
      return () => cancelAnimationFrame(frame)
    }
  }, [
    isModelReady,
    progress,
    pathname,
    heroAnchorRect,
    setProgress,
    startTransition,
    triggerIgnition,
    completeTransition,
    finishedSequence,
  ])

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

  // Ref-based pointer handlers (zero re-renders on mouse move)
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
      const current = useSiteLoaderStore.getState().progress
      if (current < 92) {
        setProgress(Math.min(92, current + 4))
      }
    },
    [phase, setProgress]
  )

  if (phase === "settled" || (pathname && pathname !== "/")) return null

  return (
    <div
      className="fixed inset-0 z-[10002] font-mono select-none overflow-hidden pointer-events-none"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* 1. Backdrop Veil: Theme --bg-void with subtle low-intensity aurora wash */}
      <div
        data-loader-veil
        onPointerDown={handleCanvasCharge}
        className={cn(
          "absolute inset-0 z-0 transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
          phase === "booting" ? "opacity-100 pointer-events-auto cursor-pointer" : "opacity-0 pointer-events-none"
        )}
        style={{
          backgroundColor: `var(--bg-void, ${themePalette.voidBg})`,
          backgroundImage: `radial-gradient(ellipse 68% 58% at 50% 42%, rgba(${themePalette.accentRgb}, 0.055) 0%, rgba(${themePalette.secondaryRgb}, 0.025) 44%, transparent 78%)`,
        }}
      />

      {/* 2. Animated Theme Background + Interactive Gyroscope 2D Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none z-10"
        aria-hidden
      />

      {/* 3. Subtle Theme-Tinted Scanline Overlay */}
      <motion.div
        animate={{ opacity: phase === "booting" ? 0.1 : 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-[size:100%_2px,6px_100%] pointer-events-none z-10"
        style={{
          backgroundImage: `linear-gradient(rgba(${themePalette.voidBgRgb}, 0) 50%, rgba(${themePalette.accentDeepRgb}, 0.14) 50%), linear-gradient(90deg, rgba(${themePalette.accentRgb}, 0.012), rgba(${themePalette.accentBrightRgb}, 0.008))`,
        }}
      />

      {/* 4. Center Gyroscope Spacer */}
      <div className="w-64 h-64 sm:w-80 sm:h-80 pointer-events-none relative z-10 mx-auto my-auto" />

      {/* 5. Minimal Floating Progress Line (Zero decorative text) */}
      <AnimatePresence initial={false}>
        {phase === "booting" && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
            exit={{
              opacity: 0,
              y: -8,
              transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
            }}
            className="absolute inset-x-0 bottom-12 sm:bottom-16 z-20 w-full max-w-xs mx-auto px-6 pointer-events-none"
          >
            <div className="pointer-events-auto">
              {/* Hairline Progress Track */}
              <div className="h-[3px] w-full bg-white/[0.08] rounded-full overflow-hidden relative mb-3">
                <motion.div
                  className="h-full rounded-full relative overflow-hidden"
                  initial={{ width: "0%" }}
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.22 }}
                  style={{
                    background: `linear-gradient(90deg, ${themePalette.secondary}, ${themePalette.accent}, ${themePalette.accentBright})`,
                    boxShadow: `0 0 12px rgba(${themePalette.glowRgb}, 0.65)`,
                  }}
                >
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent)] bg-[length:200%_100%] animate-shimmer-pulse" />
                </motion.div>
              </div>

              {/* 4 Textless Milestone Pips */}
              <div className="grid grid-cols-4 gap-1.5 mb-2.5">
                {MILESTONE_THRESHOLDS.map((threshold) => {
                  const active = progress >= threshold
                  return (
                    <div
                      key={threshold}
                      className="h-[2px] rounded-full transition-all duration-500 ease-out"
                      style={{
                        backgroundColor: active
                          ? themePalette.accentBright
                          : "rgba(255, 255, 255, 0.1)",
                        boxShadow: active ? `0 0 8px rgba(${themePalette.glowRgb}, 0.5)` : "none",
                      }}
                    />
                  )
                })}
              </div>

              {/* Minimal Readout & Icon Skip Trigger */}
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span
                  className="tracking-[0.14em] tabular-nums opacity-85"
                  style={{ color: themePalette.accentBright }}
                >
                  {progress}%
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    markModelReady()
                    setProgress(100)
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
