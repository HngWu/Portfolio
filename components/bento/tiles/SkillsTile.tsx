"use client"

import * as React from "react"
import { BentoTile } from "../BentoTile"
import type { SkillContent } from "@/lib/tiles/schemas"
import type { PublicSystemStatus } from "@/types/system-status"
import { SystemStatusPanel } from "./skills/SystemStatusPanel"

interface SkillsTileProps {
  id: string
  size: string
  index?: number
  content: SkillContent
  systemStatus?: PublicSystemStatus
  isDragging?: boolean
  sortableProps?: Record<string, unknown>
}

function createInitialFallbackStatus(): PublicSystemStatus {
  const iso = process.env.NEXT_PUBLIC_COMMIT_TIME || process.env.NEXT_PUBLIC_BUILD_TIME || ""
  const isProd = process.env.NEXT_PUBLIC_DEPLOY_ENV === "vercel"
  return {
    overall: "operational",
    activeProvider: "sqlite",
    circuitState: "CLOSED",
    services: [
      { id: "supabase", label: "Supabase PG", status: "idle", detail: "Standby", latencyMs: null },
      { id: "sqlite", label: "SQLite WAL", status: "operational", detail: "Fallback ready", latencyMs: null },
      { id: "github", label: "GitHub API", status: "idle", detail: "On-demand cache", latencyMs: null },
    ],
    deploy: {
      sha: (process.env.NEXT_PUBLIC_BUILD_SHA || "local").slice(0, 7),
      timestamp: iso,
      isProductionDeploy: isProd,
      label: isProd ? "Last deploy" : "Last build",
    },
    searchIndexCount: 0,
    checkedAt: "",
  }
}

export function SkillsTile({
  id,
  size,
  index = 0,
  content,
  systemStatus: initialStatus,
  isDragging,
  sortableProps,
}: SkillsTileProps) {
  const fallbackStatus = React.useMemo(() => createInitialFallbackStatus(), [])
  const [override, setOverride] = React.useState<{
    base: PublicSystemStatus | undefined
    data: PublicSystemStatus
  } | null>(null)
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [cooldownActive, setCooldownActive] = React.useState(false)
  const cooldownRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const isAdminPreview = Boolean(sortableProps)

  const status =
    (override && override.base === initialStatus ? override.data : initialStatus) ?? fallbackStatus

  const fetchLiveStatus = React.useCallback(async () => {
    if (isAdminPreview) return
    setIsRefreshing(true)
    try {
      const res = await fetch("/api/status", { cache: "no-store" })
      if (!res.ok) return
      const data = (await res.json()) as PublicSystemStatus
      if (data && Array.isArray(data.services)) {
        setOverride({ base: initialStatus, data })
      }
    } catch {
      // Keep last known real snapshot silently on transient network error
    } finally {
      setIsRefreshing(false)
    }
  }, [isAdminPreview, initialStatus])

  // Refresh once after hydration only when no SSR snapshot was supplied
  React.useEffect(() => {
    let cancelled = false
    if (!initialStatus && !isAdminPreview && typeof window !== "undefined") {
      void (async () => {
        try {
          const res = await fetch("/api/status", { cache: "no-store" })
          if (!res.ok || cancelled) return
          const data = (await res.json()) as PublicSystemStatus
          if (!cancelled && data && Array.isArray(data.services)) {
            setOverride({ base: initialStatus, data })
          }
        } catch {
          // Keep last known real snapshot silently on transient network error
        }
      })()
    }
    return () => {
      cancelled = true
      if (cooldownRef.current) clearTimeout(cooldownRef.current)
    }
  }, [initialStatus, isAdminPreview])

  const handleRefresh = React.useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.stopPropagation()
      if (isRefreshing || cooldownActive) return
      setCooldownActive(true)
      cooldownRef.current = setTimeout(() => setCooldownActive(false), 5000)
      void fetchLiveStatus()
    },
    [isRefreshing, cooldownActive, fetchLiveStatus]
  )

  const nodeCount = content.architecture?.nodes.length
  const skillCount = content.architecture?.skills.length

  const renderPanel = (isDeep: boolean) => (
    <SystemStatusPanel
      status={status}
      isDeep={isDeep}
      isRefreshing={isRefreshing}
      cooldownActive={cooldownActive}
      onRefresh={handleRefresh}
      nodeCount={nodeCount}
      skillCount={skillCount}
    />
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
      showMobileDetailsHint={false}
      deepContent={renderPanel(true)}
    >
      {renderPanel(false)}
    </BentoTile>
  )
}
