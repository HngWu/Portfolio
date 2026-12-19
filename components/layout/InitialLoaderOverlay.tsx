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
import {
  initGyroscope,
  drawGyroscope,
  triggerImplosion,
  triggerPulse,
  toGyroPalette,
  type GyroscopeState,
  type GyroPalette,
} from "./gyroscope-engine"

const MILESTONES = [
  { id: "01", threshold: 25, label: "ORRERY" },
  { id: "02", threshold: 50, label: "MATRIX" },
  { id: "03", threshold: 75, label: "HEXCORE" },
  { id: "04", threshold: 95, label: "LOCK" },
] as const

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
  const [hasInteracted, setHasInteracted] = useState(false)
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

  // 3. Smooth steady progress simulation (~1.4s total load pacing)
  useEffect(() => {
    if (finishedSequence || (pathname && pathname !== "/")) return

    const interval = setInterval(() => {
      const current = useSiteLoaderStore.getState().progress
      if (current >= 92) {
        clearInterval(interval)
        return
      }
      const increment = current < 35 ? 3 : current < 75 ? 2 : 1
      setProgress(Math.min(92, current + increment))
    }, 32)

    return () => clearInterval(interval)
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

        await new Promise((r) => setTimeout(r, 280))
        triggerIgnition()

        await new Promise((r) => setTimeout(r, 550))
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
      if (!hasInteracted) {
        setHasInteracted(true)
      }
      const current = useSiteLoaderStore.getState().progress
      if (current < 92) {
        setProgress(Math.min(92, current + 4))
      }
    },
    [phase, hasInteracted, setProgress]
  )

  const telemetryMessage =
    progress < 25
      ? "[01/04] CALIBRATING CELESTIAL ORRERY"
      : progress < 55
      ? "[02/04] SYNCHRONIZING NEURAL MATRIX"
      : progress < 85
      ? "[03/04] HEXCORE PYRAMID INDUCTION"
      : "[04/04] LOCKING SINGULARITY // READY"

  if (phase === "settled" || (pathname && pathname !== "/")) return null

  const isDeep = mode === "deep"
  const themeTag = `${themePalette.themeLabel.toUpperCase()} · ${isDeep ? "DEEP DIVE" : "QUICK PITCH"}`

  return (
    <div
      className="fixed inset-0 z-[10002] font-mono select-none overflow-hidden pointer-events-none"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* 1. Backdrop Veil: Theme --bg-void (obsidian in deep dive) with subtle low-intensity aurora wash */}
      <div
        data-loader-veil
        onPointerDown={handleCanvasCharge}
        className={cn(
          "absolute inset-0 z-0 transition-opacity duration-500 ease-out",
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
        animate={{ opacity: phase === "booting" ? 0.12 : 0 }}
        transition={{ duration: 0.35 }}
        className="absolute inset-0 bg-[size:100%_2px,6px_100%] pointer-events-none z-10"
        style={{
          backgroundImage: `linear-gradient(rgba(${themePalette.voidBgRgb}, 0) 50%, rgba(${themePalette.accentDeepRgb}, 0.16) 50%), linear-gradient(90deg, rgba(${themePalette.accentRgb}, 0.012), rgba(${themePalette.accentBrightRgb}, 0.008))`,
        }}
      />

      {/* 4. Top-left Active Theme & Mode Badge */}
      <AnimatePresence initial={false}>
        {phase === "booting" && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
            className="absolute top-5 left-5 sm:top-7 sm:left-7 z-20 pointer-events-none"
          >
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border backdrop-blur-md text-[10px] tracking-[0.16em] uppercase"
              style={{
                backgroundColor: themePalette.glassBg,
                borderColor: `rgba(${themePalette.accentRgb}, 0.32)`,
                color: themePalette.accentBright,
              }}
            >
              <span
                className="size-1.5 rounded-full animate-pulse"
                style={{ backgroundColor: themePalette.primary }}
              />
              <span>{themeTag}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. Center Gyroscope Spacer */}
      <div className="w-64 h-64 sm:w-80 sm:h-80 pointer-events-none relative z-10 mx-auto my-auto" />

      {/* 6. Kinetic Lume-Glass Telemetry HUD Deck (Theme-True Surface) */}
      <AnimatePresence initial={false}>
        {phase === "booting" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              y: -16,
              scale: 0.96,
              transition: { duration: 0.26, ease: "easeOut" },
            }}
            className="absolute inset-x-0 bottom-10 sm:bottom-14 z-20 w-full max-w-md mx-auto px-4 pointer-events-none"
          >
            {/* Subtle interactive hint above card */}
            <div
              className={cn(
                "text-center mb-2.5 text-[10px] tracking-[0.2em] uppercase transition-opacity duration-500",
                !hasInteracted && progress < 86 ? "opacity-65" : "opacity-0"
              )}
              style={{ color: themePalette.text }}
            >
              Tap anywhere to charge pulse
            </div>

            <div
              className="relative p-5 sm:p-6 rounded-2xl backdrop-blur-md border transition-colors duration-500 overflow-hidden pointer-events-auto"
              style={{
                backgroundColor: themePalette.glassBg,
                borderColor: `rgba(${themePalette.accentRgb}, 0.38)`,
                boxShadow: `0 20px 50px rgba(${themePalette.voidBgRgb}, 0.65), 0 0 36px rgba(${themePalette.glowRgb}, 0.22)`,
              }}
            >
              {/* Blueprint Grid Texture & Static Grain */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />
              <div className="absolute inset-0 bg-[url('/assets/noise.png')] bg-repeat opacity-[0.03] pointer-events-none" />

              {/* Corner Crosshair Accents */}
              <div
                className="absolute top-2.5 left-2.5 size-2 border-t border-l pointer-events-none"
                style={{ borderColor: `rgba(${themePalette.accentBrightRgb}, 0.55)` }}
              />
              <div
                className="absolute top-2.5 right-2.5 size-2 border-t border-r pointer-events-none"
                style={{ borderColor: `rgba(${themePalette.accentBrightRgb}, 0.55)` }}
              />
              <div
                className="absolute bottom-2.5 left-2.5 size-2 border-b border-l pointer-events-none"
                style={{ borderColor: `rgba(${themePalette.accentBrightRgb}, 0.55)` }}
              />
              <div
                className="absolute bottom-2.5 right-2.5 size-2 border-b border-r pointer-events-none"
                style={{ borderColor: `rgba(${themePalette.accentBrightRgb}, 0.55)` }}
              />

              {/* Top Specular Accent Beam */}
              <div
                className="absolute top-0 left-1/4 right-1/4 h-[1px] pointer-events-none transition-colors duration-500"
                style={{
                  background: `linear-gradient(90deg, transparent, ${themePalette.accentBright}, transparent)`,
                }}
              />

              {/* Telemetry Header */}
              <div className="flex items-center justify-between w-full mb-3 text-[11px] font-mono">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span
                      className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                      style={{ backgroundColor: themePalette.accentBright }}
                    />
                    <span
                      className="relative inline-flex rounded-full h-2 w-2"
                      style={{ backgroundColor: themePalette.accentBright }}
                    />
                  </span>
                  <span className="font-medium tracking-wider truncate" style={{ color: themePalette.text }}>
                    {telemetryMessage}
                  </span>
                </div>
                <span
                  className="font-bold tracking-widest shrink-0 ml-2 tabular-nums"
                  style={{ color: themePalette.accentBright }}
                >
                  {progress}%
                </span>
              </div>

              {/* Liquid Progress Track with Specular Shimmer */}
              <div className="h-2 w-full bg-white/[0.06] border border-white/10 rounded-full overflow-hidden relative shadow-inner mb-3">
                <motion.div
                  className="h-full rounded-full relative overflow-hidden"
                  initial={{ width: "0%" }}
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: "easeOut", duration: 0.15 }}
                  style={{
                    background: `linear-gradient(90deg, ${themePalette.secondary}, ${themePalette.accent}, ${themePalette.accentBright})`,
                    boxShadow: `0 0 16px rgba(${themePalette.glowRgb}, 0.7), inset 0 0 8px rgba(255, 255, 255, 0.35)`,
                  }}
                >
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent)] bg-[length:200%_100%] animate-shimmer-pulse" />
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#ffffff]" />
                </motion.div>
              </div>

              {/* 4 Synchronized Milestone Pips */}
              <div className="grid grid-cols-4 gap-1.5 mb-3">
                {MILESTONES.map((ms) => {
                  const active = progress >= ms.threshold
                  return (
                    <div
                      key={ms.id}
                      className="flex items-center justify-center gap-1 py-1 rounded-md border text-[8.5px] tracking-widest transition-all duration-300"
                      style={{
                        borderColor: active
                          ? `rgba(${themePalette.accentBrightRgb}, 0.55)`
                          : "rgba(255, 255, 255, 0.08)",
                        backgroundColor: active
                          ? `rgba(${themePalette.accentRgb}, 0.18)`
                          : "rgba(255, 255, 255, 0.02)",
                        color: active ? themePalette.accentBright : "rgba(255, 255, 255, 0.36)",
                        boxShadow: active ? `0 0 10px rgba(${themePalette.glowRgb}, 0.25)` : "none",
                      }}
                    >
                      <span>{ms.id}</span>
                      <span className="hidden xs:inline">{ms.label}</span>
                    </div>
                  )
                })}
              </div>

              {/* Secondary Sub-Telemetry Footnote & Interactive Skip Button */}
              <div className="flex items-center justify-between w-full text-[9px] uppercase tracking-widest text-white/50 font-mono">
                <span className="truncate">
                  {isDeep ? "HEXTECH CORE // BLUEPRINT MATRIX" : "ARCANE ENGINE // SOLAR MATRIX"}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    markModelReady()
                    setProgress(100)
                  }}
                  aria-label="Skip boot sequence"
                  className="shrink-0 ml-2 inline-flex items-center gap-1 px-2 py-1.5 -my-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                >
                  <span>SKIP</span>
                  <kbd className="px-1 py-0.5 rounded bg-white/10 border border-white/15 text-[8px] leading-none">
                    ESC
                  </kbd>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
