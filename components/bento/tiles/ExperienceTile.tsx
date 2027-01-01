"use client"

import * as React from "react"
import { BentoTile } from "../BentoTile"
import {
  Briefcase,
  Layers,
  Zap,
  BarChart3,
  Database as DbIcon,
  Layout,
  ChevronLeft,
  ChevronRight,
  Code,
  Terminal,
} from "lucide-react"
import { cn, getTypographyClasses } from "@/lib/utils"
import { ForceMobileContext } from "../ForceMobileContext"
import { Json } from "@/types/supabase"
import type { ExperienceContent, ExperienceItem } from "@/lib/tiles/schemas"
import { parseTileDeepDive } from "@/lib/tiles/schemas"
import { getTabGlyph } from "@/lib/tiles/tabCounter"
import { motion, AnimatePresence, type PanInfo } from "framer-motion"
import { TileCategoryTag } from "./TileCategoryTag"

interface ExperienceTileProps {
  id: string
  size: string
  index?: number
  content: ExperienceContent
  deepDive?: Json
  isDragging?: boolean
  sortableProps?: Record<string, unknown>
}

const DEFAULT_EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    id: "dbs-bank",
    role: "Software Engineer Intern",
    company: "DBS Bank",
    date: "Apr 2025 - Mar 2026",
    category: "Enterprise & Fintech",
    highlights: [
      "Led full-stack system migrations and automated pipeline deployments",
      "Optimized data processing to speed up heavy application modules",
      "Headed front-end overhauls and A/B testing to increase click-through rates",
      "Managed database version control for seamless multi-environment deployments"
    ],
    deepDiveHighlights: [
      "Migrated Martech Request Portal from MongoDB to MariaDB using Java Spring Boot APIs",
      "Automated CI/CD deployment pipelines using Jenkins on OpenShift",
      "Optimized high-data spreadsheet module performance using efficient data structures",
      "Executed front-end A/B testing and tracking via Adobe Target and Adobe Analytics",
      "Managed MariaDB schema changes and version control utilizing Liquibase scripts"
    ]
  },
  {
    id: "ttp-support",
    role: "IT Application Support Engineer",
    company: "To The Point Pte Ltd",
    date: "Sep 2024 - Present",
    category: "IT Systems Support",
    highlights: [
      "Executed end-to-end UAT and SIT testing cycles to validate software releases",
      "Investigated and debugged application issues and system anomalies across logs",
      "Authored comprehensive technical documentation, SOP runbooks, and test cases",
      "Coordinated deployment readiness and SLA defect tracking for client teams"
    ],
    deepDiveHighlights: [
      "Executed User Acceptance Testing (UAT) and System Integration Testing (SIT) for enterprise clients",
      "Identified edge-case regressions, debugged root causes in application logs, and logged structured defect reports",
      "Produced standardized operational runbooks, user manuals, and technical testing documentation",
      "Maintained incident response tracking and SLA adherence across production support workflows"
    ]
  }
]

const COMPACT_ROLE_LABELS: Record<string, string> = {
  "it application support engineer": "App Support Engineer",
}

