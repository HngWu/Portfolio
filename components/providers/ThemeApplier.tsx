"use client"

import { useEffect } from "react"
import { getThemeDefaults } from "@/app/actions/theme-settings"
import { applyThemeToDocument } from "@/lib/apply-theme"
import { useThemeStore } from "@/store/useThemeStore"
import { useViewModeStore } from "@/store/useViewModeStore"

export function ThemeApplier() {
  const mode = useViewModeStore((state) => state.mode)
  const theme = useThemeStore((state) => state.getThemeForMode(mode))
  const setDefaultThemes = useThemeStore((state) => state.setDefaultThemes)

  useEffect(() => {
    let mounted = true
    getThemeDefaults().then((defaults) => {
      if (mounted) setDefaultThemes(defaults)
    }).catch(() => {
      // Keep the local fallback themes if public settings are temporarily unavailable.
    })
    return () => { mounted = false }
  }, [setDefaultThemes])

  useEffect(() => {
    applyThemeToDocument(theme, mode)
  }, [mode, theme])

  return null
}
