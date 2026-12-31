"use client"

import * as React from "react"
import type { ExperienceStackItem } from "@/types/skills-architecture"
import { usePageTransition } from "@/hooks/usePageTransition"
import { sanitizeHref } from "@/lib/utils/safe-url"
import { Briefcase, X, ArrowUpRight, AlertCircle } from "lucide-react"

interface ExperienceStackDrawerProps {
  items: ExperienceStackItem[]
  isOpen: boolean
  onClose: () => void
}

export function ExperienceStackDrawer({
  items,
  isOpen,
  onClose,
}: ExperienceStackDrawerProps) {
  const { navigateWithTransition } = usePageTransition()
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const previousFocusRef = React.useRef<HTMLElement | null>(null)

  React.useEffect(() => {
    if (!isOpen) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    const timer = setTimeout(() => dialogRef.current?.focus(), 30)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("keydown", onKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [isOpen, onClose])

  const grouped = React.useMemo(() => {
    const map = new Map<string, ExperienceStackItem[]>()
    for (const item of items) {
      const list = map.get(item.category) ?? []
      list.push(item)
      map.set(item.category, list)
    }
    return Array.from(map.entries())
  }, [items])

  if (!isOpen || items.length === 0) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Additional Experience Stack"
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-sm cursor-pointer"
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-lg 2xl:max-w-xl flex-col border-l border-white/12 bg-[#101218] shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10 text-amber-300">
              <Briefcase className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white">
                Additional Experience Stack
              </h2>
              <p className="text-[11px] text-white/50">
                Production &amp; project technologies outside this website&apos;s runtime
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close experience stack drawer"
            className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/60 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-custom p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4">
          <p className="text-xs leading-relaxed text-white/55">
            Kept intentionally separate from the canvas so every diagram node represents what actually runs this website.
          </p>

          {grouped.map(([category, groupItems]) => (
            <div
              key={category}
              className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 space-y-3"
            >
              <div className="text-[10px] font-mono uppercase tracking-widest text-white/45 border-b border-white/[0.06] pb-1.5">
                {category}
              </div>
              <div className="space-y-3">
                {groupItems.map((item) => {
                  const hasConfirmedLink = item.evidenceLinks.some((l) => l.confirmed)
                  return (
                    <div key={item.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white/95">{item.name}</span>
                        {!hasConfirmedLink && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-mono text-amber-300">
                            <AlertCircle className="size-2.5" aria-hidden="true" />
                            unlinked
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] leading-snug text-white/60">{item.summary}</p>
                      {item.evidenceLinks.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {item.evidenceLinks.map((link) => {
                            const safe = sanitizeHref(link.href)
                            if (!safe) return null
                            return (
                              <button
                                key={`${item.id}-${link.label}`}
                                type="button"
                                onClick={() => {
                                  onClose()
                                  navigateWithTransition(safe)
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-black/40 px-2 py-0.5 text-[10px] font-mono text-amber-200/90 hover:border-amber-400/40 hover:text-white transition-colors cursor-pointer"
                              >
                                <span>{link.label}</span>
                                <ArrowUpRight className="size-2.5" aria-hidden="true" />
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
