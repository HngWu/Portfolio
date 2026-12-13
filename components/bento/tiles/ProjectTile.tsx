"use client"

import * as React from "react"
import { BentoTile } from "../BentoTile"
import { useViewModeStore } from "@/store/useViewModeStore"
import { FolderGit2, ChevronLeft, ChevronRight } from "lucide-react"
import { cn, getTypographyClasses } from "@/lib/utils"
import { ForceMobileContext } from "../ForceMobileContext"
import { parseTileDeepDive, type ProjectContent, type ProjectItem } from "@/lib/tiles/schemas"
import type { Json } from "@/types/supabase"
import { motion, AnimatePresence, type PanInfo } from "framer-motion"
import { getTabGlyph } from "@/lib/tiles/tabCounter"

interface ProjectTileProps {
  id: string
  size: string
  index?: number
  content: ProjectContent
  deepDive?: Json
  isDragging?: boolean
  sortableProps?: Record<string, unknown>
}

const DEFAULT_PROJECT_ITEMS: ProjectItem[] = [
  {
    id: "trivia-duel",
    name: "TriviaDuel",
    description: "Real-time multiplayer trivia platform with resilient AI generation.",
    techStack: ["Next.js 16", "Gemini AI", "Redis", "SQLite"],
    category: "Web Application",
    year: "2025",
    githubUrl: "https://github.com/HngWu",
    liveUrl: "https://triviaduel.dev",
    featured: true,
    notes: "Sub-100ms synchronization for 10 players. Multi-model fallback strategy (Gemini → DeepSeek). Features Synapse V2 interactive canvas and AI-powered match roasts."
  },
  {
    id: "secure-asset",
    name: "SecureAsset",
    description: "Forensic watermarking & asset protection with LiquidGlass UI.",
    techStack: ["React 19", "Node.js", "MariaDB", "Vite"],
    category: "Cybersecurity",
    year: "2025",
    githubUrl: "https://github.com/HngWu",
    liveUrl: "https://secureasset.dev",
    featured: true,
    notes: "Supports LSB, DCT, and EXIF embedding layers. Features deep-scan integrity authentication and verifiable digital signatures. Architected as an npm monorepo."
  },
  {
    id: "lumeglass-portfolio",
    name: "LumeGlass Portfolio",
    description: "Cinematic, dark minimalist portfolio showing modern animations and 3D visual elements.",
    techStack: ["Next.js 16", "Tailwind CSS v4", "React Three Fiber", "GSAP"],
    category: "Creative Engineering",
    year: "2026",
    githubUrl: "https://github.com/HngWu/Portfolio",
    liveUrl: "https://portfolio.dev",
    featured: false,
    notes: "Implements custom GSAP timelines for bento grid navigation and R3F interactive canvas layers."
  }
]

