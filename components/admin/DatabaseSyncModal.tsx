"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { useRouter } from "next/navigation"
import { syncDatabasesAction, getLastSyncStatusAction } from "@/app/actions/database-sync"
import type { SyncStatus } from "@/lib/db/types"
import { useToastStore } from "@/store/useToastStore"
import { useDatabaseStore } from "@/store/useDatabaseStore"
import {
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Clock,
  AlertCircle,
} from "lucide-react"

interface DatabaseSyncModalProps {
  isOpen: boolean
  onClose: () => void
  onSyncSuccess?: () => void
}

const emptySubscribe = () => () => {}

export function DatabaseSyncModal({ isOpen, onClose, onSyncSuccess }: DatabaseSyncModalProps) {
  const router = useRouter()
  const { addToast } = useToastStore()
  const incrementDataVersion = useDatabaseStore((s) => s.incrementDataVersion)

  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus | null>(null)
  const [statusError, setStatusError] = React.useState<string | null>(null)
  const [syncError, setSyncError] = React.useState<string | null>(null)
  const [isLoadingStatus, setIsLoadingStatus] = React.useState(false)
  const [isSyncing, setIsSyncing] = React.useState(false)
  const [selectedDirection, setSelectedDirection] = React.useState<"push" | "pull" | null>(null)
  const [confirmStep, setConfirmStep] = React.useState(false)

  const dialogRef = React.useRef<HTMLDivElement>(null)
  const closeBtnRef = React.useRef<HTMLButtonElement>(null)
  const previousFocusRef = React.useRef<HTMLElement | null>(null)

  // Fetch sync status and reset transient step state whenever modal opens
  React.useEffect(() => {
    if (!isOpen) return

    let active = true
    const load = async () => {
      setSelectedDirection(null)
      setConfirmStep(false)
      setSyncError(null)
      setStatusError(null)
      setIsLoadingStatus(true)
      try {
        const status = await getLastSyncStatusAction()
        if (active) setSyncStatus(status)
      } catch (err) {
        if (active) {
          setStatusError(err instanceof Error ? err.message : "Unable to load sync history.")
        }
      } finally {
        if (active) setIsLoadingStatus(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [isOpen])

  // Lock background scroll, trap Tab focus, handle Escape, and restore focus on close
  React.useEffect(() => {
    if (!isOpen) return

    previousFocusRef.current = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus()
    }, 0)

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSyncing) {
        e.preventDefault()
        onClose()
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
      window.clearTimeout(focusTimer)
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = prevOverflow
      previousFocusRef.current?.focus?.()
    }
  }, [isOpen, isSyncing, onClose])

  if (!mounted || !isOpen) return null

  const handleSelect = (direction: "push" | "pull") => {
    setSyncError(null)
    setSelectedDirection(direction)
    setConfirmStep(true)
  }

  const handleCancelConfirm = () => {
    setSyncError(null)
    setConfirmStep(false)
    setSelectedDirection(null)
  }

  const handleExecuteSync = async () => {
    if (!selectedDirection || isSyncing) return

    setIsSyncing(true)
    setSyncError(null)
    try {
      const result = await syncDatabasesAction(selectedDirection)
      if (result.success && result.summary) {
        const actionLabel =
          selectedDirection === "push" ? "pushed to Supabase" : "pulled from Supabase"
        addToast(
          `Successfully ${actionLabel} (${result.summary.tilesCount} tiles, ${result.summary.detailedItemsCount} items)`,
          "success",
          5000
        )
        setSyncStatus({
          lastSyncTimestamp: result.summary.timestamp,
          lastSyncDirection: result.summary.direction,
        })
        incrementDataVersion()
        router.refresh()
        onSyncSuccess?.()
        onClose()
      } else {
        const message = result.error || "Database synchronization failed."
        setSyncError(message)
        addToast(message, "error", 6000)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred."
      setSyncError(message)
      addToast(message, "error", 6000)
    } finally {
      setIsSyncing(false)
    }
  }

  const formatLastSync = (timestamp: string | null) => {
    if (!timestamp) return "Never"
    const date = new Date(timestamp)
    if (Number.isNaN(date.getTime())) return timestamp
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="db-sync-modal-title"
      aria-describedby="db-sync-modal-desc"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      {/* Full-viewport Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md"
        onClick={!isSyncing ? onClose : undefined}
        aria-hidden="true"
      />

      {/* Modal Surface (rendered outside backdrop-blur/contain ancestors via portal) */}
      <div
        ref={dialogRef}
        className="relative z-10 w-full max-w-lg rounded-3xl border border-white/10 bg-[#0d0f0e] p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)] animate-in zoom-in-95 duration-150 max-h-[90dvh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-lume-primary/10 border border-lume-primary/25 text-lume-primary shrink-0">
              <RefreshCw
                className={isSyncing ? "size-4 animate-spin" : "size-4"}
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="db-sync-modal-title"
                className="text-base font-semibold text-white tracking-tight"
              >
                Database Synchronization
              </h2>
              <p
                id="db-sync-modal-desc"
                className="text-xs text-white/50 mt-0.5 leading-relaxed"
              >
                Replicate content between local SQLite and cloud Supabase
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            disabled={isSyncing}
            aria-label="Close database synchronization dialog"
            className="p-2 -mr-1 -mt-1 rounded-xl text-white/45 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/60 shrink-0"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Last sync info banner */}
        <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-white/55">
            <Clock className="size-3.5 text-white/40 shrink-0" aria-hidden="true" />
            <span>Last synchronized</span>
          </div>
          <div className="flex items-center gap-2 font-mono">
            {isLoadingStatus ? (
              <span className="inline-flex items-center gap-1.5 text-white/40">
                <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                <span>Checking...</span>
              </span>
            ) : statusError ? (
              <span className="text-amber-300 text-[11px] truncate max-w-[200px]" title={statusError}>
                Unavailable
              </span>
            ) : (
              <>
                <span className="text-white/85 tabular-nums">
                  {formatLastSync(syncStatus?.lastSyncTimestamp ?? null)}
                </span>
                {syncStatus?.lastSyncDirection && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold bg-white/10 text-white/75">
                    {syncStatus.lastSyncDirection}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {syncError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-300 leading-relaxed"
          >
            <AlertCircle className="size-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{syncError}</span>
          </div>
        )}

        {!confirmStep ? (
          /* Option Selection Step */
          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={() => handleSelect("push")}
              disabled={isSyncing}
              className="w-full text-left p-4 rounded-2xl bg-white/[0.025] hover:bg-white/[0.06] border border-white/10 hover:border-emerald-500/45 transition-all duration-200 group flex items-start gap-3.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
            >
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 group-hover:scale-105 transition-transform shrink-0">
                <ArrowUpRight className="size-5" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center flex-wrap gap-2">
                  <span className="text-sm font-semibold text-white group-hover:text-emerald-300 transition-colors">
                    Push to Cloud
                  </span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    SQLite → Supabase
                  </span>
                </div>
                <p className="text-xs text-white/55 mt-1.5 leading-relaxed">
                  Uploads local SQLite <code className="text-white/75">tiles</code> and{" "}
                  <code className="text-white/75">detailed_items</code> to Supabase, mirroring
                  added, edited, and removed records.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelect("pull")}
              disabled={isSyncing}
              className="w-full text-left p-4 rounded-2xl bg-white/[0.025] hover:bg-white/[0.06] border border-white/10 hover:border-sky-500/45 transition-all duration-200 group flex items-start gap-3.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
            >
              <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 group-hover:scale-105 transition-transform shrink-0">
                <ArrowDownLeft className="size-5" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center flex-wrap gap-2">
                  <span className="text-sm font-semibold text-white group-hover:text-sky-300 transition-colors">
                    Pull to Local
                  </span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20">
                    Supabase → SQLite
                  </span>
                </div>
                <p className="text-xs text-white/55 mt-1.5 leading-relaxed">
                  Downloads all records from Supabase into local SQLite inside an atomic rollback
                  transaction.
                </p>
              </div>
            </button>
          </div>
        ) : (
          /* Confirmation Step */
          <div className="mt-5 space-y-4">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs flex items-start gap-3">
              <AlertTriangle
                className="size-5 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 leading-relaxed">
                <p className="font-semibold text-amber-100">Confirm overwrite</p>
                <p className="text-amber-200/80">
                  {selectedDirection === "push" ? (
                    <>
                      This replaces remote <strong>Supabase</strong> content tables with your local
                      SQLite data. Records unique to Supabase will be removed.
                    </>
                  ) : (
                    <>
                      This replaces local <strong>SQLite</strong> content tables with data from
                      Supabase.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCancelConfirm}
                disabled={isSyncing}
                className="px-4 py-2 rounded-xl text-xs font-medium text-white/65 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleExecuteSync}
                disabled={isSyncing}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-lume-primary text-black hover:bg-lume-primary/90 transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-wait shadow-lg shadow-lume-primary/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/70"
              >
                {isSyncing ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    <span>Synchronizing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    <span>
                      {selectedDirection === "push" ? "Push to Supabase" : "Pull to SQLite"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}
