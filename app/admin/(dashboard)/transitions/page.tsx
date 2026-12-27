"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import {
  getPageTransitions,
  savePageTransitions,
  resetPageTransitionsToDefaults,
} from "@/app/actions/page-transitions"
import { GlassCard } from "@/components/ui/GlassCard"
import { DatabaseBadge } from "@/components/admin/DatabaseBadge"
import { useToastStore } from "@/store/useToastStore"
import { useConfirmStore } from "@/store/useConfirmStore"
import { useDatabaseStore } from "@/store/useDatabaseStore"
import { usePageTransitionsStore } from "@/store/usePageTransitionsStore"
import {
  ArrowLeftRight,
  Plus,
  Trash2,
  RotateCcw,
  Save,
  Sparkles,
  Zap,
  Clock,
  X,
  Loader2,
} from "lucide-react"
import type { PageTransitionRule, TransitionPreset } from "@/types/transitions"

const PRESETS: { id: TransitionPreset; name: string; description: string; tag: string }[] = [
  {
    id: "singularity-bloom",
    name: "Singularity Bloom",
    description:
      "Default: Derives from the start loading animation. Smooth center radial expand (Quick) or crisp aperture snap (Deep).",
    tag: "DEFAULT",
  },
  {
    id: "arcane-rune",
    name: "Arcane Rune",
    description:
      "Tailored for /experience. Warm parchment lift (Quick) or dimensional matrix snap (Deep).",
    tag: "ARCANE",
  },
  {
    id: "blueprint-draft",
    name: "Blueprint Schematic Drafter",
    description:
      "Tailored for /projects. Precision CAD drafting lines, wireframe vector sweeps, and high-speed laser scanline.",
    tag: "TECH",
  },
  {
    id: "blueprint-slide",
    name: "Blueprint Slide",
    description:
      "Tailored for /projects. Fluid lateral pan (Quick) or technical schematic vector slide (Deep).",
    tag: "TECH",
  },
  {
    id: "matrix-pulse",
    name: "Matrix Pulse",
    description:
      "Tailored for /skills & /transition-lab. Kinetic upward pop (Quick) or digital coordinate snap (Deep).",
    tag: "KINETIC",
  },
  {
    id: "clean-lift",
    name: "Clean Lift",
    description:
      "Tailored for /cv, /awards, /education. Subtle 8px vertical glide with zero visual clutter.",
    tag: "MINIMAL",
  },
]

function clampDuration(val: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback
  return Math.min(1000, Math.max(100, Math.round(val)))
}

const emptySubscribe = () => () => {}

