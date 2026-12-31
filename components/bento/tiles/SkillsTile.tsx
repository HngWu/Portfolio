"use client"

import * as React from "react"
import { BentoTile } from "../BentoTile"
import { cn, getTypographyClasses } from "@/lib/utils"
import { ForceMobileContext } from "../ForceMobileContext"
import { Cpu } from "lucide-react"
import type { SkillContent } from "@/lib/tiles/schemas"
import { MiniAstrolabeGraphic } from "./MiniAstrolabeGraphic"

interface SkillsTileProps {
  id: string
  size: string
  index?: number
  content: SkillContent
  isDragging?: boolean
  sortableProps?: Record<string, unknown>
}

const DEFAULT_TAGS = [
  "Java",
  "Spring Boot",
  "Next.js 16",
  "TypeScript",
  "Three.js",
  "Docker",
  "Go",
]

const TAG_TO_STAR_MAP: Record<string, string> = {
  "Java": "enterprise-backend",
  "Spring Boot": "enterprise-backend",
  "MariaDB": "enterprise-backend",
  "Next.js 16": "web-architecture",
  "Next.js": "web-architecture",
  "TypeScript": "web-architecture",
  "React 19": "web-architecture",
  "Three.js": "creative-tech",
  "GSAP": "creative-tech",
  "GLSL": "creative-tech",
  "Docker": "cloud-devops",
  "OpenShift": "cloud-devops",
  "Kubernetes": "cloud-devops",
  "Jenkins": "cloud-devops",
  "Go": "distributed-systems",
  "Distributed Systems": "distributed-systems",
  "Algorithms": "core-cs",
  "Core CS": "core-cs",
}

export function SkillsTile({ id, size, index = 0, content, isDragging, sortableProps }: SkillsTileProps) {
  const forceMobile = React.useContext(ForceMobileContext)
  const typo = getTypographyClasses(size, false, forceMobile)
  const deepTypo = getTypographyClasses(size, true, forceMobile)

  const [hoveredTagOrStar, setHoveredTagOrStar] = React.useState<string | null>(null)

  const renderHeader = (isDeep: boolean) => {
    const currentTypo = isDeep ? deepTypo : typo
    const accentIconClass = isDeep ? "text-mode-accent-bright" : "text-[var(--mode-secondary-amethyst)]"

    return (
      <div className="flex items-center justify-between mb-2 select-none shrink-0">
        <div className="flex items-center gap-1.5">
          <span className={cn(currentTypo.meta, "text-white/40 uppercase tracking-widest flex items-center gap-1.5")}>
            <Cpu className={cn(currentTypo.icon, accentIconClass)} aria-hidden="true" />
            Technical Skills
          </span>
        </div>
      </div>
    )
  }

  const contentTags = content?.tags
  const tags = React.useMemo(() => {
    if (contentTags && contentTags.length > 0) {
      return Array.from(new Set([...DEFAULT_TAGS, ...contentTags]))
    }
    return DEFAULT_TAGS
  }, [contentTags])

  const renderBadges = (isDeep: boolean = false) => (
    <div className="flex flex-wrap gap-1.5 sm:gap-2 my-2 sm:my-2.5" role="toolbar" aria-label="Skill badges">
      {tags.slice(0, 11).map((tag) => {
        const starId = TAG_TO_STAR_MAP[tag]
        const isActive = hoveredTagOrStar && starId === hoveredTagOrStar

        return (
          <button
            type="button"
            key={tag}
            onMouseEnter={() => {
              if (starId) {
                setHoveredTagOrStar(starId)
              }
            }}
            onMouseLeave={() => setHoveredTagOrStar(null)}
            onFocus={() => {
              if (starId) {
                setHoveredTagOrStar(starId)
              }
            }}
            onBlur={() => setHoveredTagOrStar(null)}
            className={cn(
              "inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-medium tracking-wide transition-all duration-200 cursor-pointer select-none outline-none focus-visible:ring-1",
              isActive
                ? (isDeep
                    ? "bg-mode-accent/20 border border-mode-accent-bright text-white shadow-[0_0_10px_rgba(var(--mode-glow-rgb),0.4)] scale-105"
                    : "bg-mode-accent/15 border border-[var(--mode-secondary-amethyst)] text-white shadow-[0_0_10px_rgba(var(--mode-glow-rgb),0.3)] scale-105")
                : "bg-white/5 border border-white/10 text-white/80 hover:border-white/30 hover:bg-white/10"
            )}
          >
            {tag}
          </button>
        )
      })}
      {tags.length > 11 && (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-mono text-white/40 bg-white/[0.02] border border-white/5">
          +{tags.length - 11} more
        </span>
      )}
    </div>
  )

  return (
    <BentoTile
      id={id}
      size={size}
      index={index}
      href="/skills"
      glowColor="blue"
      className="p-4 sm:p-5 md:p-5"
      isDragging={isDragging}
      sortableProps={sortableProps}
      canDeepDive={true}
      canMorph={false}
      canExpand={false}
      deepContent={
        /* Deep Dive: Tech-Themed Architecture & Stack */
        <div className="flex h-full w-full flex-col">
          <div className="flex min-h-0 w-full flex-1 flex-col">
            {/* Header */}
            {renderHeader(true)}

            {/* Center: Tech-Themed Mini Astrolabe Graphic */}
            <div className="flex w-full flex-1 items-center justify-center py-1 min-h-[7rem] sm:min-h-[7.5rem] md:min-h-[8rem]">
              <MiniAstrolabeGraphic
                mode="deep"
                activeStarId={hoveredTagOrStar}
                onHoverStar={setHoveredTagOrStar}
                className="h-full min-h-[7rem] max-h-40 sm:min-h-[7.5rem] md:min-h-[8rem]"
              />
            </div>

            {/* Skill Tag Badges */}
            {renderBadges(true)}
          </div>

        </div>
      }
    >
      {/* Quick-Pitch: Header + Mini Astrolabe Graphic + Interactive Badges */}
      <div className="flex h-full w-full flex-col">
        <div className="flex min-h-0 w-full flex-1 flex-col">
          {/* Header */}
          {renderHeader(false)}

          {/* Center: Interactive Mini Astrolabe Graphic */}
          <div className="flex w-full flex-1 items-center justify-center py-1 min-h-[7rem] sm:min-h-[7.5rem] md:min-h-[8rem]">
            <MiniAstrolabeGraphic
              mode="quick"
              activeStarId={hoveredTagOrStar}
              onHoverStar={setHoveredTagOrStar}
              className="h-full min-h-[7rem] max-h-40 sm:min-h-[7.5rem] md:min-h-[8rem]"
            />
          </div>

          {/* Skill Tag Badges */}
          {renderBadges(false)}
        </div>

      </div>
    </BentoTile>
  )
}
