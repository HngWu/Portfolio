"use client"

import * as React from "react"
import { getConfig, updateConfig, type ConfigItem as ConfigItemType } from "@/app/actions/config"
import { GlassCard } from "@/components/ui/GlassCard"
import { DatabaseBadge } from "@/components/admin/DatabaseBadge"
import { Save, Wand2, Copy, Check, Settings2, CheckCircle2, AlertCircle, Loader2, RotateCcw } from "lucide-react"
import { useToastStore } from "@/store/useToastStore"
import { useDatabaseStore } from "@/store/useDatabaseStore"
import { LazyCodeMirror } from "@/components/admin/LazyCodeMirror"
import { json } from "@codemirror/lang-json"
import { vscodeDark } from "@uiw/codemirror-theme-vscode"
import { ThemeDefaultsPanel } from "@/components/admin/ThemeDefaultsPanel"

export default function ConfigPage() {
  const { addToast } = useToastStore()
  const dataVersion = useDatabaseStore((s) => s.dataVersion)
  const [config, setConfig] = React.useState<ConfigItemType[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    let isMounted = true
    async function load() {
      try {
        const data = await getConfig()
        if (isMounted) setConfig(data || [])
      } catch (e) {
        if (isMounted) {
          addToast("Failed to load config: " + (e as Error).message, "error")
        }
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    void load()
    return () => {
      isMounted = false
    }
  }, [addToast, dataVersion])

  const handleSave = async (key: string, value: string): Promise<boolean> => {
    let parsed: unknown
    try {
      parsed = JSON.parse(value)
    } catch {
      addToast(`Invalid JSON format in "${key}"`, "error")
      return false
    }

    try {
      await updateConfig(key, parsed)
      const data = await getConfig()
      setConfig(data || [])
      addToast(`Configuration for "${key}" saved successfully`, "success")
      return true
    } catch (err) {
      addToast(
        `Failed to save "${key}": ${err instanceof Error ? err.message : "Unknown error"}`,
        "error"
      )
      return false
    }
  }

  return (
    <div className="space-y-6 pb-36 animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <div className="flex items-center flex-wrap gap-2">
          <h1 className="text-2xl font-display text-white">Global Site Configuration</h1>
          <span className="text-xs font-mono text-white/40 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/5 tabular-nums">
            {config.length} Keys
          </span>
          <DatabaseBadge />
        </div>
        <p className="text-xs sm:text-sm text-white/50 mt-1">
          Fine-tune global theme palettes, identity meta, and application-wide settings.
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="size-8 border-2 border-lume-primary/20 border-t-lume-primary rounded-full animate-spin" />
          <span className="text-xs font-mono text-white/45">Loading configuration...</span>
        </div>
      ) : (
        <div className="grid gap-6">
          <ThemeDefaultsPanel />
          {config.map((item) => (
            <ConfigItemCard
              key={`${item.key}-${dataVersion}-${JSON.stringify(item.value)}`}
              item={item}
              onSave={handleSave}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ConfigItemCard({
  item,
  onSave,
}: {
  item: ConfigItemType
  onSave: (key: string, value: string) => Promise<boolean>
}) {
  const { addToast } = useToastStore()
  const serializedInitial = React.useMemo(
    () => JSON.stringify(item.value, null, 2),
    [item.value]
  )
  const [value, setValue] = React.useState(serializedInitial)
  const [isSaving, setIsSaving] = React.useState(false)
  const [hasCopied, setHasCopied] = React.useState(false)

  const isDirty = value !== serializedInitial

  const isValidJson = React.useMemo(() => {
    try {
      JSON.parse(value)
      return true
    } catch {
      return false
    }
  }, [value])

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(value)
      setValue(JSON.stringify(parsed, null, 2))
      addToast("JSON formatted cleanly", "success")
    } catch {
      addToast("Cannot format invalid JSON", "error")
    }
  }

  const handleReset = () => {
    setValue(serializedInitial)
    addToast(`Reverted "${item.key}" to saved value`, "info")
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setHasCopied(true)
      addToast("Copied config payload to clipboard", "info")
      setTimeout(() => setHasCopied(false), 2000)
    } catch {
      addToast("Failed to copy", "error")
    }
  }

  const handleSaveClick = async () => {
    setIsSaving(true)
    await onSave(item.key, value)
    setIsSaving(false)
  }

  return (
    <GlassCard interactive={false} className="p-6 sm:p-8 bg-white/[0.015] border-white/5 rounded-3xl" contentClassName="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
        <div className="flex items-center flex-wrap gap-2.5">
          <Settings2 className="size-4 text-lume-primary" aria-hidden="true" />
          <span className="text-sm font-mono font-bold text-white uppercase tracking-wider">
            {item.key}
          </span>
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
              isValidJson
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : "bg-red-500/10 text-red-400 border-red-500/20"
            }`}
          >
            {isValidJson ? (
              <CheckCircle2 className="size-2.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="size-2.5" aria-hidden="true" />
            )}
            <span>{isValidJson ? "Valid JSON" : "Syntax Error"}</span>
          </span>
          {isDirty && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-300">
              Unsaved
            </span>
          )}
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              aria-label={`Revert changes for ${item.key}`}
              className="flex items-center gap-1 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl text-xs font-mono transition-all border border-white/5 cursor-pointer"
              title="Revert unsaved edits"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span className="hidden sm:inline">Revert</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy JSON config for ${item.key}`}
            className="flex items-center gap-1 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl text-xs font-mono transition-all border border-white/5 cursor-pointer"
            title="Copy JSON"
          >
            {hasCopied ? (
              <Check className="size-3 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="size-3" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Copy</span>
          </button>

          <button
            type="button"
            onClick={handleFormat}
            aria-label={`Format JSON for ${item.key}`}
            className="flex items-center gap-1 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl text-xs font-mono transition-all border border-white/5 cursor-pointer"
            title="Format / Beautify"
          >
            <Wand2 className="size-3 text-blue-400" aria-hidden="true" />
            <span className="hidden sm:inline">Beautify</span>
          </button>

          <button
            type="button"
            disabled={isSaving || !isValidJson || !isDirty}
            onClick={handleSaveClick}
            aria-label={isSaving ? `Saving config for ${item.key}...` : `Save config for ${item.key}`}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-lume-primary text-black rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 disabled:opacity-45 uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-3.5" aria-hidden="true" />
            )}
            <span>{isSaving ? "Saving..." : "Save"}</span>
          </button>
        </div>
      </div>

      {/* CodeMirror JSON Editor */}
      <div>
        <div className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
          Configuration JSON Payload <span className="text-lume-primary">*</span>
        </div>
        <div className="border border-white/10 rounded-2xl overflow-hidden bg-black/60 focus-within:border-lume-primary/60 focus-within:ring-1 focus-within:ring-lume-primary/20 transition-all">
          <LazyCodeMirror
            value={value}
            height="180px"
            theme={vscodeDark}
            extensions={[json()]}
            onChange={(val) => setValue(val)}
          />
        </div>
        <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
          Structured configuration parameters and metadata values for runtime application state.
        </p>
      </div>
    </GlassCard>
  )
}
