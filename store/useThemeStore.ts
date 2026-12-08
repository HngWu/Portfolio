import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ViewMode = 'quick' | 'deep'
export type ThemeId = 'legacy' | 'emerald' | 'frozen'
export type ThemeSelections = Partial<Record<ViewMode, ThemeId>>

interface ThemeStore {
  themeByMode: ThemeSelections
  defaultThemeByMode: Record<ViewMode, ThemeId>
  setThemeForMode: (mode: ViewMode, theme: ThemeId) => void
  setDefaultThemes: (themes: Record<ViewMode, ThemeId>) => void
  getThemeForMode: (mode: ViewMode) => ThemeId
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set, get) => ({
      themeByMode: {},
      defaultThemeByMode: { quick: 'legacy', deep: 'legacy' },
      setThemeForMode: (mode, theme) => set((state) => ({
        themeByMode: { ...state.themeByMode, [mode]: theme },
      })),
      setDefaultThemes: (themes) => set({ defaultThemeByMode: themes }),
      getThemeForMode: (mode) => get().themeByMode[mode] ?? get().defaultThemeByMode[mode],
    }),
    {
      name: 'theme-storage',
      partialize: (state) => ({ themeByMode: state.themeByMode }),
    }
  )
)
