"use client"

import * as React from "react"
import { useConfirmStore } from "@/store/useConfirmStore"
import { AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

export function ConfirmDialog() {
  const { isOpen, options, close } = useConfirmStore()
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const cancelBtnRef = React.useRef<HTMLButtonElement>(null)
  const previousFocusRef = React.useRef<HTMLElement | null>(null)

  React.useEffect(() => {
    if (!isOpen) return

    previousFocusRef.current = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const timer = setTimeout(() => {
      cancelBtnRef.current?.focus()
    }, 0)

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        close(false)
        return
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = prevOverflow
      previousFocusRef.current?.focus?.()
    }
  }, [isOpen, close])

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        className="fixed inset-0"
        onClick={() => close(false)}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        className="relative w-full max-w-md bg-[#0e0e0e] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 z-10"
      >
        <div className="flex items-start gap-4">
          <div className={cn(
            "p-3 rounded-2xl shrink-0",
            options.isDestructive
              ? "bg-red-500/10 text-red-400 border border-red-500/20"
              : "bg-lume-primary/10 text-lume-primary border border-lume-primary/20"
          )}>
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 flex-1">
            <h3 id="confirm-dialog-title" className="text-base font-bold text-white/90">
              {options.title}
            </h3>
            <p id="confirm-dialog-message" className="text-xs text-white/60 leading-relaxed">
              {options.message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={() => close(false)}
            className="px-4 py-2 text-xs font-semibold text-white/70 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/60 cursor-pointer"
          >
            {options.cancelText || "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => close(true)}
            className={cn(
              "px-5 py-2 text-xs font-bold rounded-xl transition-all active:scale-95 shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer",
              options.isDestructive
                ? "bg-red-500 hover:bg-red-600 text-white shadow-red-500/20"
                : "bg-lume-primary hover:bg-lume-primary/90 text-black shadow-lume-primary/20"
            )}
          >
            {options.confirmText || "Confirm"}
          </button>
        </div>
      </div>
    </div>
  )
}
