import { create } from "zustand"
import { applyThemeToDocument } from "@/lib/apply-theme"
import { useThemeStore, type ThemeId, type ViewMode } from "@/store/useThemeStore"
import { useViewModeStore } from "@/store/useViewModeStore"
import type { OriginRect } from "@/store/useNavigationStore"

export type ModeTransitionDirection = "gold-to-blue" | "blue-to-gold"
export type ModeTransitionPhase = "idle" | "flipping"

const FLIP_DURATION_MS = 900

interface ModeTransitionStore {
  phase: ModeTransitionPhase
  direction: ModeTransitionDirection | null
  fromMode: ViewMode | null
  toMode: ViewMode | null
  fromTheme: ThemeId | null
  toTheme: ThemeId | null
  originRect: OriginRect | null
  hasCommitted: boolean
  startTransition: (targetMode: ViewMode, originRect?: OriginRect | null) => void
  commitTargetMode: () => void
  reset: () => void
}

let transitionTimer: ReturnType<typeof setTimeout> | null = null
let transitionToken = 0

function clearTransitionTimer() {
  if (transitionTimer !== null) {
    clearTimeout(transitionTimer)
    transitionTimer = null
  }
  transitionToken += 1
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

export const useModeTransitionStore = create<ModeTransitionStore>((set, get) => ({
  phase: "idle",
  direction: null,
  fromMode: null,
  toMode: null,
  fromTheme: null,
  toTheme: null,
  originRect: null,
  hasCommitted: false,

  startTransition: (targetMode, originRect = null) => {
    const state = get()
    // If mid-transition and not yet committed, compare against the in-flight target
    const effectiveMode = state.phase === "flipping" && state.toMode ? state.toMode : useViewModeStore.getState().mode
    if (effectiveMode === targetMode) return

    clearTransitionTimer()

    // Ensure any previous in-flight target is resolved before starting the next hop
    if (state.phase === "flipping" && !state.hasCommitted && state.toMode && state.toTheme) {
      applyThemeToDocument(state.toTheme, state.toMode)
      useViewModeStore.getState().setMode(state.toMode)
    }

    const currentMode = useViewModeStore.getState().mode
    const themeStore = useThemeStore.getState()
    const fromTheme = themeStore.getThemeForMode(currentMode)
    const toTheme = themeStore.getThemeForMode(targetMode)

    if (prefersReducedMotion()) {
      applyThemeToDocument(toTheme, targetMode)
      useViewModeStore.getState().setMode(targetMode)
      set({
        phase: "idle",
        direction: null,
        fromMode: null,
        toMode: null,
        fromTheme: null,
        toTheme: null,
        originRect: null,
        hasCommitted: false,
      })
      return
    }

    const direction = currentMode === "quick" ? "gold-to-blue" : "blue-to-gold"
    const token = transitionToken
    set({
      phase: "flipping",
      direction,
      fromMode: currentMode,
      toMode: targetMode,
      fromTheme,
      toTheme,
      originRect,
      hasCommitted: false,
    })

    transitionTimer = setTimeout(() => {
      if (token !== transitionToken) return
      transitionTimer = null
      get().commitTargetMode()
      set({
        phase: "idle",
        direction: null,
        fromMode: null,
        toMode: null,
        fromTheme: null,
        toTheme: null,
        originRect: null,
        hasCommitted: false,
      })
    }, FLIP_DURATION_MS)
  },

  commitTargetMode: () => {
    const { hasCommitted, toMode, toTheme } = get()
    if (hasCommitted || !toMode || !toTheme) return
    applyThemeToDocument(toTheme, toMode)
    useViewModeStore.getState().setMode(toMode)
    set({ hasCommitted: true })
  },

  reset: () => {
    clearTransitionTimer()
    const currentMode = useViewModeStore.getState().mode
    const currentTheme = useThemeStore.getState().getThemeForMode(currentMode)
    applyThemeToDocument(currentTheme, currentMode)
    set({
      phase: "idle",
      direction: null,
      fromMode: null,
      toMode: null,
      fromTheme: null,
      toTheme: null,
      originRect: null,
      hasCommitted: false,
    })
  },
}))
