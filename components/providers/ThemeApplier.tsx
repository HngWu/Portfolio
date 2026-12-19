"use client"

import { useEffect, useRef } from "react"
import { getThemeDefaults, type ThemeDefaults } from "@/app/actions/theme-settings"
import { applyThemeToDocument } from "@/lib/apply-theme"
import { useThemeStore } from "@/store/useThemeStore"
import { useViewModeStore } from "@/store/useViewModeStore"

export interface ThemeApplierProps {
  initialDefaults?: ThemeDefaults
}

export function ThemeApplier({ initialDefaults }: ThemeApplierProps) {
  const mode = useViewModeStore((state) => state.mode)
  const theme = useThemeStore((state) => state.getThemeForMode(mode))
  const setDefaultThemes = useThemeStore((state) => state.setDefaultThemes)
  const seededRef = useRef(false)

  useEffect(() => {
    if (initialDefaults && !seededRef.current) {
      seededRef.current = true
      setDefaultThemes(initialDefaults)
      return
    }
    let mounted = true
    getThemeDefaults().then((defaults) => {
      if (mounted) setDefaultThemes(defaults)
    }).catch(() => {
      // Keep the local fallback themes if public settings are temporarily unavailable.
    })
    return () => { mounted = false }
  }, [initialDefaults, setDefaultThemes])

  useEffect(() => {
    applyThemeToDocument(theme, mode)
  }, [mode, theme])

  return null
}
