"use client"

import * as React from "react"
import { cn, getSizeClasses } from "@/lib/utils"
import { GlassCard } from "@/components/ui/GlassCard"
import { ForceMobileContext } from "./ForceMobileContext"
import { usePageTransition } from "@/hooks/usePageTransition"
import { useViewModeStore } from "@/store/useViewModeStore"
import { useNavigationStore } from "@/store/useNavigationStore"
import { useHoverStore } from "@/store/useHoverStore"
import { useThemeStore } from "@/store/useThemeStore"
import { usePerformanceStore } from "@/store/usePerformanceStore"
import { getThemeAccentStyle } from "@/lib/apply-theme"
import { sanitizeHref } from "@/lib/utils/safe-url"
import { motion, useReducedMotion } from "framer-motion"

interface BentoTileProps {
  id: string
  size: string // Base size like '4x2'
  index?: number
  href?: string
  glowColor?: "mint" | "blue" | "pink" | "amber" | "none"
  className?: string
  wrapperClassName?: string
  children: React.ReactNode // Usually the Quick Pitch content
  deepContent?: React.ReactNode // Content for the back of the card
  isDragging?: boolean
  sortableProps?: Record<string, unknown>
  canDeepDive?: boolean
  canMorph?: boolean
  canExpand?: boolean
  showMobileDetailsHint?: boolean
  showDetailsHint?: boolean
  layout?: boolean | "position" | "size"
  noPadding?: boolean
  forceFullHeight?: boolean
}

function subscribeMobile(callback: () => void) {
  const mediaQuery = window.matchMedia("(max-width: 767px)")
  mediaQuery.addEventListener("change", callback)
  return () => mediaQuery.removeEventListener("change", callback)
}
function getMobileSnapshot() {
  return window.matchMedia("(max-width: 767px)").matches
}
function getMobileServerSnapshot() {
  return false
}

