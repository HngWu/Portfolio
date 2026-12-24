"use client"

import * as React from "react"
import { useModeTransitionStore } from "@/store/useModeTransitionStore"
import { usePerformanceStore } from "@/store/usePerformanceStore"
import { resolveThemePair } from "@/lib/theme-palette"
import {
  COLLAPSE_DURATION_MS,
  initCollapse,
  drawCollapse,
  type CollapseState,
} from "./core-collapse"

/**
 * Core Collapse overlay — full-screen 2D canvas that plays the Quick-Pitch ⇄
 * Deep-Dive mode toggle transition, morphing cleanly between the exact outgoing
 * and incoming theme palettes (supporting mixed-theme setups).
 */
export function ModeTransitionOverlay() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const rafRef = React.useRef<number | null>(null)
  const stateRef = React.useRef<CollapseState | null>(null)

  const phase = useModeTransitionStore((s) => s.phase)
  const direction = useModeTransitionStore((s) => s.direction)
  const fromMode = useModeTransitionStore((s) => s.fromMode)
  const toMode = useModeTransitionStore((s) => s.toMode)
  const fromTheme = useModeTransitionStore((s) => s.fromTheme)
  const toTheme = useModeTransitionStore((s) => s.toTheme)
  const originRect = useModeTransitionStore((s) => s.originRect)
  const commitTargetMode = useModeTransitionStore((s) => s.commitTargetMode)

  const metaRef = React.useRef({ direction, fromMode, toMode, fromTheme, toTheme, originRect })
  React.useEffect(() => {
    metaRef.current = { direction, fromMode, toMode, fromTheme, toTheme, originRect }
  }, [direction, fromMode, toMode, fromTheme, toTheme, originRect])

  const isTransitioning = phase === "flipping"

  React.useEffect(() => {
    if (!isTransitioning) return
    const {
      direction: dir,
      fromMode: fMode,
      toMode: tMode,
      fromTheme: fTheme,
      toTheme: tTheme,
      originRect: oRect,
    } = metaRef.current
    if (!dir) return

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (prefersReduced) {
      commitTargetMode()
      return
    }

    const canvas = canvasRef.current
    if (!canvas) {
      commitTargetMode()
      return
    }
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      commitTargetMode()
      return
    }

    const perf = usePerformanceStore.getState()
    const lowFx = !perf.enableBackgroundFx || perf.isLagging
    const dpr = lowFx ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const resolvedFromMode = fMode ?? (dir === "gold-to-blue" ? "quick" : "deep")
    const resolvedToMode = tMode ?? (dir === "gold-to-blue" ? "deep" : "quick")
    const pair = resolveThemePair(resolvedFromMode, resolvedToMode, {
      from: fTheme ?? "legacy",
      to: tTheme ?? "legacy",
    })

    const origin =
      oRect && Number.isFinite(oRect.left) && Number.isFinite(oRect.top)
        ? { x: oRect.left + oRect.width / 2, y: oRect.top + oRect.height / 2 }
        : undefined

    stateRef.current = initCollapse(dir, w, h, pair, origin, lowFx)

    const midpointMs = COLLAPSE_DURATION_MS * 0.48
    let committed = false

    const loop = (now: number) => {
      const state = stateRef.current
      if (!state) return

      const alive = drawCollapse(ctx, state, now, w, h)
      if (!committed && state.startTime !== null && now - state.startTime >= midpointMs) {
        committed = true
        commitTargetMode()
      }

      if (alive) {
        rafRef.current = requestAnimationFrame(loop)
      } else {
        if (!committed) {
          committed = true
          commitTargetMode()
        }
        rafRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(loop)

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      stateRef.current = null
    }
  }, [isTransitioning, commitTargetMode])

  React.useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const visible = phase === "flipping"

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10002,
        pointerEvents: "none",
        opacity: visible ? 1 : 0,
        transition: visible ? undefined : "opacity 160ms ease-out",
      }}
    />
  )
}
