"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import type { PublicSystemStatus, ServiceHealth } from "@/types/system-status"
import { useSearchTelemetryStore } from "@/store/useSearchTelemetryStore"
import {
  Activity,
  Cloud,
  Database,
  GitBranch,
  Search,
  RefreshCw,
  Clock,
  ArrowUpRight,
} from "lucide-react"

interface SystemStatusPanelProps {
  status: PublicSystemStatus
  isDeep: boolean
  isRefreshing: boolean
  cooldownActive: boolean
  onRefresh: (e: React.MouseEvent<HTMLButtonElement>) => void
  nodeCount?: number
  skillCount?: number
}

function formatRelativeTime(iso: string, nowMs: number): string {
  const ts = Date.parse(iso)
  if (!Number.isFinite(ts)) return "unknown"
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000))
  if (diffSec < 15) return "just now"
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  return `${diffDay}d ago`
}

function formatShortDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("en-SG", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}

function getDotColor(health: ServiceHealth): string {
  switch (health) {
    case "operational":
      return "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]"
    case "cached":
    case "idle":
      return "bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.45)]"
    case "degraded":
    case "fallback":
    case "unconfigured":
      return "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.55)]"
    case "offline":
    default:
      return "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.6)]"
  }
}

function getStatusLabel(health: ServiceHealth): string {
  switch (health) {
    case "operational":
      return "Healthy"
    case "cached":
      return "Cached"
    case "idle":
      return "Idle"
    case "degraded":
      return "Degraded"
    case "fallback":
      return "Fallback"
    case "unconfigured":
      return "Unset"
    case "offline":
      return "Offline"
  }
}

function ServiceIcon({ id, className }: { id: "supabase" | "sqlite" | "github"; className?: string }) {
  switch (id) {
    case "supabase":
      return <Cloud className={className} aria-hidden="true" />
    case "sqlite":
      return <Database className={className} aria-hidden="true" />
    case "github":
      return <GitBranch className={className} aria-hidden="true" />
  }
}