function RoleHeading({ role, isDeep }: { role: string; isDeep: boolean }) {
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const measureRef = React.useRef<HTMLSpanElement>(null)
  const [useCompact, setUseCompact] = React.useState(false)
  const compactLabel = COMPACT_ROLE_LABELS[role.trim().toLowerCase()]

  React.useEffect(() => {
    const el = headingRef.current
    const measureEl = measureRef.current
    if (!el || !measureEl || !compactLabel) return

    const updateFit = () => {
      const overflows = measureEl.offsetWidth > el.clientWidth + 1
      setUseCompact(overflows)
    }

    const observer = new ResizeObserver(updateFit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [role, isDeep, compactLabel])

  const displayRole = useCompact && compactLabel ? compactLabel : role
  const typographyClass = cn(
    isDeep ? "font-mono font-bold" : "font-display font-medium",
    "text-[26px] sm:text-2xl text-white/95 tracking-tight leading-snug"
  )

  return (
    <div className="relative mb-1.5">
      {compactLabel && (
        <span
          ref={measureRef}
          aria-hidden="true"
          className={cn(
            typographyClass,
            "pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap"
          )}
        >
          {role}
        </span>
      )}
      <h3
        ref={headingRef}
        title={role}
        className={cn(typographyClass, "line-clamp-2")}
      >
        {displayRole}
      </h3>
    </div>
  )
}

export function ExperienceTile({
  id,
  size,
  index = 0,
  content,
  deepDive,
  isDragging,
  sortableProps,
}: ExperienceTileProps) {
  const forceMobile = React.useContext(ForceMobileContext)
  const deep = parseTileDeepDive("experience", deepDive)

  // Resolve items: prefer items array, fallback to single content fields merged with default items
  const items: ExperienceItem[] = React.useMemo(() => {
    if (content.items && content.items.length > 0) return content.items
    if (deep.items && deep.items.length > 0) return deep.items
    if (content.role || content.company) {
      const singleItem: ExperienceItem = {
        id: "current-exp",
        role: content.role || "Software Engineer Intern",
        company: content.company || "DBS Bank",
        date: content.date || "Apr 2025 - Mar 2026",
        category: "Enterprise & Fintech",
        highlights: content.highlights || [],
        deepDiveHighlights: deep.highlights || content.highlights || [],
      }
      return [
        singleItem,
        ...DEFAULT_EXPERIENCE_ITEMS.filter(
          (i) => i.company.toLowerCase() !== (content.company || "").toLowerCase()
        )
      ]
    }
    return DEFAULT_EXPERIENCE_ITEMS
  }, [content, deep])

  const [activeIndex, setActiveIndex] = React.useState(0)
  const [direction, setDirection] = React.useState(0)
  const isInteractingRef = React.useRef(false)

  // Safe clamping
  const safeIndex = Math.min(Math.max(0, activeIndex), items.length - 1)
  const activeItem = items[safeIndex] || items[0]

  const goToNext = React.useCallback(() => {
    setDirection(1)
    setActiveIndex((prev) => (prev + 1) % items.length)
  }, [items.length])

  const goToPrev = React.useCallback(() => {
    setDirection(-1)
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length)
  }, [items.length])

  const goToIndex = React.useCallback(
    (target: number) => {
      if (target === activeIndex) return
      setDirection(target > activeIndex ? 1 : -1)
      setActiveIndex(target)
    },
    [activeIndex]
  )

  // Swipe / Drag Gestures with click-suppression guard
  const handleDragStart = () => {
    // Reset drag distance
  }

  const handleDrag = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const dist = Math.hypot(info.offset.x, info.offset.y)
    if (dist > 8) {
      isInteractingRef.current = true
    }
  }

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offsetThreshold = 35
    const velocityThreshold = 220

    if (info.offset.x < -offsetThreshold || info.velocity.x < -velocityThreshold) {
      goToNext()
    } else if (info.offset.x > offsetThreshold || info.velocity.x > velocityThreshold) {
      goToPrev()
    }

    // Keep interaction flag active briefly to swallow trailing click event from drag gesture
    setTimeout(() => {
      isInteractingRef.current = false
    }, 250)
  }

  // Keyboard navigation when focused
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") {
      e.preventDefault()
      e.stopPropagation()
      goToNext()
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault()
      e.stopPropagation()
      goToPrev()
    }
  }

  // Mapping for category icons
  const getHighlightIcon = (title: string, className: string) => {
    const t = title.toLowerCase()
    if (t.includes("migration") || t.includes("devops") || t.includes("pipeline"))
      return <Layers className={className} />
    if (t.includes("performance") || t.includes("optimization") || t.includes("speed"))
      return <Zap className={className} />
    if (t.includes("testing") || t.includes("analytics") || t.includes("a/b"))
      return <BarChart3 className={className} />
    if (t.includes("database") || t.includes("mariadb") || t.includes("mongodb") || t.includes("sql"))
      return <DbIcon className={className} />
    if (t.includes("ui") || t.includes("interface") || t.includes("3d") || t.includes("webgl"))
      return <Layout className={className} />
    if (t.includes("code") || t.includes("script") || t.includes("hook"))
      return <Code className={className} />
    if (t.includes("terminal") || t.includes("tools"))
      return <Terminal className={className} />
    return <Briefcase className={className} />
  }

  // Active highlights
  const quickHighlights = activeItem.highlights || []
  const deepHighlights =
    (activeItem.deepDiveHighlights && activeItem.deepDiveHighlights.length > 0
      ? activeItem.deepDiveHighlights
      : activeItem.highlights) || []

  const renderFace = (isDeep: boolean) => {
    const currentTypo = getTypographyClasses(size, isDeep, forceMobile)
    const accentIconClass = isDeep ? "text-mode-accent-bright" : "text-[var(--mode-secondary-amethyst)]"
    const highlights = isDeep ? deepHighlights : quickHighlights

    const companyDateClass = isDeep
      ? "text-mode-accent-bright mb-3.5 sm:mb-2.5 text-[13px] font-mono tracking-wide"
      : "text-white/60 mb-3.5 sm:mb-2.5 text-[13px] font-mono tracking-wide"

    const highlightTextClass = isDeep
      ? "text-xs sm:text-[13px] text-white/80 group-hover/item:text-white/95 transition-colors leading-relaxed sm:leading-snug line-clamp-2"
      : "text-xs sm:text-[13px] text-white/80 group-hover/item:text-white/95 transition-colors leading-relaxed sm:leading-snug line-clamp-2"

    const highlightSpacingClass = isDeep
      ? "space-y-3 sm:space-y-2 overflow-y-auto custom-scrollbar touch-pan-y pr-1 pb-2 sm:pb-1"
      : "space-y-3 sm:space-y-2 overflow-y-auto custom-scrollbar touch-pan-y pr-1 pb-2 sm:pb-1"

    return (
      <div
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="relative flex flex-col h-full w-full outline-none"
      >
        {/* Top Header with Category badge and Desktop Controls */}
        <div className="flex items-center justify-between gap-3 mb-3 sm:mb-1.5 shrink-0 relative z-30 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className={cn(currentTypo.meta, "text-white/40 uppercase tracking-widest flex items-center gap-1.5 shrink-0")}>
              <Briefcase className={cn(currentTypo.icon, accentIconClass)} aria-hidden="true" />
              Experience
            </span>
            <TileCategoryTag label={activeItem.category} />
          </div>

          {/* Desktop & Mobile Controls */}
          <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center bg-white/[0.04] border border-white/10 rounded-lg p-0.5 shadow-sm">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  goToPrev()
                }}
                aria-label="Previous role"
                title="Previous role (Swipe Right / Left Arrow)"
                className="p-1.5 hover:bg-white/10 hover:text-mode-accent-bright text-white/50 rounded transition-colors active:scale-95 min-w-[28px] min-h-[28px] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <div className="w-[1px] h-3 bg-white/10" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  goToNext()
                }}
                aria-label="Next role"
                title="Next role (Swipe Left / Right Arrow)"
                className="p-1.5 hover:bg-white/10 hover:text-mode-accent-bright text-white/50 rounded transition-colors active:scale-95 min-w-[28px] min-h-[28px] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 3D Stack Container */}
        <div className="relative flex-1 w-full min-h-0 flex flex-col justify-between pt-0">
          {/* Active Card Surface with Framer Motion Drag & Transitions */}
          <AnimatePresence custom={direction} mode="popLayout">
            <motion.div
              key={`${isDeep ? "deep-" : "quick-"}${activeItem.id || safeIndex}`}
              custom={direction}
              variants={{
                enter: (dir: number) => ({
                  x: dir >= 0 ? 30 : -30,
                  opacity: 0,
                  scale: 0.96,
                }),
                center: {
                  x: 0,
                  opacity: 1,
                  scale: 1,
                  transition: {
                    x: { type: "spring", stiffness: 350, damping: 28 },
                    opacity: { duration: 0.25 },
                    scale: { duration: 0.25 },
                  },
                },
                exit: (dir: number) => ({
                  x: dir >= 0 ? -30 : 30,
                  opacity: 0,
                  scale: 0.96,
                  transition: {
                    duration: 0.2,
                  },
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              drag="x"
              dragDirectionLock={true}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragStart={handleDragStart}
              onDrag={handleDrag}
              onDragEnd={handleDragEnd}
              onClickCapture={(e) => {
                if (isInteractingRef.current) {
                  e.stopPropagation()
                  e.preventDefault()
                }
              }}
              className="relative z-10 flex flex-col justify-between h-full w-full min-h-0 cursor-grab active:cursor-grabbing touch-pan-y"
            >
              <div className="pr-0 select-none flex-1 min-h-0 flex flex-col justify-between">
                <div className="min-h-0 flex flex-col">
                  <RoleHeading role={activeItem.role} isDeep={isDeep} />
                  <p className={companyDateClass}>
                    {activeItem.company} · {activeItem.date}
                  </p>

                  {/* Highlights List */}
                  <div className={highlightSpacingClass}>
                    {highlights.slice(0, 4).map((highlight, i) => (
                      <div key={i} className="flex items-start gap-2.5 sm:gap-2 group/item">
                        <div className="shrink-0 p-1.5 sm:p-1 mt-0.5 bg-transparent rounded-md border border-white/10 group-hover/item:border-mode-accent/30 transition-colors">
                          {getHighlightIcon(
                            highlight,
                            "size-3.5 text-mode-accent/70 group-hover/item:text-mode-accent-bright transition-colors"
                          )}
                        </div>
                        <span className={highlightTextClass}>
                          {highlight}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Role Indicator Glyphs + View Details */}
                <div className="mt-auto pt-3 sm:pt-2 flex items-center justify-between gap-1.5 border-t border-white/5 select-none shrink-0">
                  <div
                    className="flex items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {items.map((item, idx) => {
                      const isCurrent = idx === safeIndex
                      return (
                        <button
                          key={item.id || idx}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            goToIndex(idx)
                          }}
                          aria-label={`Go to ${item.company}`}
                          className="flex items-center justify-center min-w-[20px] min-h-[20px] sm:min-w-[24px] sm:min-h-[24px] cursor-pointer"
                        >
                          <span
                            className={cn(
                              "transition-all duration-300 leading-none text-[13px]",
                              isCurrent
                                ? "text-mode-accent-bright drop-shadow-[0_0_6px_rgba(var(--mode-glow-rgb),0.8)]"
                                : "text-white/25 hover:text-white/50"
                            )}
                          >
                            {getTabGlyph(idx, isDeep, isCurrent)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <span className="whitespace-nowrap text-[9px] font-mono text-white/45 md:hidden">View Details</span>
                  <span className="hidden md:inline-block text-[10px] font-mono text-white/40 group-hover:text-mode-accent-bright opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 pointer-events-none whitespace-nowrap">
                    View Details →
                  </span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    )
  }

  return (
    <BentoTile
      id={id}
      size={size}
      index={index}
      href="/experience"
      glowColor="amber"
      className="p-4 sm:p-5 md:p-5"
      canDeepDive={true}
      canMorph={false}
      canExpand={false}
      showMobileDetailsHint={false}
      showDetailsHint={false}
      isDragging={isDragging}
      sortableProps={sortableProps}
      deepContent={renderFace(true)}
    >
      {renderFace(false)}
    </BentoTile>
  )
}
