"use client"

import * as React from "react"
import { BentoTile } from "../BentoTile"
import { cn, getTypographyClasses } from "@/lib/utils"
import { ForceMobileContext } from "../ForceMobileContext"
import { sanitizeHref } from "@/lib/utils/safe-url"
import { Mail, Github, Linkedin, Check, Copy } from "lucide-react"

import type { ContactContent } from "@/lib/tiles/schemas"

interface ContactTileProps {
  id: string
  size: string
  index?: number
  content: ContactContent
  deepDive?: unknown
  isDragging?: boolean
  sortableProps?: Record<string, unknown>
}

export function ContactTile({
  id,
  size,
  index = 0,
  content,
  isDragging,
  sortableProps
}: ContactTileProps) {
  const { email, github, linkedin, telegram } = content
  const forceMobile = React.useContext(ForceMobileContext)
  const typo = getTypographyClasses(size, false, forceMobile)

  const [copied, setCopied] = React.useState(false)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  // Dynamic social links with safe URL validation & production defaults
  const linkedinUrl = sanitizeHref(linkedin) || "https://www.linkedin.com/in/tan-hng-wu-8ab093262/"
  const telegramUrl = sanitizeHref(telegram)
  const githubUrl = sanitizeHref(github) || "https://github.com/HngWu"

  const handleCopy = (e: React.SyntheticEvent) => {
    e.stopPropagation()
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(email).catch(() => {})
    }
    setCopied(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 2000)
  }

  const renderEmailContainer = () => (
    <button
      type="button"
      aria-label="Copy email address"
      onClick={handleCopy}
      className="w-full text-left group/email flex items-center justify-between p-4 bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-mode-accent/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-mode-accent rounded-2xl cursor-pointer transition-all duration-300"
    >
      <div className="flex flex-col gap-1 min-w-0 pr-3">
        <span className={cn("text-white/90 font-mono font-medium text-sm md:text-base leading-tight break-all selection:bg-mode-accent selection:text-black")}>
          {email}
        </span>
      </div>
      <div className="shrink-0 p-2.5 bg-white/5 rounded-xl border border-white/5 group-hover/email:border-mode-accent/30 group-focus-visible/email:border-mode-accent/30 transition-all flex items-center justify-center relative">
        {copied ? (
          <Check className="size-4 text-mode-accent-bright animate-in zoom-in-75 duration-200" aria-hidden="true" />
        ) : (
          <>
            <Copy className="size-4 text-white/55 group-hover/email:text-mode-accent-bright group-hover/email:scale-105 transition-all" aria-hidden="true" />
            <span className="absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/email:opacity-100 group-focus-visible/email:opacity-100 font-mono text-[8px] uppercase text-mode-accent-bright bg-black/85 border border-mode-accent/30 px-2 py-0.5 rounded shadow-lg tracking-widest transition-all duration-300 pointer-events-none whitespace-nowrap scale-90 group-hover/email:scale-100 translate-y-1 group-hover/email:translate-y-0 backdrop-blur-sm z-50">
              Click to Copy
            </span>
          </>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? "Email copied to clipboard" : ""}
      </span>
    </button>
  )

  const renderSocialCapsules = () => (
    <div className="flex flex-wrap gap-2 mt-auto pt-3 border-t border-white/5 select-none shrink-0">
      <a 
        href={linkedinUrl} 
        target="_blank" 
        rel="noopener noreferrer"
        aria-label="LinkedIn profile (opens in new tab)"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="group/link inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-mode-accent/30 transition-all font-mono text-[10px] text-white/60 hover:text-mode-accent-bright shadow-sm cursor-pointer"
      >
        <Linkedin className="size-3.5 group-hover/link:scale-105 transition-transform" aria-hidden="true" />
        <span>LinkedIn</span>
      </a>

      {telegramUrl && (
        <a 
          href={telegramUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          aria-label="Telegram profile (opens in new tab)"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="group/link inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-mode-accent/30 transition-all font-mono text-[10px] text-white/60 hover:text-mode-accent-bright shadow-sm cursor-pointer"
        >
          <svg 
            className="size-3.5 fill-current text-white/40 group-hover/link:text-mode-accent-bright group-hover/link:scale-105 transition-transform" 
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8l-1.68 7.92c-.12.56-.46.7-.93.43l-2.58-1.9-1.24 1.2c-.14.14-.25.25-.52.25l.19-2.63 4.78-4.32c.21-.18-.05-.29-.32-.1l-5.91 3.72-2.55-.8c-.55-.17-.56-.55.12-.82l9.95-3.84c.46-.17.87.11.71.89z" />
          </svg>
          <span>Telegram</span>
        </a>
      )}

      <a 
        href={githubUrl} 
        target="_blank" 
        rel="noopener noreferrer"
        aria-label="GitHub profile (opens in new tab)"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="group/link inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-mode-accent/30 transition-all font-mono text-[10px] text-white/60 hover:text-mode-accent-bright shadow-sm cursor-pointer"
      >
        <Github className="size-3.5 group-hover/link:scale-105 transition-transform" aria-hidden="true" />
        <span>GitHub</span>
      </a>
    </div>
  )

  const renderContent = () => (
    <div className="flex flex-col h-full w-full justify-between select-none">
      <div className="flex-1 min-h-0 flex flex-col justify-start">
        <div className="flex items-center justify-between mb-3.5 shrink-0 select-none">
          <div className="flex items-center gap-1.5">
            <Mail className="size-3.5 text-white/55" aria-hidden="true" />
            <span className={cn(typo.meta, "text-white/55 uppercase tracking-[0.15em] font-mono text-[10px]")}>
              Contact Me
            </span>
          </div>
        </div>

        <div className="my-auto py-1">
          {renderEmailContainer()}
        </div>
      </div>

      {renderSocialCapsules()}
    </div>
  )

  return (
    <BentoTile
      id={id}
      size={size}
      index={index}
      glowColor="mint"
      isDragging={isDragging}
      sortableProps={sortableProps}
      canDeepDive={true}
      canMorph={false}
      canExpand={false}
      deepContent={renderContent()}
    >
      {renderContent()}
    </BentoTile>
  )
}