export default function TransitionsAdminPage() {
  const { addToast } = useToastStore()
  const { confirm } = useConfirmStore()
  const dataVersion = useDatabaseStore((s) => s.dataVersion)
  const setStoreRules = usePageTransitionsStore((s) => s.setRules)

  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
  const [rules, setRules] = React.useState<PageTransitionRule[]>([])
  const [initialRulesJson, setInitialRulesJson] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)

  // Modal State for adding new route rule
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false)
  const [newRoute, setNewRoute] = React.useState("")
  const [newPreset, setNewPreset] = React.useState<TransitionPreset>("singularity-bloom")
  const [newQuickDuration, setNewQuickDuration] = React.useState(260)
  const [newDeepDuration, setNewDeepDuration] = React.useState(220)
  const modalRef = React.useRef<HTMLDivElement>(null)
  const routeInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    let isMounted = true
    async function load() {
      try {
        const data = await getPageTransitions()
        if (isMounted) {
          setRules(data)
          setInitialRulesJson(JSON.stringify(data))
        }
      } catch (e) {
        if (isMounted) {
          addToast("Failed to load transition rules: " + (e as Error).message, "error")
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

  React.useEffect(() => {
    if (!isAddModalOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const timer = window.setTimeout(() => routeInputRef.current?.focus(), 0)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        setIsAddModalOpen(false)
        return
      }
      if (e.key === "Tab" && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isAddModalOpen])

  const hasChanges = React.useMemo(
    () => initialRulesJson !== "" && JSON.stringify(rules) !== initialRulesJson,
    [rules, initialRulesJson]
  )

  const handleRuleChange = (
    id: string,
    field: keyof PageTransitionRule,
    value: unknown
  ) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    )
  }

  const handleDiscard = () => {
    if (!initialRulesJson) return
    try {
      setRules(JSON.parse(initialRulesJson) as PageTransitionRule[])
      addToast("Reverted unsaved transition rule changes", "info")
    } catch {
      // Ignore parse failure
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await savePageTransitions(rules)
      setInitialRulesJson(JSON.stringify(rules))
      setStoreRules(rules)
      addToast("Page transition rules saved successfully", "success")
    } catch (e) {
      addToast("Failed to save rules: " + (e as Error).message, "error")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteRule = async (id: string, route: string) => {
    if (id === "default" || route === "*") {
      addToast("Cannot delete the default fallback rule", "warning")
      return
    }

    const shouldDelete = await confirm({
      title: "Remove Transition Rule",
      message: `Are you sure you want to remove the transition rule for route "${route}"? This route will fall back to the default Singularity Bloom transition.`,
      confirmText: "Remove Rule",
      cancelText: "Keep Rule",
      isDestructive: true,
    })

    if (shouldDelete) {
      setRules((prev) => prev.filter((r) => r.id !== id))
      addToast(`Removed rule for "${route}". Remember to save changes.`, "info")
    }
  }

  const handleResetDefaults = async () => {
    const shouldReset = await confirm({
      title: "Reset to Factory Defaults",
      message:
        "This will overwrite all customized page transition rules with the recommended project presets. Proceed?",
      confirmText: "Reset Defaults",
      cancelText: "Cancel",
      isDestructive: false,
    })

    if (!shouldReset) return

    setIsSaving(true)
    try {
      await resetPageTransitionsToDefaults()
      const refreshed = await getPageTransitions()
      setRules(refreshed)
      setInitialRulesJson(JSON.stringify(refreshed))
      setStoreRules(refreshed)
      addToast("Page transitions reset to recommended defaults", "success")
    } catch (e) {
      addToast("Failed to reset: " + (e as Error).message, "error")
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault()
    const raw = newRoute.trim()
    if (!raw) {
      addToast("Please enter a route pattern (e.g. /about).", "error")
      return
    }

    const cleanRoute = !raw.startsWith("/") && raw !== "*" ? "/" + raw : raw

    if (rules.some((r) => r.route === cleanRoute)) {
      addToast(`A transition rule for route "${cleanRoute}" already exists`, "warning")
      return
    }

    const newRule: PageTransitionRule = {
      id: "rule-" + Date.now().toString(36),
      route: cleanRoute,
      preset: newPreset,
      quickDurationMs: clampDuration(newQuickDuration, 260),
      deepDurationMs: clampDuration(newDeepDuration, 220),
      quickEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
      deepEasing: "cubic-bezier(0.16, 1, 0.3, 1)",
      enabled: true,
    }

    setRules((prev) => [...prev, newRule])
    setIsAddModalOpen(false)
    setNewRoute("")
    addToast(`Added rule for "${cleanRoute}". Click "Save Changes" to publish.`, "success")
  }

  return (
    <div className="space-y-6 pb-36 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div className="flex items-start sm:items-center gap-3">
          <div className="size-9 rounded-xl bg-lume-primary/10 border border-lume-primary/30 flex items-center justify-center text-lume-primary shadow-[0_0_15px_color-mix(in_srgb,var(--lume-primary)_20%,transparent)] shrink-0">
            <ArrowLeftRight className="size-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <h1 className="text-xl sm:text-2xl font-display text-white">
                Native Page Transitions
              </h1>
              <DatabaseBadge />
            </div>
            <p className="text-xs text-white/50 mt-0.5">
              Orchestrate route transition presets across site pages with separate Quick and Deep durations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-xs font-mono transition-all border border-white/10 active:scale-95 cursor-pointer disabled:opacity-50"
            title="Restore original project defaults"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-mono transition-all border border-white/20 active:scale-95 cursor-pointer shadow-sm"
          >
            <Plus className="size-3.5 text-lume-primary" aria-hidden="true" />
            <span>Add Route</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !hasChanges}
            className="flex items-center gap-1.5 px-4 py-2 bg-lume-primary text-black rounded-xl text-xs font-bold font-mono transition-all shadow-[0_0_20px_color-mix(in_srgb,var(--lume-primary)_25%,transparent)] active:scale-95 disabled:opacity-40 disabled:pointer-events-none uppercase tracking-wider cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-3.5" aria-hidden="true" />
            )}
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Unsaved changes banner */}
      {hasChanges && (
        <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>You have unsaved changes to your page transition rules.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscard}
              disabled={isSaving}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/80 font-mono rounded-lg text-xs transition-colors cursor-pointer"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-3 py-1.5 bg-amber-400 text-black font-bold font-mono rounded-lg text-xs hover:bg-amber-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              Save Now
            </button>
          </div>
        </div>
      )}

      {/* Preset Reference Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PRESETS.map((p) => (
          <GlassCard
            key={p.id}
            interactive={false}
            className="p-4 border-white/5 bg-white/[0.015] rounded-2xl"
            contentClassName="justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[9px] font-mono font-bold tracking-widest text-lume-primary uppercase px-1.5 py-0.5 rounded bg-lume-primary/10 border border-lume-primary/20">
                  {p.tag}
                </span>
              </div>
              <h4 className="text-xs font-semibold text-white mb-1">{p.name}</h4>
              <p className="text-[11px] text-white/50 leading-relaxed">{p.description}</p>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Rules List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="size-8 border-2 border-lume-primary/20 border-t-lume-primary rounded-full animate-spin" />
          <span className="text-xs font-mono text-white/45">Loading transition rules...</span>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs font-mono text-white/40 uppercase tracking-wider px-1">
            <span className="tabular-nums">Configured Route Rules ({rules.length})</span>
            <span>Target Range: 100–1000ms</span>
          </div>

          <div className="grid gap-4">
            {rules.map((rule) => {
              const isDefault = rule.route === "*"
              return (
                <GlassCard
                  key={rule.id}
                  interactive={false}
                  className={`p-5 sm:p-6 border transition-all duration-200 rounded-3xl ${
                    rule.enabled
                      ? "bg-white/[0.02] border-white/10 hover:border-white/20"
                      : "bg-white/[0.005] border-white/5 opacity-60"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    {/* Route Pattern & Preset Info */}
                    <div className="space-y-2.5 min-w-[240px]">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="text-sm font-mono font-bold text-white px-2.5 py-1 rounded-xl bg-white/5 border border-white/10">
                          {rule.route}
                        </span>
                        {isDefault && (
                          <span className="text-[10px] font-mono text-lume-primary font-bold px-2 py-0.5 rounded bg-lume-primary/15 border border-lume-primary/30">
                            GLOBAL FALLBACK
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                            rule.enabled
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : "bg-white/5 text-white/40 border-white/10"
                          }`}
                        >
                          {rule.enabled ? "Active" : "Disabled"}
                        </span>
                      </div>

                      {/* Preset Selection Dropdown */}
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`preset-${rule.id}`}
                          className="text-[10px] font-mono uppercase text-white/45"
                        >
                          Preset:
                        </label>
                        <select
                          id={`preset-${rule.id}`}
                          value={rule.preset}
                          onChange={(e) => handleRuleChange(rule.id, "preset", e.target.value)}
                          className="bg-black/60 border border-white/10 text-xs font-mono text-white rounded-xl px-2.5 py-1.5 focus:border-lume-primary focus:outline-none transition-colors cursor-pointer"
                        >
                          {PRESETS.map((p) => (
                            <option key={p.id} value={p.id} className="bg-[#121212] text-white">
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Mode Durations Sliders */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-6 flex-1 max-w-xl">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-amber-300/85 flex items-center gap-1">
                            <Clock className="size-3" aria-hidden="true" /> Quick Mode
                          </span>
                          <span className="text-white font-bold tabular-nums">
                            {rule.quickDurationMs}ms
                          </span>
                        </div>
                        <input
                          aria-label={`Quick mode duration for ${rule.route}`}
                          type="range"
                          min={100}
                          max={1000}
                          step={10}
                          value={rule.quickDurationMs}
                          onChange={(e) =>
                            handleRuleChange(rule.id, "quickDurationMs", Number(e.target.value))
                          }
                          className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-400"
                        />
                        <div className="flex justify-between text-[9px] font-mono text-white/30">
                          <span>100ms</span>
                          <span>1000ms</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-cyan-300/85 flex items-center gap-1">
                            <Zap className="size-3" aria-hidden="true" /> Deep Mode
                          </span>
                          <span className="text-white font-bold tabular-nums">
                            {rule.deepDurationMs}ms
                          </span>
                        </div>
                        <input
                          aria-label={`Deep mode duration for ${rule.route}`}
                          type="range"
                          min={100}
                          max={1000}
                          step={10}
                          value={rule.deepDurationMs}
                          onChange={(e) =>
                            handleRuleChange(rule.id, "deepDurationMs", Number(e.target.value))
                          }
                          className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                        />
                        <div className="flex justify-between text-[9px] font-mono text-white/30">
                          <span>100ms</span>
                          <span>1000ms</span>
                        </div>
                      </div>
                    </div>

                    {/* Toggles & Delete Controls */}
                    <div className="flex items-center justify-end gap-2.5 shrink-0 pt-3 lg:pt-0 border-t border-white/5 lg:border-t-0">
                      <button
                        type="button"
                        onClick={() => handleRuleChange(rule.id, "enabled", !rule.enabled)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all border cursor-pointer ${
                          rule.enabled
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                            : "bg-white/5 border-white/10 text-white/45 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {rule.enabled ? "Enabled" : "Disabled"}
                      </button>

                      {!isDefault && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rule.id, rule.route)}
                          aria-label={`Delete rule for ${rule.route}`}
                          className="p-2 text-white/35 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all border border-transparent hover:border-red-500/20 cursor-pointer"
                          title={`Delete rule for ${rule.route}`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </GlassCard>
              )
            })}
          </div>
        </div>
      )}

      {/* Add Route Rule Modal Dialog (portaled to document.body) */}
      {mounted &&
        isAddModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-transition-modal-title"
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-in fade-in duration-150"
          >
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-md"
              onClick={() => setIsAddModalOpen(false)}
              aria-hidden="true"
            />
            <div
              ref={modalRef}
              className="relative z-10 w-full max-w-lg bg-[#0d0f0e] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)] animate-in zoom-in-95 duration-150"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <Plus className="size-4 text-lume-primary" aria-hidden="true" />
                  <h3
                    id="add-transition-modal-title"
                    className="text-base font-bold text-white font-mono uppercase tracking-wider"
                  >
                    Add Page Transition Rule
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  aria-label="Close add transition rule dialog"
                  className="p-1.5 text-white/40 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleAddRule} className="space-y-4">
                <div>
                  <label
                    htmlFor="new-transition-route"
                    className="block text-xs font-mono text-white/65 mb-1.5 uppercase"
                  >
                    Target Route Pattern <span className="text-lume-primary">*</span>
                  </label>
                  <input
                    ref={routeInputRef}
                    id="new-transition-route"
                    type="text"
                    required
                    placeholder="/blog, /contact, or /custom-page"
                    value={newRoute}
                    onChange={(e) => setNewRoute(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs font-mono text-white focus:border-lume-primary focus:outline-none focus:ring-2 focus:ring-lume-primary/20"
                  />
                  <p className="text-[10px] text-white/40 mt-1">
                    Prefix patterns are supported. For example, <code>/projects</code> automatically covers{" "}
                    <code>/projects/*</code>.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="new-transition-preset"
                    className="block text-xs font-mono text-white/65 mb-1.5 uppercase"
                  >
                    Transition Preset <span className="text-lume-primary">*</span>
                  </label>
                  <select
                    id="new-transition-preset"
                    value={newPreset}
                    onChange={(e) => {
                      const preset = e.target.value as TransitionPreset
                      setNewPreset(preset)
                      if (preset === "arcane-rune") {
                        setNewQuickDuration(700)
                        setNewDeepDuration(650)
                      } else if (preset === "singularity-bloom") {
                        setNewQuickDuration(280)
                        setNewDeepDuration(220)
                      } else if (preset === "matrix-pulse") {
                        setNewQuickDuration(240)
                        setNewDeepDuration(200)
                      } else if (preset === "clean-lift") {
                        setNewQuickDuration(220)
                        setNewDeepDuration(200)
                      } else {
                        setNewQuickDuration(260)
                        setNewDeepDuration(220)
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-black/60 border border-white/10 rounded-xl text-xs font-mono text-white focus:border-lume-primary focus:outline-none focus:ring-2 focus:ring-lume-primary/20 cursor-pointer"
                  >
                    {PRESETS.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#121212] text-white">
                        {p.name} ({p.tag})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="new-transition-quick-ms"
                      className="block text-xs font-mono text-amber-300/85 mb-1.5 uppercase"
                    >
                      Quick Pitch (ms)
                    </label>
                    <input
                      id="new-transition-quick-ms"
                      type="number"
                      min={100}
                      max={1000}
                      step={10}
                      value={newQuickDuration}
                      onChange={(e) =>
                        setNewQuickDuration(clampDuration(Number(e.target.value), 260))
                      }
                      className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs font-mono text-white focus:border-lume-primary focus:outline-none focus:ring-2 focus:ring-lume-primary/20 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-transition-deep-ms"
                      className="block text-xs font-mono text-cyan-300/85 mb-1.5 uppercase"
                    >
                      Deep Dive (ms)
                    </label>
                    <input
                      id="new-transition-deep-ms"
                      type="number"
                      min={100}
                      max={1000}
                      step={10}
                      value={newDeepDuration}
                      onChange={(e) =>
                        setNewDeepDuration(clampDuration(Number(e.target.value), 220))
                      }
                      className="w-full px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-xs font-mono text-white focus:border-lume-primary focus:outline-none focus:ring-2 focus:ring-lume-primary/20 tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 text-xs font-mono text-white/55 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-lume-primary text-black font-mono font-bold text-xs rounded-xl hover:brightness-110 active:scale-95 transition-all shadow-[0_0_15px_color-mix(in_srgb,var(--lume-primary)_25%,transparent)] cursor-pointer"
                  >
                    Add Rule
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