export function ProjectTile({ id, size, index = 0, content, deepDive, isDragging, sortableProps }: ProjectTileProps) {
  const mode = useViewModeStore((state) => state.mode)
  const forceMobile = React.useContext(ForceMobileContext)
  const isMobile = React.useSyncExternalStore(
    React.useCallback((callback: () => void) => {
      const mediaQuery = window.matchMedia("(max-width: 767px)")
      mediaQuery.addEventListener("change", callback)
      return () => mediaQuery.removeEventListener("change", callback)
    }, []),
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false
  )
  const isMobileEffective = forceMobile || isMobile
  const typo = getTypographyClasses(size, false, forceMobile)
  const deepTypo = getTypographyClasses(size, true, forceMobile)
  const deep = parseTileDeepDive("project", deepDive)

  // Resolve items: prefer items array, fallback to single content fields merged with default items
  const items: ProjectItem[] = React.useMemo(() => {
    if (content.items && content.items.length > 0) return content.items
    if (deep.items && deep.items.length > 0) return deep.items
    if (content.name) {
      const singleItem: ProjectItem = {
        id: "current-proj",
        name: content.name,
        description: content.description || "",
        techStack: content.techStack || [],
        githubUrl: content.githubUrl || "",
        liveUrl: content.liveUrl || "",
        featured: content.featured || false,
        notes: deep.notes,
        year: "2025",
        category: "Project"
      }
      return [
        singleItem,
        ...DEFAULT_PROJECT_ITEMS.filter(
          (i) => i.name.toLowerCase() !== content.name.toLowerCase()
        )
      ]
    }
    return DEFAULT_PROJECT_ITEMS
  }, [content, deep])

  const [activeIndex, setActiveIndex] = React.useState(0)
  const [direction, setDirection] = React.useState(0)
  const isInteractingRef = React.useRef(false)

  // Safe index clamping
  const safeIndex = Math.min(Math.max(0, activeIndex), items.length - 1)
  const activeItem = items[safeIndex] || items[0]
  const projectSlug = (activeItem.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "")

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

  const renderMobileActionIndicator = (isDeep: boolean) => (
    <div aria-hidden="true" className="flex shrink-0 items-center gap-2">
      {items.map((item, idx) => {
        const isCurrent = idx === safeIndex
        return (
          <span
            key={item.id || idx}
            className={cn(
              "leading-none text-[11px] transition-all duration-300",
              isCurrent
                ? "text-mode-accent-bright drop-shadow-[0_0_5px_rgba(var(--mode-glow-rgb),0.7)]"
                : "text-white/25"
            )}
          >
            {getTabGlyph(idx, isDeep, isCurrent)}
          </span>
        )
      })}
    </div>
  )

  // Swipe / Drag Gestures
  const handleDragStart = () => {
    isInteractingRef.current = true
  }

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setTimeout(() => {
      isInteractingRef.current = false
    }, 100)

    const offsetThreshold = 40
    const velocityThreshold = 250

    if (info.offset.x < -offsetThreshold || info.velocity.x < -velocityThreshold) {
      goToNext()
    } else if (info.offset.x > offsetThreshold || info.velocity.x > velocityThreshold) {
      goToPrev()
    }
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

  const renderFace = (isDeep: boolean) => {
    const currentTypo = isDeep ? deepTypo : typo
    const accentIconClass = isDeep ? "text-mode-accent-bright" : "text-[var(--mode-secondary-amethyst)]"
    const badgeClass = isDeep
      ? "font-mono text-[9px] px-2 py-0.5 rounded-full bg-mode-accent/10 border border-mode-accent/20 text-mode-accent-bright font-semibold uppercase tracking-wider truncate whitespace-nowrap max-w-[120px] sm:max-w-[150px] shrink"
      : "font-mono text-[9px] px-2 py-0.5 rounded-full bg-mode-accent/10 border border-mode-accent/20 text-mode-accent-bright font-semibold uppercase tracking-wider truncate whitespace-nowrap max-w-[120px] sm:max-w-[150px] shrink"
    const headingClass = isDeep
      ? cn(deepTypo.heading, "font-mono tracking-tight font-bold text-lg sm:text-xl md:text-xl text-white/90 line-clamp-1 leading-tight mb-1")
      : "font-display text-lg sm:text-xl font-medium text-white/90 tracking-tight mb-1 line-clamp-1 leading-tight"
    const bodyClass = isDeep
      ? cn(deepTypo.body, "font-mono text-white/60 text-xs sm:text-sm font-normal line-clamp-2 leading-relaxed mb-0")
      : cn(typo.body, "text-white/60 text-xs sm:text-sm font-normal line-clamp-2 leading-relaxed mb-0")
    return (
      <div
        role="region"
        aria-label="Projects carousel"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="relative flex flex-col h-full w-full outline-none focus-visible:ring-1 focus-visible:ring-mode-accent rounded-xl"
      >
        {/* Top Header with Category badge and Desktop Controls */}
        <div className="flex items-center justify-between mb-2 shrink-0 relative z-30">
          <div className="flex items-center gap-2 min-w-0 shrink">
            <span className={cn(currentTypo.meta, "text-white/40 uppercase tracking-widest flex items-center gap-1.5 shrink-0")}>
              <FolderGit2 className={cn(currentTypo.icon, accentIconClass)} aria-hidden="true" />
              Projects
            </span>
            {activeItem.category && (
              <span
                title={activeItem.category}
                className={cn("hidden sm:inline-flex", badgeClass)}
              >
                {activeItem.category}
              </span>
            )}
            <span className="shrink-0 border-l border-white/10 pl-2 font-mono text-[9px] sm:text-[10px] text-white/40">
              {activeItem.year || "2025"}
            </span>
          </div>

          {/* Desktop Controls */}
          <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center bg-white/[0.04] border border-white/10 rounded-lg p-0.5 shadow-sm">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  goToPrev()
                }}
                aria-label="Previous project"
                title="Previous project (Swipe Right / Left Arrow)"
                className={cn(
                  "p-1.5 rounded transition-colors active:scale-95 min-w-[28px] min-h-[28px] flex items-center justify-center cursor-pointer",
                  isDeep ? "hover:bg-white/10 hover:text-mode-accent-bright text-white/50" : "hover:bg-white/10 hover:text-lume-primary text-white/50"
                )}
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
              </button>
              <div className="w-[1px] h-3 bg-white/10" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  goToNext()
                }}
                aria-label="Next project"
                title="Next project (Swipe Left / Right Arrow)"
                className={cn(
                  "p-1.5 rounded transition-colors active:scale-95 min-w-[28px] min-h-[28px] flex items-center justify-center cursor-pointer",
                  isDeep ? "hover:bg-white/10 hover:text-mode-accent-bright text-white/50" : "hover:bg-white/10 hover:text-lume-primary text-white/50"
                )}
              >
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* 3D Stack Container */}
        <div className="relative flex-1 w-full min-h-0 flex flex-col justify-between">
          {/* Active Card Surface with Framer Motion Drag & Transitions */}
          <AnimatePresence custom={direction} mode="popLayout">
            <motion.div
              key={`${isDeep ? "deep" : "qp"}-${activeItem.id || safeIndex}`}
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
              onDragEnd={handleDragEnd}
              className="relative z-10 flex flex-col justify-between h-full w-full cursor-grab active:cursor-grabbing touch-pan-y min-h-0"
            >
              <div className="select-none">
                <h3 className={headingClass}>
                  {activeItem.name}
                </h3>
                <p className={bodyClass}>
                  {activeItem.description}
                </p>
                <p className="mt-1.5 text-[11px] font-mono text-white/40 tracking-wide">{activeItem.year || "2025"}</p>
              </div>

              {/* Bottom Bar: project counter left, View Details right */}
              <div className="mt-auto pt-2.5 flex items-center justify-between gap-1.5 border-t border-white/5 select-none shrink-0">
                <div className="flex min-w-0 shrink-0 items-center">
                  <div className="md:hidden">{renderMobileActionIndicator(isDeep)}</div>
                  <div
                    className="hidden items-center gap-2 md:flex"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {items.map((item, idx) => {
                      const isCurrent = idx === safeIndex
                      return (
                        <button
                          key={item.id || idx}
                          type="button"
                          aria-current={isCurrent ? "true" : undefined}
                          onClick={(e) => {
                            e.stopPropagation()
                            goToIndex(idx)
                          }}
                          aria-label={`Go to ${item.name}`}
                          title={item.category ? `${item.name} · ${item.category}` : item.name}
                          className="flex items-center justify-center min-w-[20px] min-h-[20px] cursor-pointer"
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
                </div>
                <span className="ml-auto whitespace-nowrap text-[9px] font-mono text-white/45 md:hidden">View Details</span>
                <span className="ml-auto hidden text-[10px] font-mono text-white/40 group-hover:text-mode-accent-bright opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap md:inline-block">
                  View Details →
                </span>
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
      href="/projects"
      glowColor="blue"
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