export function SystemStatusPanel({
  status,
  isDeep,
  isRefreshing,
  cooldownActive,
  onRefresh,
  nodeCount,
  skillCount,
}: SystemStatusPanelProps) {
  const lastSearchMs = useSearchTelemetryStore((s) => s.lastSearchMs)
  const measuredItems = useSearchTelemetryStore((s) => s.itemCount)

  // Stable SSR time snapshot updated once on mount so hydration never mismatches
  const [nowMs, setNowMs] = React.useState<number | null>(null)
  React.useEffect(() => {
    const immediate = window.setTimeout(() => setNowMs(Date.now()), 0)
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000)
    return () => {
      window.clearTimeout(immediate)
      window.clearInterval(timer)
    }
  }, [])

  const overallBadge =
    status.overall === "operational"
      ? {
          text: "Operational",
          dot: "bg-emerald-400",
          cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        }
      : status.overall === "fallback"
        ? {
            text: "Fallback Active",
            dot: "bg-amber-400",
            cls: "border-amber-500/30 bg-amber-500/10 text-amber-300",
          }
        : {
            text: "Degraded",
            dot: "bg-rose-400",
            cls: "border-rose-500/30 bg-rose-500/10 text-rose-300",
          }

  const searchDisplay =
    lastSearchMs !== null
      ? lastSearchMs < 1
        ? `${lastSearchMs.toFixed(2)}ms`
        : `${lastSearchMs.toFixed(1)}ms`
      : "—"

  const searchCount = measuredItems > 0 ? measuredItems : status.searchIndexCount
  const deployRelative =
    nowMs !== null ? formatRelativeTime(status.deploy.timestamp, nowMs) : formatShortDate(status.deploy.timestamp)
  const checkedRelative =
    nowMs !== null ? formatRelativeTime(status.checkedAt, nowMs) : "SSR snapshot"

  return (
    <div className="flex h-full w-full flex-col justify-between gap-2.5 sm:gap-3 select-none">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 shrink-0 px-0.5">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <Activity
            className={cn(
              "size-4 shrink-0",
              isDeep ? "text-mode-accent-bright" : "text-lume-primary"
            )}
            aria-hidden="true"
          />
          <span
            className={cn(
              "text-[11px] font-mono uppercase tracking-widest truncate",
              isDeep ? "text-mode-accent-bright/90" : "text-white/60"
            )}
          >
            System Status
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9.5px] font-mono font-medium uppercase tracking-wider",
              overallBadge.cls
            )}
          >
            <span className={cn("size-1.5 rounded-full", overallBadge.dot)} aria-hidden="true" />
            {overallBadge.text}
          </span>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing || cooldownActive}
            aria-label="Re-check system status"
            title={cooldownActive ? "Checked moments ago" : "Re-check live services"}
            className="flex size-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-white/55 hover:border-white/25 hover:text-white disabled:opacity-40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary"
          >
            <RefreshCw
              className={cn("size-3", isRefreshing && "animate-spin motion-reduce:animate-none")}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Scrollable Stats Region on Desktop (Header & Footer remain pinned) */}
      <div
        data-testid="system-status-scroll"
        className="flex flex-col gap-2.5 min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:pr-1 custom-scrollbar md:pointer-events-auto"
      >
        {/* Services Readout List (Real Data Only) */}
        <div
          className={cn(
            "flex flex-col divide-y rounded-xl border overflow-hidden shrink-0",
            isDeep
              ? "divide-sky-400/10 border-sky-400/15 bg-sky-950/[0.12]"
              : "divide-white/[0.06] border-white/[0.08] bg-white/[0.02]"
          )}
          role="list"
          aria-label="Service health readout"
        >
        {status.services
          .filter((svc) => svc.id === "github" || svc.id === status.activeProvider)
          .map((svc) => (
          <div
            key={svc.id}
            role="listitem"
            className="flex items-center justify-between gap-2.5 px-3 py-2 sm:px-3.5 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={cn("size-1.5 shrink-0 rounded-full", getDotColor(svc.status))}
                aria-hidden="true"
              />
              <ServiceIcon
                id={svc.id}
                className="size-3.5 shrink-0 text-white/45"
              />
              <span className={cn("truncate font-medium text-white/90", isDeep && "font-mono text-[11px]")}>
                {svc.label}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
              <span className="hidden xs:inline text-white/45">
                {isDeep && svc.id === "supabase" ? `CB:${status.circuitState}` : svc.detail}
              </span>
              <span
                className={cn(
                  "min-w-[44px] text-right tabular-nums",
                  svc.status === "operational"
                    ? "text-emerald-300"
                    : svc.status === "degraded" || svc.status === "fallback"
                      ? "text-amber-300"
                      : svc.status === "offline"
                        ? "text-rose-300"
                        : "text-sky-300"
                )}
              >
                {svc.latencyMs !== null ? `${svc.latencyMs}ms` : getStatusLabel(svc.status)}
              </span>
            </div>
          </div>
        ))}

        {/* Local Command Palette Search Latency Row */}
        <div
          role="listitem"
          className="flex items-center justify-between gap-2.5 px-3 py-2 sm:px-3.5 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="size-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.55)]"
              aria-hidden="true"
            />
            <Search className="size-3.5 shrink-0 text-white/45" aria-hidden="true" />
            <span className={cn("truncate font-medium text-white/90", isDeep && "font-mono text-[11px]")}>
              Search Latency
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
            <span className="hidden xs:inline text-white/45">
              Local · {searchCount} items
            </span>
            <span className="min-w-[44px] text-right tabular-nums text-emerald-300">
              {searchDisplay}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Metric Strip: Last Deploy/Build + Active Provider / Architecture Link */}
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5 shrink-0">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 sm:px-3.5 sm:py-2.5 space-y-0.5 sm:space-y-1">
          <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-wider text-white/40">
            <Clock className="size-2.5" aria-hidden="true" />
            <span>{status.deploy.label}</span>
          </div>
          <div className="flex items-baseline justify-between gap-1.5 font-mono text-[11px]">
            <span className="text-white/90 font-semibold truncate">{status.deploy.sha}</span>
            <span className="text-[9.5px] text-white/45 shrink-0 tabular-nums">
              {deployRelative}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 sm:px-3.5 sm:py-2.5 space-y-0.5 sm:space-y-1">
          <div className="text-[9.5px] font-mono uppercase tracking-wider text-white/40 truncate">
            {isDeep ? "Active Store" : "Architecture"}
          </div>
          <div className="flex items-baseline justify-between gap-1.5 font-mono text-[11px]">
            <span className="text-white/90 font-semibold truncate uppercase">
              {isDeep
                ? status.activeProvider
                : nodeCount
                  ? `${nodeCount} nodes`
                  : "Explore"}
            </span>
            <span className="text-[9.5px] text-white/45 shrink-0 tabular-nums">
              {isDeep
                ? checkedRelative
                : skillCount
                  ? `${skillCount} skills`
                  : "Map"}
            </span>
          </div>
        </div>
      </div>
      </div>

      {/* Footer Caption */}
      <div className="flex items-center justify-between gap-2 pt-2 px-0.5 border-t border-white/[0.06] shrink-0 text-[10px] font-mono">
        <span className="text-white/40 truncate tabular-nums" aria-live="polite">
          Checked {checkedRelative}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 shrink-0 transition-all duration-300 ease-out motion-reduce:transition-none",
            "md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:group-focus-within:opacity-100 md:group-focus-within:translate-y-0",
            isDeep
              ? "text-mode-accent-bright group-hover:text-white"
              : "text-white/65 group-hover:text-white"
          )}
        >
          <span className="md:hidden">Architecture Map</span>
          <span className="hidden md:inline">View Architecture Map</span>
          <ArrowUpRight
            className="size-3 transition-transform duration-300 ease-out motion-reduce:transition-none md:group-hover:translate-x-0.5 md:group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </div>
  )
}
