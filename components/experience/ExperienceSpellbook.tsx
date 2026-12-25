"use client"

import * as React from "react"
import type { ParsedExperience } from "@/lib/content/portfolio"
import { toSpellData, HANDCRAFTED_SPELLS, type SpellData } from "@/lib/content/experienceSpells"
import { SpellPageSpread, type BookLifecycle } from "./SpellPageSpread"
import { MobileArcaneScroll } from "./MobileArcaneScroll"
import { ExperienceBackBtn } from "./ExperienceBackBtn"
import { ExperienceOverview } from "./ExperienceOverview"
import { ViewModeToggle } from "@/components/nav/ViewModeToggle"
import { PerformanceToggle } from "@/components/nav/PerformanceToggle"
import { SearchButton } from "@/components/nav/SearchButton"
import { usePageTransition } from "@/hooks/usePageTransition"
import { useNavigationStore } from "@/store/useNavigationStore"
import { playPageTurnSound } from "@/lib/experience/bookAudio"
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  LayoutGrid,
} from "lucide-react"

interface ExperienceSpellbookProps {
  experienceList: ParsedExperience[]
}

export function ExperienceSpellbook({ experienceList }: ExperienceSpellbookProps) {
  const { navigateWithTransition } = usePageTransition()

  React.useEffect(() => {
    useNavigationStore.getState().reportPageLoaded("/experience")
  }, [])

  const spells: SpellData[] = React.useMemo(() => {
    const sourceList =
      experienceList && experienceList.length > 0
        ? experienceList
        : Object.keys(HANDCRAFTED_SPELLS).map((k) => ({
            id: k,
            role: HANDCRAFTED_SPELLS[k].spellName || "Engineer",
            company: HANDCRAFTED_SPELLS[k].realm || "Organization",
            date: HANDCRAFTED_SPELLS[k].era || "Present",
            highlights: [],
          }))

    return sourceList.map((e, i) => toSpellData(e, i, sourceList.length))
  }, [experienceList])

  const [lifecycle, setLifecycle] = React.useState<BookLifecycle>("prologue")
  const [audioEnabled, setAudioEnabled] = React.useState(false)
  const [overviewOpen, setOverviewOpen] = React.useState(false)

  const audioEnabledRef = React.useRef(audioEnabled)
  React.useEffect(() => {
    audioEnabledRef.current = audioEnabled
  }, [audioEnabled])

  const [activeIndex, setActiveIndex] = React.useState(0)
  const [targetIndex, setTargetIndex] = React.useState<number | null>(null)
  const [direction, setDirection] = React.useState<1 | -1 | 0>(0)
  const [isTurning, setIsTurning] = React.useState(false)

  const targetIndexRef = React.useRef(targetIndex)
  React.useEffect(() => {
    targetIndexRef.current = targetIndex
  }, [targetIndex])

  const isExitingRef = React.useRef(false)

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

  // Open from Half-Title prologue to Chapter 1 (manual only — no rushed auto-flip)
  const triggerOpeningFlip = React.useCallback(() => {
    if (lifecycle !== "prologue" || isExitingRef.current) return
    if (prefersReducedMotion()) {
      setLifecycle("idle")
      return
    }
    playPageTurnSound(audioEnabledRef.current)
    setLifecycle("opening-flip")
  }, [lifecycle])

  // Flip forward from last chapter into Epilogue / Afterword
  const triggerEpilogueFlip = React.useCallback(() => {
    if (isTurning || lifecycle !== "idle" || isExitingRef.current) return
    if (prefersReducedMotion()) {
      setLifecycle("epilogue")
      return
    }
    playPageTurnSound(audioEnabledRef.current)
    setLifecycle("closing-flip")
  }, [isTurning, lifecycle])

  // Return cleanly from Epilogue to the final chapter
  const handleBackFromEpilogue = React.useCallback(() => {
    if (lifecycle !== "epilogue") return
    playPageTurnSound(audioEnabledRef.current)
    setActiveIndex(Math.max(0, spells.length - 1))
    setLifecycle("idle")
  }, [lifecycle, spells.length])

  // Direct, crisp exit back to portfolio home
  const handleExitHome = React.useCallback(
    (targetPath = "/") => {
      if (isExitingRef.current) return
      isExitingRef.current = true
      setLifecycle("exiting")
      navigateWithTransition(targetPath)
    },
    [navigateWithTransition]
  )

  // Reduced-motion users land directly on Chapter 1
  React.useEffect(() => {
    if (typeof window === "undefined") return
    if (lifecycle === "prologue" && prefersReducedMotion()) {
      const timer = setTimeout(() => setLifecycle("idle"), 0)
      return () => clearTimeout(timer)
    }
  }, [lifecycle])

  // Scroll down during prologue opens Chapter 1
  React.useEffect(() => {
    if (typeof window === "undefined") return
    let wheelDebounce = false
    const handleWheel = (e: WheelEvent) => {
      if (wheelDebounce || overviewOpen) return
      if (lifecycle === "prologue" && e.deltaY > 15) {
        wheelDebounce = true
        triggerOpeningFlip()
        setTimeout(() => {
          wheelDebounce = false
        }, 500)
      }
    }
    window.addEventListener("wheel", handleWheel, { passive: true })
    return () => window.removeEventListener("wheel", handleWheel)
  }, [lifecycle, triggerOpeningFlip, overviewOpen])

  // Safety watchdogs for page flip state transitions
  React.useEffect(() => {
    let watchdog: NodeJS.Timeout | null = null
    if (lifecycle === "opening-flip") {
      watchdog = setTimeout(() => setLifecycle("idle"), 1500)
    } else if (lifecycle === "closing-flip") {
      watchdog = setTimeout(() => setLifecycle("epilogue"), 1500)
    }
    return () => {
      if (watchdog) clearTimeout(watchdog)
    }
  }, [lifecycle])

  const handleFlipComplete = React.useCallback(() => {
    if (targetIndexRef.current !== null) {
      setActiveIndex(targetIndexRef.current)
    }
    setTargetIndex(null)
    setIsTurning(false)
    setDirection(0)
    setLifecycle("idle")
  }, [])

  React.useEffect(() => {
    if (isTurning) {
      const turnFallback = setTimeout(handleFlipComplete, 1500)
      return () => clearTimeout(turnFallback)
    }
  }, [isTurning, handleFlipComplete])

  const goToNext = React.useCallback(() => {
    if (isTurning || lifecycle !== "idle" || isExitingRef.current) return
    if (activeIndex >= spells.length - 1) {
      triggerEpilogueFlip()
      return
    }
    setIsTurning(true)
    setLifecycle("turning-page")
    setDirection(1)
    setTargetIndex(activeIndex + 1)
    playPageTurnSound(audioEnabledRef.current)
  }, [activeIndex, spells.length, isTurning, lifecycle, triggerEpilogueFlip])

  const goToPrev = React.useCallback(() => {
    if (isTurning || lifecycle !== "idle" || isExitingRef.current) return
    if (activeIndex <= 0) return
    setIsTurning(true)
    setLifecycle("turning-page")
    setDirection(-1)
    setTargetIndex(activeIndex - 1)
    playPageTurnSound(audioEnabledRef.current)
  }, [activeIndex, isTurning, lifecycle])

  const goToIndex = React.useCallback(
    (index: number) => {
      if (isExitingRef.current || index < 0 || index >= spells.length) return
      if (lifecycle === "prologue" || lifecycle === "epilogue") {
        setActiveIndex(index)
        setLifecycle("idle")
        playPageTurnSound(audioEnabledRef.current)
        return
      }
      if (isTurning || lifecycle !== "idle" || index === activeIndex) return
      setIsTurning(true)
      setLifecycle("turning-page")
      setDirection(index > activeIndex ? 1 : -1)
      setTargetIndex(index)
      playPageTurnSound(audioEnabledRef.current)
    },
    [activeIndex, spells.length, isTurning, lifecycle]
  )

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return

      if (e.key === "o" || e.key === "O") {
        e.preventDefault()
        setOverviewOpen((prev) => !prev)
        return
      }
      if (e.key === "m" || e.key === "M") {
        e.preventDefault()
        setAudioEnabled((prev) => !prev)
        return
      }

      if (overviewOpen) return

      if (lifecycle === "prologue") {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
          e.preventDefault()
          triggerOpeningFlip()
        } else if (e.key === "Escape") {
          e.preventDefault()
          handleExitHome("/")
        }
        return
      }

      if (lifecycle === "epilogue") {
        if (e.key === "ArrowLeft" || e.key === "PageUp") {
          e.preventDefault()
          handleBackFromEpilogue()
        } else if (e.key === "Escape") {
          e.preventDefault()
          handleExitHome("/")
        }
        return
      }

      if (lifecycle !== "idle") return

      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault()
        goToNext()
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault()
        goToPrev()
      } else if (e.key === "Home") {
        e.preventDefault()
        goToIndex(0)
      } else if (e.key === "End") {
        e.preventDefault()
        goToIndex(spells.length - 1)
      } else if (e.key === "Escape") {
        e.preventDefault()
        handleExitHome("/")
      } else if (/^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1
        if (idx < spells.length) {
          e.preventDefault()
          goToIndex(idx)
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [
    goToNext,
    goToPrev,
    goToIndex,
    lifecycle,
    overviewOpen,
    spells.length,
    triggerOpeningFlip,
    handleBackFromEpilogue,
    handleExitHome,
  ])

  const currentSpell = spells[activeIndex] || spells[0]
  const targetSpell = targetIndex !== null ? spells[targetIndex] || null : null
  const showHUD = lifecycle === "idle" || lifecycle === "turning-page"

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Screen-reader live announcement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {lifecycle === "epilogue"
          ? "Epilogue and contact details"
          : lifecycle === "prologue"
          ? "Experience prologue"
          : `Chapter ${activeIndex + 1} of ${spells.length}: ${currentSpell.spellName} at ${currentSpell.realm}`}
      </div>

      {/* Shared Overview Drawer (desktop & mobile) */}
      <ExperienceOverview
        isOpen={overviewOpen}
        spells={spells}
        activeIndex={activeIndex}
        onClose={() => setOverviewOpen(false)}
        onSelect={goToIndex}
      />

      {/* Desktop 3D Spellbook (lg+) */}
      <div className="hidden lg:flex relative w-full h-full flex-col">
        <ExperienceBackBtn onBack={() => handleExitHome("/")} />

        <div className="absolute top-[max(0.875rem,env(safe-area-inset-top))] right-[max(0.875rem,env(safe-area-inset-right))] md:top-6 md:right-8 z-50 flex items-center gap-2 select-none">
          <SearchButton />
          <PerformanceToggle />
          <ViewModeToggle />
        </div>

        <div className="relative z-10 w-full h-full flex items-center justify-center min-h-0">
          <SpellPageSpread
            lifecycle={lifecycle}
            onLifecycleAdvance={setLifecycle}
            onOpeningFlip={triggerOpeningFlip}
            onReturnHome={() => handleExitHome("/")}
            onBackFromEpilogue={handleBackFromEpilogue}
            currentSpell={currentSpell}
            targetSpell={targetSpell}
            currentIndex={activeIndex}
            targetIndex={targetIndex}
            totalSpells={spells.length}
            direction={direction}
            isTurning={isTurning}
            onNextPage={goToNext}
            onPrevPage={goToPrev}
            onFlipComplete={handleFlipComplete}
            spells={spells}
            onSelectRole={goToIndex}
          />
        </div>

        {/* Minimal Floating Bottom HUD */}
        {showHUD && (
          <div
            className="absolute bottom-[max(0.85rem,env(safe-area-inset-bottom))] left-0 right-0 z-30 flex flex-col items-center gap-1.5 px-2 pointer-events-none select-none"
            style={{
              animation: "hud-slide-up 0.4s cubic-bezier(0.22, 1, 0.36, 1) both",
            }}
          >
            <div className="pointer-events-auto flex items-center gap-2 p-1.5 rounded-2xl bg-[#070a12]/78 border border-white/10 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
              <button
                type="button"
                onClick={goToPrev}
                disabled={activeIndex === 0 || isTurning}
                aria-label="Previous chapter"
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-white/75 hover:bg-white/[0.08] hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all text-xs font-mono active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
              >
                <ChevronLeft className="size-4 text-[var(--mode-accent)]" />
                <span>Prev</span>
              </button>

              {/* Timeline dots */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="flex items-center gap-1.5">
                  {spells.map((s, idx) => {
                    const isActive = idx === activeIndex
                    const isDest = idx === targetIndex
                    return (
                      <button
                        key={s.id || idx}
                        type="button"
                        onClick={() => goToIndex(idx)}
                        disabled={isTurning}
                        aria-current={isActive ? "page" : undefined}
                        title={`${s.realm} — ${s.spellName}`}
                        aria-label={`Jump to chapter ${idx + 1}: ${s.realm}`}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)] ${
                          isActive
                            ? "w-7 bg-[var(--mode-accent)] shadow-[0_0_12px_var(--mode-accent)]"
                            : isDest
                            ? "w-5 bg-[var(--mode-accent-bright)] animate-pulse"
                            : "w-2 bg-white/25 hover:bg-white/55"
                        }`}
                      />
                    )
                  })}
                </div>

                <span className="ml-2 text-[11px] font-mono text-white/70 font-semibold whitespace-nowrap tabular-nums">
                  {String(activeIndex + 1).padStart(2, "0")}/{String(spells.length).padStart(2, "0")}
                </span>
              </div>

              <button
                type="button"
                onClick={goToNext}
                disabled={isTurning}
                aria-label={activeIndex === spells.length - 1 ? "Open epilogue" : "Next chapter"}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-white/75 hover:bg-white/[0.08] hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all text-xs font-mono active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
              >
                <span>{activeIndex === spells.length - 1 ? "Epilogue" : "Next"}</span>
                <ChevronRight className="size-4 text-[var(--mode-accent)]" />
              </button>

              <div className="flex items-center gap-1 pl-1.5 border-l border-white/15">
                <button
                  type="button"
                  onClick={() => setOverviewOpen(true)}
                  title="Overview (O)"
                  aria-label="Open experience overview"
                  className="p-2 rounded-xl bg-white/[0.03] border border-white/10 text-white/60 hover:text-white hover:border-[var(--mode-accent)]/50 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
                >
                  <LayoutGrid className="size-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setAudioEnabled((prev) => !prev)}
                  title={audioEnabled ? "Mute (M)" : "Sound (M)"}
                  aria-label="Toggle page turn audio"
                  aria-pressed={audioEnabled}
                  className={`p-2 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)] ${
                    audioEnabled
                      ? "bg-[var(--mode-accent)]/15 border-[var(--mode-accent)]/45 text-[var(--mode-accent-bright)] shadow-[0_0_12px_rgba(var(--mode-glow-rgb),0.22)]"
                      : "bg-white/[0.03] border-white/10 text-white/45 hover:text-white/85"
                  }`}
                >
                  {audioEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                </button>
              </div>
            </div>

            <div className="text-[11px] font-mono text-white/50 truncate max-w-md">
              {currentSpell.realm} <span className="text-white/25">·</span> {currentSpell.spellName}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Arcane Scroll (<lg) */}
      <div className="lg:hidden relative z-10 w-full h-full flex flex-col min-h-0">
        <MobileArcaneScroll
          spells={spells}
          audioEnabled={audioEnabled}
          onToggleAudio={() => setAudioEnabled((prev) => !prev)}
          onOpenOverview={() => setOverviewOpen(true)}
          onReturnHome={() => handleExitHome("/")}
        />
      </div>
    </div>
  )
}
