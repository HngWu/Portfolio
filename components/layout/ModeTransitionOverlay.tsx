"use client"

import * as React from "react"
import { useModeTransitionStore } from "@/store/useModeTransitionStore"
import { resolveThemePair } from "@/lib/theme-palette"
import { initCollapse, drawCollapse, type CollapseState } from "./core-collapse"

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

  const metaRef = React.useRef({ direction, fromMode, toMode, fromTheme, toTheme })
  React.useEffect(() => {
    metaRef.current = { direction, fromMode, toMode, fromTheme, toTheme }
  }, [direction, fromMode, toMode, fromTheme, toTheme])

  const isTransitioning = phase === "flipping"

  React.useEffect(() => {
    if (!isTransitioning) return
    const {
      direction: dir,
      fromMode: fMode,
      toMode: tMode,
      fromTheme: fTheme,
      toTheme: tTheme,
    } = metaRef.current
    if (!dir) return

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (prefersReduced) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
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

    stateRef.current = initCollapse(dir, w, h, pair)

    const loop = (now: number) => {
      if (!stateRef.current) return
      const alive = drawCollapse(ctx, stateRef.current, now, w, h)
      if (alive) {
        rafRef.current = requestAnimationFrame(loop)
      } else {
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
  }, [isTransitioning])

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
        transition: visible ? undefined : "opacity 120ms ease-out",
      }}
    />
  )
}
