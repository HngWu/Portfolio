"use client"

import * as React from "react"
import { Check, Loader2, Palette } from "lucide-react"
import { getThemeDefaults, setThemeDefault, type ThemeDefaults } from "@/app/actions/theme-settings"
import type { ThemeId, ViewMode } from "@/store/useThemeStore"
import { useThemeStore } from "@/store/useThemeStore"
import { useToastStore } from "@/store/useToastStore"
import { useDatabaseStore } from "@/store/useDatabaseStore"

const OPTIONS: { id: ThemeId; name: string; detail: string }[] = [
  { id: "legacy", name: "Classic", detail: "Current Lume accent theme" },
  { id: "emerald", name: "Emerald & Gold", detail: "Forest green with champagne gold" },
  { id: "frozen", name: "Frozen Water", detail: "Evergreen with cyan and sapphire" },
]

const MODE_LABELS: Record<ViewMode, string> = { quick: "Quick Pitch", deep: "Deep Dive" }

export function ThemeDefaultsPanel() {
  const [defaults, setDefaults] = React.useState<ThemeDefaults>({ quick: "legacy", deep: "legacy" })
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState<ViewMode | null>(null)
  const setStoreDefaults = useThemeStore((state) => state.setDefaultThemes)
  const addToast = useToastStore((state) => state.addToast)
  const dataVersion = useDatabaseStore((state) => state.dataVersion)

  React.useEffect(() => {
    let active = true
    getThemeDefaults().then((value) => {
      if (!active) return
      setDefaults(value)
      setStoreDefaults(value)
    }).catch((error) => {
      if (active) addToast(`Failed to load theme defaults: ${(error as Error).message}`, "error")
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [addToast, setStoreDefaults, dataVersion])

  const saveDefault = async (mode: ViewMode, theme: ThemeId) => {
    const previous = defaults
    const next = { ...defaults, [mode]: theme }
    setDefaults(next)
    setSaving(mode)
    try {
      await setThemeDefault(mode, theme)
      setStoreDefaults(next)
      addToast(`${MODE_LABELS[mode]} default theme saved`, "success")
    } catch (error) {
      setDefaults(previous)
      addToast(`Could not save theme default: ${(error as Error).message}`, "error")
    } finally {
      setSaving(null)
    }
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
      <div className="mb-5 flex items-start gap-3 border-b border-white/10 pb-4">
        <span className="mt-0.5 flex size-9 items-center justify-center rounded-xl border border-mode-accent/25 bg-mode-accent/10 text-mode-accent-bright">
          <Palette className="size-4" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-white">Default themes by mode</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-white/50">
            Set the theme visitors see for each mode before they make their own selection.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-5 text-xs text-white/50"><Loader2 className="size-4 animate-spin" /> Loading saved defaults</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {(["quick", "deep"] as const).map((mode) => (
            <label key={mode} className="block rounded-2xl border border-white/10 bg-black/20 p-4">
              <span className="mb-2 block text-[10px] font-mono uppercase tracking-[0.18em] text-white/45">{MODE_LABELS[mode]}</span>
              <span className="flex items-center gap-2">
                <select
                  value={defaults[mode]}
                  disabled={saving !== null}
                  onChange={(event) => void saveDefault(mode, event.target.value as ThemeId)}
                  className="min-h-11 flex-1 rounded-xl border border-white/10 bg-[#111713] px-3 text-sm text-white outline-none transition-colors focus:border-mode-accent/60 disabled:opacity-60"
                >
                  {OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
                </select>
                {saving === mode ? <Loader2 className="size-4 animate-spin text-mode-accent-bright" /> : <Check className="size-4 text-mode-accent-bright" />}
              </span>
              <span className="mt-2 block text-[11px] text-white/40">
                {OPTIONS.find((option) => option.id === defaults[mode])?.detail}
              </span>
            </label>
          ))}
        </div>
      )}
    </section>
  )
}