export function BentoTile({
  id,
  size,
  href,
  glowColor = "none",
  className,
  wrapperClassName,
  children,
  deepContent,
  isDragging,
  sortableProps,
  canDeepDive = true,
  canMorph = true,
  canExpand = true,
  showMobileDetailsHint = true,
  showDetailsHint = true,
  layout = true,
  noPadding = false,
  forceFullHeight: _forceFullHeight = false,
}: BentoTileProps) {
  const { navigateWithTransition } = usePageTransition()
  const prefersReducedMotion = useReducedMotion()
  const mode = useViewModeStore((state) => state.mode)
  const quickTheme = useThemeStore((state) => state.getThemeForMode("quick"))
  const deepTheme = useThemeStore((state) => state.getThemeForMode("deep"))
  const quickAccentStyle = React.useMemo(() => getThemeAccentStyle(quickTheme, "quick"), [quickTheme])
  const deepAccentStyle = React.useMemo(() => getThemeAccentStyle(deepTheme, "deep"), [deepTheme])
  const setHoveredTile = useHoverStore((state) => state.setHoveredTile)
  const enableBackgroundFx = usePerformanceStore((state) => state.enableBackgroundFx)
  const tileSurfaceStyle: React.CSSProperties = React.useMemo(
    () => ({
      backgroundColor: enableBackgroundFx
        ? "color-mix(in srgb, var(--bg-surface) 76%, transparent)"
        : "var(--bg-surface)",
    }),
    [enableBackgroundFx]
  )
  const isDeepDive = mode === "deep" && canDeepDive
  const forceMobile = React.useContext(ForceMobileContext)

  const curtainState = useNavigationStore((state) => state.curtainState)
  const originTileId = useNavigationStore((state) => state.originTileId)
  const transitionDirection = useNavigationStore((state) => state.transitionDirection)
  const homeEntryMode = useNavigationStore((state) => state.homeEntryMode)

  const isDissolving =
    curtainState !== "idle" &&
    transitionDirection === "forward" &&
    originTileId !== null &&
    originTileId !== id
  const disableLayoutForTransition = curtainState !== "idle" || homeEntryMode === "return"

  const [dynamicRows, setDynamicRows] = React.useState<number | null>(null)
  const backRef = React.useRef<HTMLDivElement>(null)
  const isMobile = React.useSyncExternalStore(subscribeMobile, getMobileSnapshot, getMobileServerSnapshot)
  const isMobileOverride = forceMobile || isMobile

  const recalculateRows = React.useCallback((contentHeight: number) => {
    if (isDeepDive && canExpand && canMorph) {
      const rowHeight = 60
      const vw = typeof window !== "undefined" ? window.innerWidth : 1024
      const gap = vw >= 1280 ? 16 : vw >= 768 ? 12 : 8

      const padding = 48
      const totalHeight = contentHeight + padding
      const neededRows = Math.ceil(totalHeight / (rowHeight + gap))
      const baseRows = parseInt(size.split("x")[1]) || 1

      setDynamicRows(Math.max(baseRows, neededRows))
    } else {
      setDynamicRows(null)
    }
  }, [isDeepDive, canExpand, canMorph, size])

  React.useEffect(() => {
    if (!canMorph || !canExpand) return
    const el = backRef.current
    if (!el) return

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) {
        recalculateRows(entry.contentRect.height)
      }
    })
    observer.observe(el)
    recalculateRows(el.scrollHeight)

    const onResize = () => recalculateRows(el.scrollHeight)
    window.addEventListener("resize", onResize)

    return () => {
      observer.disconnect()
      window.removeEventListener("resize", onResize)
    }
  }, [recalculateRows, canMorph, canExpand])

  React.useEffect(() => {
    return () => {
      if (useHoverStore.getState().hoveredTileId === id) {
        useHoverStore.getState().setHoveredTile(null)
      }
    }
  }, [id])

  const spanClass = getSizeClasses(size, canExpand && isDeepDive && !dynamicRows, forceMobile)
  const safeHref = href ? sanitizeHref(href) : undefined
  const isClickable = !!safeHref && !sortableProps && !isDragging
  const hasMobileDetailsHint = isClickable && !safeHref?.startsWith("http")

  const handleClick = (event?: React.MouseEvent<HTMLElement>) => {
    if (isClickable && safeHref) {
      if (safeHref.startsWith("http") || safeHref.startsWith("mailto:") || safeHref.startsWith("tel:")) {
        window.open(safeHref, "_blank", "noopener,noreferrer")
      } else {
        const originEl = event?.currentTarget.closest("[data-id]")
        navigateWithTransition(safeHref, originEl)
      }    }
  }

  const renderStretchedNavLink = (activeFace: boolean) => {
    if (!isClickable || !safeHref) return null
    const isExternal = safeHref.startsWith("http") || safeHref.startsWith("mailto:") || safeHref.startsWith("tel:")
    return (
      <a
        href={safeHref}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        tabIndex={activeFace ? 0 : -1}
        aria-label={`View ${id.replace(/[-_]/g, " ")} details`}
        onClick={(e) => {
          e.stopPropagation()
          if (!isExternal) {
            e.preventDefault()
            handleClick(e)
          }
        }}
        className="absolute inset-0 z-[5] rounded-2xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary"
      />
    )
  }

  const clickableContentClass = isClickable
    ? "pointer-events-none [&_button]:pointer-events-auto [&_a]:pointer-events-auto [&_input]:pointer-events-auto [&_form]:pointer-events-auto"
    : undefined

  const viewDetailsHint = hasMobileDetailsHint && showDetailsHint && (
    <>
      {showMobileDetailsHint && (
        <div className="relative z-[1] mt-2 ml-auto flex shrink-0 items-center gap-1.5 text-[10px] font-mono text-white/45 md:hidden pointer-events-none select-none">
          <span>View Details</span>
          <span aria-hidden="true">→</span>
        </div>
      )}
    </>
  )

  return (
    <motion.div
      data-id={id}
      data-bento-tile={id}
      layout={isMobileOverride || prefersReducedMotion || disableLayoutForTransition ? false : layout}
      onPointerEnter={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        setHoveredTile(id, rect)
      }}
      onPointerLeave={() => {
        setHoveredTile(null)
      }}
      transition={{
        layout: { duration: prefersReducedMotion ? 0 : 0.6, ease: [0.4, 0, 0.2, 1] },
      }}
      style={{
        ...(dynamicRows ? { gridRow: `span ${dynamicRows}` } : {}),
        ...(id === "hero" || size === "4x5" ? { viewTransitionName: "hero-surface" } : {}),
      }}
      className={cn(
        spanClass,
        "h-full",
        isDragging ? "touch-none opacity-30" : "touch-pan-y",
        isDissolving && "transition-all duration-300 ease-out opacity-25 scale-[0.985] pointer-events-none",
        wrapperClassName
      )}
      {...sortableProps}
    >
      <div data-tile-settle className="w-full h-full">
      <motion.div
        animate={{
          rotateY: isDeepDive ? 180 : 0,
          z: prefersReducedMotion ? 0 : isDeepDive ? [0, 24, 0] : [0, 24, 0],
        }}
        transition={{
          rotateY: {
            duration: prefersReducedMotion ? 0 : 0.7,
            delay: 0,
            ease: [0.34, 1.25, 0.64, 1],
          },
          z: {
            duration: prefersReducedMotion ? 0 : 0.7,
            delay: 0,
            ease: [0.34, 1.25, 0.64, 1],
          },
        }}
        className="relative w-full h-full preserve-3d perspective-[1200px]"
      >
        {/* Front Face (Quick Pitch) */}
        <div
          style={quickAccentStyle as React.CSSProperties}
          className={cn(
            "absolute inset-0 h-full w-full backface-hidden preserve-3d transition-all duration-300",
            isDeepDive ? "pointer-events-none z-0 opacity-0" : "pointer-events-auto z-10 opacity-100"
          )}
        >
          <GlassCard
            glowColor={glowColor}
            onClick={handleClick}
            interactive={!isDragging && !isDeepDive}
            isActive={!isDeepDive}
            style={tileSurfaceStyle}
            className={cn(
              noPadding ? "p-0" : "p-4 md:p-6",
              "relative flex flex-col w-full h-full group",
              isClickable && "cursor-pointer",
              className
            )}
          >
            {renderStretchedNavLink(!isDeepDive)}
            <div className={cn("relative z-10 flex min-h-0 flex-1 flex-col w-full", clickableContentClass)}>
              {children}
            </div>
            {viewDetailsHint}
          </GlassCard>
        </div>

        {/* Back Face (Deep Dive) — only mounted for tiles that actually flip */}
        {canDeepDive && (
        <div
          style={deepAccentStyle as React.CSSProperties}
          className={cn(
            "absolute inset-0 h-full w-full backface-hidden rotate-y-180 preserve-3d transition-all duration-300",
            isDeepDive ? "pointer-events-auto z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
          )}
        >
          <GlassCard
            glowColor={glowColor}
            onClick={handleClick}
            interactive={!isDragging && isDeepDive}
            isActive={isDeepDive}
            style={tileSurfaceStyle}
            className={cn(
              noPadding ? "p-0" : "p-4 md:p-6",
              "relative flex flex-col w-full h-full group",
              isClickable && "cursor-pointer",
              className
            )}
          >
            {renderStretchedNavLink(isDeepDive)}
            <div
              ref={backRef}
              className={cn(
                "relative z-10 min-h-0 flex-1 w-full",
                clickableContentClass,
                canMorph ? "h-fit" : "h-full flex flex-col flex-1"
              )}
            >
              {deepContent || (
                <div className="flex flex-col h-full justify-center items-center text-center opacity-40 italic">
                  <span className="text-xs font-mono uppercase tracking-widest">Enhanced Insight</span>
                  <p className="text-[10px] mt-2">Deep dive content coming soon.</p>
                </div>
              )}
            </div>
            {viewDetailsHint}
          </GlassCard>
        </div>
        )}
      </motion.div>
      </div>
    </motion.div>
  )
}
