"use client"

import * as React from "react"
import { motion } from "framer-motion"
import type { SpellData } from "@/lib/content/experienceSpells"
import { SpellIngredientIcon } from "./SpellIngredientIcon"
import { CyberSpindleRod } from "./scroll/CyberSpindleRod"
import { ManaConduitTrace } from "./scroll/ManaConduitTrace"
import { playPageTurnSound, playBookCloseSound } from "@/lib/experience/bookAudio"
import { useNavigationStore } from "@/store/useNavigationStore"
import { useViewModeStore } from "@/store/useViewModeStore"
import { ViewModeToggle } from "@/components/nav/ViewModeToggle"
import { PerformanceToggle } from "@/components/nav/PerformanceToggle"
import { SearchButton } from "@/components/nav/SearchButton"
import { cn } from "@/lib/utils"
import {
  Calendar,
  Cpu,
  Building2,
  Terminal,
  CheckCircle2,
  Zap,
  ArrowLeft,
  Volume2,
  VolumeX,
  LayoutGrid,
} from "lucide-react"

interface MobileArcaneScrollProps {
  spells: SpellData[]
  audioEnabled: boolean
  onToggleAudio: () => void
  onOpenOverview: () => void
  onReturnHome: () => void
}

type ScrollRollState = "rolled" | "unrolling" | "open" | "rolling-up"

function MobileCompanyLogo({
  logoType,
  realm,
  logoUrl,
}: {
  logoType?: "dbs" | "ttp" | "default"
  realm: string
  logoUrl?: string
}) {
  const normRealm = realm.toLowerCase()
  const isDbs = logoType === "dbs" || normRealm.includes("dbs") || normRealm.includes("bank")
  const isTtp = logoType === "ttp" || normRealm.includes("point") || normRealm.includes("ttp")

  if (isDbs) {
    return (
      <div
        title="DBS Bank"
        className="relative shrink-0 h-8 px-2.5 py-1 rounded-xl bg-white border border-white/60 flex items-center justify-center shadow-sm"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl || "/images/experience/dbs-bank.svg"}
          alt="DBS Bank logo"
          className="h-4 w-auto max-w-[75px] object-contain"
        />
      </div>
    )
  }

  if (isTtp) {
    return (
      <div
        title="To The Point"
        className="relative shrink-0 h-8 px-2 rounded-xl bg-[#333399] border border-[#333399] flex items-center justify-center shadow-sm"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl || "/images/experience/to-the-point.png"}
          alt="To The Point logo"
          className="h-4 w-auto max-w-[80px] object-contain rounded-sm"
        />
      </div>
    )
  }

  return (
    <div
      title={realm}
      className="relative shrink-0 size-8 rounded-xl bg-white/[0.04] border border-white/15 p-1 flex items-center justify-center"
    >
      <span className="font-mono text-[11px] font-bold text-white tracking-tight">
        {realm.slice(0, 2).toUpperCase()}
      </span>
    </div>
  )
}

function ArcaneChapterDivider({
  chapterNumber,
  totalChapters,
}: {
  chapterNumber: number
  totalChapters: number
}) {
  return (
    <div className="relative py-3 flex items-center gap-2 select-none" aria-hidden="true">
      <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent via-[var(--mode-accent)]/40 to-[var(--mode-accent)]/60" />
      <span className="px-2.5 py-0.5 rounded-full bg-[#060a14]/90 border border-[var(--mode-accent)]/35 font-mono text-[10px] text-[var(--mode-accent-bright)] tracking-wider tabular-nums">
        {String(chapterNumber).padStart(2, "0")} / {String(totalChapters).padStart(2, "0")}
      </span>
      <div className="flex-1 h-[1px] bg-gradient-to-l from-transparent via-[var(--mode-accent)]/40 to-[var(--mode-accent)]/60" />
    </div>
  )
}

