import { create } from "zustand"
import { applyThemeToDocument } from "@/lib/apply-theme"
import { useThemeStore, type ThemeId, type ViewMode } from "@/store/useThemeStore"
import { useViewModeStore } from "@/store/useViewModeStore"

export type ModeTransitionDirection = "gold-to-blue" | "blue-to-gold"
export type ModeTransitionPhase = "idle" | "flipping"

const FLIP_DURATION_MS = 1100

interface ModeTransitionStore {
  phase: ModeTransitionPhase
  direction: ModeTransitionDirection | null
  fromMode: ViewMode | null
  toMode: ViewMode | null
  fromTheme: ThemeId | null
  toTheme: ThemeId | null
  startTransition: (targetMode: ViewMode) => void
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

export const useModeTransitionStore = create<ModeTransitionStore>((set) => ({
  phase: "idle",
  direction: null,
  fromMode: null,
  toMode: null,
  fromTheme: null,
  toTheme: null,

  startTransition: (targetMode) => {
    const currentMode = useViewModeStore.getState().mode
    if (currentMode === targetMode) return

    clearTransitionTimer()

    const themeStore = useThemeStore.getState()
    const fromTheme = themeStore.getThemeForMode(currentMode)
    const toTheme = themeStore.getThemeForMode(targetMode)
    applyThemeToDocument(toTheme, targetMode)
    useViewModeStore.getState().setMode(targetMode)

    if (prefersReducedMotion()) {
      set({
        phase: "idle",
        direction: null,
        fromMode: null,
        toMode: null,
        fromTheme: null,
        toTheme: null,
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
    })

    transitionTimer = setTimeout(() => {
      if (token !== transitionToken) return
      transitionTimer = null
      set({
        phase: "idle",
        direction: null,
        fromMode: null,
        toMode: null,
        fromTheme: null,
        toTheme: null,
      })
    }, FLIP_DURATION_MS)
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
    })
  },
}))
