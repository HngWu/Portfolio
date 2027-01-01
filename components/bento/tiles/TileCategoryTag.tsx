"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface TileCategoryTagProps {
  label?: string | null
  className?: string
}

/**
 * Refined pill badge displayed beside bento tile header labels.
 */
export function TileCategoryTag({ label, className }: TileCategoryTagProps) {
  if (!label) return null

  return (
    <span
      title={label}
      className={cn(
        "hidden sm:inline-flex items-center gap-1.5 h-5 px-2.5 rounded-full",
        "bg-mode-accent/[0.08] border border-mode-accent/25 text-mode-accent-bright/95",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-sm",
        "max-w-[140px] sm:max-w-[165px] lg:max-w-[190px] min-w-0 shrink",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="size-1 rounded-full bg-mode-accent-bright shrink-0 shadow-[0_0_6px_rgba(var(--mode-glow-rgb),0.8)]"
      />
      <span className="font-mono text-[9.5px] leading-none font-medium uppercase tracking-[0.08em] truncate">
        {label}
      </span>
    </span>
  )
}