export function MobileArcaneScroll({
  spells,
  audioEnabled,
  onToggleAudio,
  onOpenOverview,
  onReturnHome,
}: MobileArcaneScrollProps) {
  const mode = useViewModeStore((s) => s.mode)
  const isDeepDive = mode === "deep"
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false)
  const [rollState, setRollState] = React.useState<ScrollRollState>("rolled")
  const [activeChapter, setActiveChapter] = React.useState(0)
  const [scrollProgress, setScrollProgress] = React.useState(0)
  const chapterRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const containerRef = React.useRef<HTMLDivElement>(null)
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const spindleRef = React.useRef<HTMLDivElement>(null)
  const [targetY, setTargetY] = React.useState<number>(650)
  const isExitingRef = React.useRef(false)
  const audioEnabledRef = React.useRef(audioEnabled)

  React.useEffect(() => {
    audioEnabledRef.current = audioEnabled
  }, [audioEnabled])

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => {
      setPrefersReducedMotion(mq.matches)
      if (mq.matches) {
        setRollState((prev) => (prev === "rolling-up" ? prev : "open"))
      }
    }
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  const curtainState = useNavigationStore((s) => s.curtainState)

  React.useLayoutEffect(() => {
    const updateTarget = () => {
      if (viewportRef.current) {
        const vHeight = viewportRef.current.clientHeight
        const sHeight = spindleRef.current?.clientHeight || 40
        setTargetY(Math.max(0, vHeight - sHeight))
      }
    }

    updateTarget()

    const el = viewportRef.current
    if (typeof ResizeObserver !== "undefined" && el) {
      const ro = new ResizeObserver(() => updateTarget())
      ro.observe(el)
      return () => ro.disconnect()
    } else {
      window.addEventListener("resize", updateTarget)
      return () => window.removeEventListener("resize", updateTarget)
    }
  }, [])

  React.useEffect(() => {
    if (prefersReducedMotion) return
    if (rollState === "rolled" && (curtainState === "revealing" || curtainState === "idle")) {
      const timer = setTimeout(() => {
        setRollState("unrolling")
        playPageTurnSound(audioEnabledRef.current)
      }, 90)
      return () => clearTimeout(timer)
    }
  }, [curtainState, rollState, prefersReducedMotion])

  React.useEffect(() => {
    if (prefersReducedMotion) return
    if (rollState === "unrolling") {
      const timer = setTimeout(() => setRollState("open"), 800)
      return () => clearTimeout(timer)
    }
  }, [rollState, prefersReducedMotion])

  React.useEffect(() => {
    const watchdog = setTimeout(() => {
      setRollState((prev) => (prev === "rolling-up" ? prev : "open"))
    }, 1150)
    return () => clearTimeout(watchdog)
  }, [])

  const handleTriggerExit = React.useCallback(() => {
    if (isExitingRef.current) return
    isExitingRef.current = true
    if (prefersReducedMotion) {
      onReturnHome()
      return
    }
    setRollState("rolling-up")
    playPageTurnSound(audioEnabledRef.current)
    setTimeout(() => {
      playBookCloseSound(audioEnabledRef.current)
      onReturnHome()
    }, 720)
  }, [onReturnHome, prefersReducedMotion])

  const scrollToChapter = (index: number) => {
    setActiveChapter(index)
    const targetEl = chapterRefs.current[index]
    if (targetEl && containerRef.current) {
      const containerRect = containerRef.current.getBoundingClientRect()
      const targetRect = targetEl.getBoundingClientRect()
      const offset = targetRect.top - containerRect.top + containerRef.current.scrollTop
      containerRef.current.scrollTo({
        top: Math.max(0, offset - 16),
        behavior: prefersReducedMotion ? "auto" : "smooth",
      })
    }
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const maxScroll = el.scrollHeight - el.clientHeight
    if (maxScroll > 0) {
      setScrollProgress(el.scrollTop / maxScroll)
    }

    const containerRect = el.getBoundingClientRect()
    let matchedIdx = activeChapter
    chapterRefs.current.forEach((ref, idx) => {
      if (ref) {
        const rect = ref.getBoundingClientRect()
        const relTop = rect.top - containerRect.top
        if (relTop < 220 && relTop > -rect.height + 80) {
          matchedIdx = idx
        }
      }
    })
    if (matchedIdx !== activeChapter) {
      setActiveChapter(matchedIdx)
    }
  }

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-transparent flex flex-col justify-between">
      {/* Compact Sticky Top Spindle & Controls */}
      <div className="sticky top-0 inset-x-0 z-40 bg-[#050812]/80 backdrop-blur-2xl border-b border-[var(--mode-accent)]/25 shadow-[0_10px_30px_rgba(0,0,0,0.65)] select-none">
        <CyberSpindleRod variant="top" isAnimating={!prefersReducedMotion && rollState !== "open"}>
          <div className="px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-1.5 min-w-0">
            <button
              type="button"
              onClick={handleTriggerExit}
              aria-label="Return home"
              className="p-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-white/75 hover:text-white hover:border-[var(--mode-accent)]/50 transition-all active:scale-95 cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="size-4" />
            </button>

            <div className="flex items-center gap-1 p-0.5 rounded-xl bg-black/55 border border-white/10 text-xs font-mono min-w-0 overflow-x-auto no-scrollbar">
              {spells.map((s, idx) => {
                const isActive = activeChapter === idx
                return (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => scrollToChapter(idx)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap text-[10.5px] font-medium shrink-0 ${
                      isActive
                        ? "bg-[var(--mode-accent)]/20 border border-[var(--mode-accent)]/50 text-white font-semibold"
                        : "text-white/50 hover:text-white"
                    }`}
                  >
                    {s.shortLabel || String(idx + 1).padStart(2, "0")}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onOpenOverview}
                aria-label="Open overview"
                className="p-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-white/60 hover:text-white transition-all cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center"
              >
                <LayoutGrid className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleAudio}
                aria-label="Toggle audio"
                aria-pressed={audioEnabled}
                className={`p-1.5 rounded-xl border transition-all cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center ${
                  audioEnabled
                    ? "bg-[var(--mode-accent)]/15 border-[var(--mode-accent)]/45 text-[var(--mode-accent-bright)]"
                    : "bg-white/[0.04] border-white/10 text-white/45 hover:text-white"
                }`}
              >
                {audioEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
              </button>
            </div>
          </div>

          <div className="px-2.5 sm:px-4 pb-1.5 pt-1 border-t border-white/5 flex items-center justify-between gap-2">
            <ViewModeToggle />
            <div className="flex items-center gap-1.5 shrink-0">
              <PerformanceToggle />
              <SearchButton />
            </div>
          </div>
        </CyberSpindleRod>
      </div>

      {/* Scroll Reveal Viewport */}
      <div ref={viewportRef} className="relative flex-1 w-full min-h-0 overflow-hidden">
        <motion.div
          ref={containerRef}
          onScroll={handleScroll}
          initial={false}
          animate={{
            height: rollState === "rolled" || rollState === "rolling-up" ? 0 : targetY,
          }}
          transition={{
            duration: prefersReducedMotion ? 0 : rollState === "rolling-up" ? 0.7 : 0.8,
            ease: rollState === "rolling-up" ? [0.36, 0, 0.66, -0.56] : [0.16, 1, 0.3, 1],
          }}
          className={cn(
            "w-full arcane-scrollbar touch-pan-y flex flex-col pt-2 pb-10 px-2 sm:px-4",
            rollState === "open" ? "overflow-y-auto" : "overflow-hidden"
          )}
        >
          {/* Translucent Parchment Sheet revealing ArcaneBackground */}
          <div className="relative w-full max-w-2xl mx-auto shrink-0 h-fit rounded-b-2xl bg-gradient-to-b from-[#0b1120]/76 via-[#070b15]/78 to-[#050810]/84 backdrop-blur-xl border-x border-b border-[var(--mode-accent)]/30 shadow-[0_20px_60px_rgba(0,0,0,0.75)] overflow-hidden transition-colors duration-300">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[1px] bg-gradient-to-b from-[var(--mode-accent-bright)]/60 via-[var(--mode-accent)]/25 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-[1px] bg-gradient-to-b from-[var(--mode-accent-bright)]/60 via-[var(--mode-accent)]/25 to-transparent"
            />

            <div className="relative z-10 w-full flex gap-2.5 sm:gap-3.5 p-4 sm:p-5">
              <div className="shrink-0 pt-2 pb-6 flex justify-center">
                <ManaConduitTrace progress={scrollProgress} />
              </div>

              <div className="flex-1 min-w-0 space-y-5 select-text">
                {spells.map((spell, idx) => {
                  const displayedIngredients = isDeepDive ? spell.ingredients : spell.ingredients.slice(0, 4)
                  const displayedIncantations = isDeepDive ? spell.incantation : spell.incantation.slice(0, 3)

                  return (
                    <div key={spell.id || idx} className="space-y-4">
                      {idx > 0 && (
                        <ArcaneChapterDivider
                          chapterNumber={idx + 1}
                          totalChapters={spells.length}
                        />
                      )}

                      <div
                        ref={(el) => {
                          chapterRefs.current[idx] = el
                        }}
                        className="relative space-y-4 scroll-mt-4"
                      >
                        {/* Chapter Header */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-mono text-[10.5px] text-[var(--mode-accent-bright)] uppercase tracking-wider font-semibold tabular-nums">
                              {String(idx + 1).padStart(2, "0")} / {String(spells.length).padStart(2, "0")}
                            </span>
                            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-white/70 flex items-center gap-1">
                              <Calendar className="size-2.5 text-[var(--mode-accent)]" />
                              {spell.era}
                            </span>
                          </div>

                          <h2 className="text-xl font-serif font-bold text-white tracking-tight leading-snug">
                            {spell.spellName}
                          </h2>

                          <div className="flex items-center gap-2 flex-wrap">
                            <MobileCompanyLogo
                              logoType={spell.logoType}
                              realm={spell.realm}
                              logoUrl={spell.logoUrl}
                            />
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-mono text-white/90 font-medium">
                              <Building2 className="size-3 text-[var(--mode-accent)] shrink-0" />
                              <span>{spell.realm}</span>
                            </div>
                          </div>
                        </div>

                        {/* Mode-adaptive order: Impact first on Quick-Pitch, Stack + Execution first on Deep-Dive */}
                        <div className="flex flex-col gap-4">
                          {/* Stack */}
                          <div className="space-y-2 order-1">
                            <div className="flex items-center gap-1.5">
                              <Cpu className="size-3.5 text-[var(--mode-accent)] shrink-0" />
                              <h3 className="font-mono text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                                Stack
                              </h3>
                            </div>

                            {isDeepDive ? (
                              <div className="grid grid-cols-1 xs:grid-cols-2 gap-1.5">
                                {displayedIngredients.map((ing, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/10"
                                  >
                                    <span className="size-7 rounded-lg bg-[var(--mode-accent)]/10 border border-[var(--mode-accent)]/25 flex items-center justify-center shrink-0">
                                      <SpellIngredientIcon
                                        iconKey={ing.iconKey}
                                        name={ing.name}
                                        className="size-3.5 text-[var(--mode-accent-bright)]"
                                      />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <span className="text-xs font-medium text-white/95 block truncate">
                                        {ing.name}
                                      </span>
                                      <span className="text-[9.5px] font-mono text-white/45 uppercase block truncate">
                                        {ing.category}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {displayedIngredients.map((ing, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.035] border border-white/10 text-xs text-white/90"
                                  >
                                    <SpellIngredientIcon
                                      iconKey={ing.iconKey}
                                      name={ing.name}
                                      className="size-3 text-[var(--mode-accent-bright)]"
                                    />
                                    {ing.name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Responsibilities */}
                          <div className={cn("space-y-2 pt-3 border-t border-white/10", isDeepDive ? "order-2" : "order-3")}>
                            <div className="flex items-center gap-1.5">
                              <Terminal className="size-3.5 text-[var(--mode-accent)] shrink-0" />
                              <h3 className="font-mono text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                                Execution
                              </h3>
                            </div>
                            <div className="space-y-2">
                              {displayedIncantations.map((inc, i) => (
                                <div key={i} className="flex items-start gap-2">
                                  <span className="shrink-0 size-4.5 mt-0.5 rounded bg-[#070b14] border border-white/15 text-[9.5px] font-mono font-bold text-[var(--mode-accent-bright)] flex items-center justify-center tabular-nums">
                                    {String(i + 1).padStart(2, "0")}
                                  </span>
                                  <p className="text-[12.5px] leading-relaxed text-white/80 flex-1">
                                    <span className="font-semibold text-[var(--mode-accent-bright)] mr-1">
                                      {inc.lead}
                                    </span>
                                    {inc.verse}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Impact */}
                          <div className={cn("space-y-2 pt-3 border-t border-white/10", isDeepDive ? "order-3" : "order-2")}>
                            <div className="flex items-center gap-1.5">
                              <CheckCircle2 className="size-3.5 text-[var(--mode-accent)] shrink-0" />
                              <h3 className="font-mono text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                                Impact
                              </h3>
                            </div>
                            <div className="space-y-1.5">
                              {spell.effects.map((eff, i) => (
                                <div
                                  key={i}
                                  className="flex flex-col xs:flex-row items-start xs:items-center justify-between gap-1.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/10"
                                >
                                  <span className="text-xs text-white/85 leading-snug flex-1">
                                    {eff.outcome}
                                  </span>
                                  {eff.metric && (
                                    <span className="shrink-0 font-mono text-[9.5px] px-2 py-0.5 rounded-md bg-[var(--mode-accent)]/15 border border-[var(--mode-accent)]/30 text-[var(--mode-accent-bright)] font-semibold whitespace-nowrap inline-flex items-center gap-1">
                                      <Zap className="size-2.5" />
                                      {eff.metric}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Slim Bottom Spindle Rod */}
        <motion.div
          ref={spindleRef}
          initial={false}
          animate={{
            y: rollState === "rolled" || rollState === "rolling-up" ? 0 : targetY,
          }}
          transition={{
            duration: rollState === "rolling-up" ? 0.7 : 0.8,
            ease: rollState === "rolling-up" ? [0.36, 0, 0.66, -0.56] : [0.16, 1, 0.3, 1],
          }}
          className="absolute inset-x-0 top-0 z-30 px-2 sm:px-4 pointer-events-none select-none"
        >
          <div className="w-full max-w-2xl mx-auto">
            <CyberSpindleRod variant="bottom" isAnimating={rollState !== "open"} />
          </div>
        </motion.div>
      </div>
    </div>
  )
}
