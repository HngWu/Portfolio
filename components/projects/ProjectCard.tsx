"use client"

import * as React from "react"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { sanitizeHref } from "@/lib/utils/safe-url"
import type { ProjectItemData } from "@/lib/projects/types"
import type { CardTransform3D } from "@/lib/projects/layoutMath"
import { useViewModeStore } from "@/store/useViewModeStore"
import {
  Star,
  GitFork,
  ExternalLink,
  Github,
  Sparkles,
  Maximize2,
} from "lucide-react"

interface ProjectCardProps {
  project: ProjectItemData
  transform: CardTransform3D
  isFocused: boolean
  isAdjacent: boolean
  onClick: () => void
  onOpenCaseStudy: () => void
  index: number
  totalCount: number
  variant?: "stage" | "grid"
}

export function ProjectCard({
  project,
  transform,
  isFocused,
  isAdjacent,
  onClick,
  onOpenCaseStudy,
  variant = "stage",
}: ProjectCardProps) {
  const mode = useViewModeStore((s) => s.mode)
  const isDeepDive = mode === "deep"
  const isGridVariant = variant === "grid"

  const cardRef = React.useRef<HTMLElement>(null)
  const videoRef = React.useRef<HTMLVideoElement>(null)

  const [sheen, setSheen] = React.useState({ x: 0, y: 0 })
  const [isHovered, setIsHovered] = React.useState(false)
  const [imageError, setImageError] = React.useState(false)

  React.useEffect(() => {
    if (!videoRef.current) return
    if (isFocused || isAdjacent) {
      videoRef.current.play().catch(() => {})
    } else {
      videoRef.current.pause()
    }
  }, [isFocused, isAdjacent])

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    setSheen({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  const langColor = project.languageColor || "var(--lume-secondary, #4A8FFF)"

  const statusStyles: Record<string, string> = {
    Shipped: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
    "In progress": "bg-sky-500/10 border-sky-500/30 text-sky-400",
    Archived: "bg-zinc-500/10 border-zinc-500/30 text-zinc-400",
  }

  const statusBadgeClass =
    statusStyles[project.status] || "bg-white/10 border-white/20 text-white/70"

  const sparkPoints = React.useMemo(() => {
    const data = project.sparkline || [5, 8, 12, 10, 15, 14, 18, 12, 16, 20]
    const max = Math.max(...data, 1)
    const width = 80
    const height = 24
    return data
      .map((val, i) => {
        const x = (i / (data.length - 1)) * width
        const y = height - (val / max) * height
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(" ")
  }, [project.sparkline])

  const cardTransformStyle: React.CSSProperties = isGridVariant
    ? {
        borderColor: isFocused ? `${langColor}55` : "rgba(255, 255, 255, 0.08)",
        boxShadow: isFocused
          ? `0 20px 50px rgba(0, 0, 0, 0.7), 0 0 28px ${langColor}26`
          : "0 14px 36px rgba(0, 0, 0, 0.55)",
      }
    : {
        transform: `translate3d(${transform.x.toFixed(1)}px, ${transform.y.toFixed(1)}px, ${transform.z.toFixed(1)}px) scale(${transform.scale.toFixed(3)})`,
        opacity: transform.opacity,
        filter: `saturate(${transform.saturation.toFixed(2)})`,
        zIndex: transform.zIndex,
        borderColor: isFocused ? `${langColor}55` : "rgba(255, 255, 255, 0.08)",
        boxShadow: isFocused
          ? `0 24px 60px rgba(0, 0, 0, 0.75), 0 0 35px ${langColor}33`
          : "0 16px 40px rgba(0, 0, 0, 0.6)",
        transition:
          "opacity 0.25s ease, filter 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease",
      }

  const handlePrimaryClick = () => {
    if (isGridVariant || isFocused) {
      onOpenCaseStudy()
    } else {
      onClick()
    }
  }

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={cardTransformStyle}
      className={cn(
        "group rounded-2xl select-none bg-[#0e0f14]/94 backdrop-blur-xl border flex flex-col overflow-hidden transition-colors",
        isGridVariant
          ? "relative w-full h-full min-h-[460px] hover:border-white/20"
          : "absolute w-[clamp(310px,46vw,440px)] h-[clamp(380px,52vh,510px)] will-change-transform",
        !isFocused && !isGridVariant && "hover:border-white/20"
      )}
    >
      {/* Stretched Accessible Card Button (prevents nested button/a elements) */}
      <button
        type="button"
        onClick={handlePrimaryClick}
        aria-label={`${project.name}, ${project.status} project. ${
          isGridVariant || isFocused
            ? "Open case study"
            : "Focus project card"
        }`}
        aria-current={isFocused ? "true" : undefined}
        className="absolute inset-0 z-10 rounded-2xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--lume-secondary)]"
      />

      {/* Dynamic Cursor Sheen Reflection */}
      {(isFocused || isGridVariant) && isHovered && (
        <div
          style={{
            background: `radial-gradient(circle at ${sheen.x}px ${sheen.y}px, rgba(255, 255, 255, 0.12) 0%, transparent 55%)`,
          }}
          className="absolute inset-0 pointer-events-none z-30 transition-opacity duration-200"
        />
      )}

      {/* Top Accent Neon Glow Line tinted with Language Color */}
      <div
        style={{
          background: `linear-gradient(90deg, transparent, ${langColor}, transparent)`,
        }}
        className={cn(
          "absolute top-0 inset-x-0 h-[2px] transition-opacity duration-300 z-20 pointer-events-none",
          isFocused || isGridVariant ? "opacity-100" : "opacity-30"
        )}
      />

      {/* Media Preview Header */}
      <div className="relative w-full h-[155px] sm:h-[185px] bg-black/40 overflow-hidden flex-shrink-0 border-b border-white/5 pointer-events-none">
        {project.previewVideo ? (
          <video
            ref={videoRef}
            src={project.previewVideo}
            poster={project.previewImage}
            muted
            loop
            playsInline
            className="w-full h-full object-cover opacity-80"
          />
        ) : project.previewImage && !imageError ? (
          <Image
            src={project.previewImage}
            alt={project.name || "Project Preview"}
            fill
            sizes="(max-width: 640px) 320px, (max-width: 1024px) 380px, 420px"
            className="object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
            onError={() => setImageError(true)}
          />
        ) : (
          <div
            style={{
              background: `radial-gradient(ellipse at 70% 30%, ${langColor}22 0%, rgba(10,12,18,0.95) 70%)`,
            }}
            className="w-full h-full flex flex-col justify-end p-4"
          >
            <div className="font-mono text-[10px] uppercase tracking-widest text-white/35">
              {isDeepDive ? project.repo : project.language || "Code Repository"}
            </div>
          </div>
        )}

        {/* Media Overlay Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider font-semibold border backdrop-blur-md",
              statusBadgeClass
            )}
          >
            {project.status}
          </span>

          {project.featured && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono tracking-wider bg-amber-500/15 border border-amber-500/30 text-amber-400 backdrop-blur-md">
              <Sparkles className="size-2.5" />
              <span>Featured</span>
            </span>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0e0f14] to-transparent pointer-events-none" />
      </div>

      {/* Card Content Body */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between overflow-hidden pointer-events-none">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <span
                style={{ backgroundColor: langColor }}
                className="w-2 h-2 rounded-full inline-block shadow-[0_0_6px_currentColor]"
              />
              <span className="font-mono text-[11px] text-white/70">
                {project.language || "TypeScript"}
              </span>
            </div>

            {project.sparkline && (
              <div
                className="flex items-center gap-1.5 opacity-60"
                title="Recent Commit Activity"
              >
                <svg width="80" height="24" className="overflow-visible" aria-hidden="true">
                  <polyline
                    fill="none"
                    stroke={langColor}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={sparkPoints}
                  />
                </svg>
              </div>
            )}
          </div>

          <h3 className="text-xl sm:text-2xl font-display font-medium text-white tracking-tight leading-snug line-clamp-1">
            {project.name}
          </h3>

          <p className="text-xs sm:text-[13px] text-white/65 leading-relaxed mt-2 line-clamp-3">
            {project.description}
          </p>

          {isDeepDive && project.caseStudy?.keyTechnicalDecision && (
            <p className="text-[11px] font-mono text-mode-accent-bright/85 mt-2.5 line-clamp-2 border-l-2 border-mode-accent/40 pl-2">
              {project.caseStudy.keyTechnicalDecision}
            </p>
          )}

          {/* Tech Stack Chips */}
          <div className="flex flex-wrap gap-1.5 mt-3 max-h-[52px] overflow-hidden">
            {project.techStack.slice(0, isDeepDive ? 5 : 3).map((tech) => (
              <span
                key={tech}
                className="px-2 py-0.5 rounded text-[9px] font-mono bg-white/[0.04] border border-white/8 text-white/55"
              >
                {tech}
              </span>
            ))}
            {project.techStack.length > (isDeepDive ? 5 : 3) && (
              <span className="text-[9px] font-mono text-white/35 self-center">
                +{project.techStack.length - (isDeepDive ? 5 : 3)}
              </span>
            )}
          </div>
        </div>

        {/* Footer: Live Metrics, Links & Expand Action */}
        <div className="pt-3 border-t border-white/5 flex items-center justify-between mt-auto">
          <div className="flex items-center gap-3 text-[11px] font-mono text-white/50">
            <span className="flex items-center gap-1" title="GitHub Stars">
              <Star className="size-3 text-amber-400" />
              <span>{project.stars}</span>
            </span>
            <span className="flex items-center gap-1" title="Forks">
              <GitFork className="size-3 text-white/40" />
              <span>{project.forks}</span>
            </span>
          </div>

          {/* Interactive Child Links (elevated above stretched button) */}
          <div className="relative z-20 flex items-center gap-2 pointer-events-auto">
            {sanitizeHref(project.githubUrl) && (
              <a
                href={sanitizeHref(project.githubUrl)}
                target="_blank"
                rel="noopener noreferrer"
                title={`View ${project.name} GitHub Repository`}
                aria-label={`View ${project.name} GitHub Repository`}
                className="p-1.5 rounded-lg border border-white/5 bg-white/[0.02] text-white/50 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Github className="size-3.5" />
              </a>
            )}

            {sanitizeHref(project.liveUrl) && (
              <a
                href={sanitizeHref(project.liveUrl)}
                target="_blank"
                rel="noopener noreferrer"
                title={`Open ${project.name} Live Deployment`}
                aria-label={`Open ${project.name} Live Deployment`}
                className="p-1.5 rounded-lg border border-white/5 bg-white/[0.02] text-white/50 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ExternalLink className="size-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={onOpenCaseStudy}
              title={`Open ${project.name} Case Study`}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase tracking-wider font-semibold border transition-all cursor-pointer",
                isFocused || isGridVariant
                  ? "bg-white/10 border-white/20 text-white hover:bg-white/20"
                  : "bg-white/5 border-white/5 text-white/50 hover:text-white"
              )}
            >
              <span>Case Study</span>
              <Maximize2 className="size-2.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
