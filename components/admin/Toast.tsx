"use client"

import * as React from "react"
import { useToastStore } from "@/store/useToastStore"
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react"
import { cn } from "@/lib/utils"

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore()

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 right-4 sm:right-6 z-[120] flex flex-col gap-2.5 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const icons = {
          success: <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />,
          error: <AlertCircle className="size-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />,
          warning: <AlertTriangle className="size-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />,
          info: <Info className="size-4 text-lume-primary shrink-0 mt-0.5" aria-hidden="true" />,
        }

        const borderStyles = {
          success: "border-emerald-500/30 bg-[#0c1a12]/95 shadow-[0_10px_30px_rgba(16,185,129,0.18)]",
          error: "border-red-500/30 bg-[#1c0c0c]/95 shadow-[0_10px_30px_rgba(239,68,68,0.18)]",
          warning: "border-amber-500/30 bg-[#1c1608]/95 shadow-[0_10px_30px_rgba(245,158,11,0.18)]",
          info: "border-lume-primary/30 bg-[#101211]/95 shadow-[0_10px_30px_color-mix(in_srgb,var(--lume-primary)_18%,transparent)]",
        }

        return (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex items-start justify-between gap-3 p-3.5 rounded-2xl border backdrop-blur-2xl shadow-2xl transition-all animate-in fade-in slide-in-from-bottom-3 duration-200",
              borderStyles[toast.type]
            )}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {icons[toast.type]}
              <span className="text-xs text-white/95 font-medium leading-relaxed break-words">
                {toast.message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="p-1 -mr-1 -mt-0.5 text-white/45 hover:text-white hover:bg-white/10 rounded-lg transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              aria-label="Dismiss notification"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
