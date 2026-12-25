"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useViewModeStore } from "@/store/useViewModeStore"
import { usePageTransitionsStore } from "@/store/usePageTransitionsStore"
import {
  normalizePath,
  useNavigationStore,
  type OriginRect,
} from "@/store/useNavigationStore"
import { emitBackgroundEvent } from "@/lib/background/events"

const EXTERNAL_LINK_REGEX = /^(https?:|\/\/|mailto:|tel:)/i

export interface UsePageTransitionReturn {
  navigateWithTransition: (path: string, originEl?: Element | null) => void
}

export function usePageTransition(): UsePageTransitionReturn {
  const router = useRouter()
  const resolveTransition = usePageTransitionsStore((s) => s.resolveTransition)
  const setCurtainState = useNavigationStore((s) => s.setCurtainState)
  const setPageLoaded = useNavigationStore((s) => s.setPageLoaded)
  const setActivePreset = useNavigationStore((s) => s.setActivePreset)
  const setTargetPath = useNavigationStore((s) => s.setTargetPath)
  const setOriginRect = useNavigationStore((s) => s.setOriginRect)
  const setOriginTileId = useNavigationStore((s) => s.setOriginTileId)
  const setTransitionDirection = useNavigationStore((s) => s.setTransitionDirection)
  const setReturnSourcePath = useNavigationStore((s) => s.setReturnSourcePath)
  const setLastHomeTileId = useNavigationStore((s) => s.setLastHomeTileId)
  const setHomeEntryMode = useNavigationStore((s) => s.setHomeEntryMode)

  const navigateWithTransition = React.useCallback(
    (path: string, originEl?: Element | null) => {
      // 1. Guard against external links
      if (EXTERNAL_LINK_REGEX.test(path)) {
        if (typeof window !== "undefined") {
          window.location.href = path
        }
        return
      }

      // 2. Guard against in-page hash anchors
      if (path.startsWith("#")) {
        router.push(path)
        return
      }

      // Read view mode on-demand to keep callback referentially stable
      const mode = useViewModeStore.getState().mode

      // Synchronize deep dive mode with URL parameter if active
      const targetUrl =
        mode === "deep" && !path.includes("mode=")
          ? `${path}${path.includes("?") ? "&" : "?"}mode=deep`
          : path

      // 3. Guard against duplicate rapid clicks
      const { curtainState, targetPath } = useNavigationStore.getState()
      if (curtainState !== "idle" && targetPath === targetUrl) {
        return
      }

      // Prefetch destination route immediately so assets/RSC are warm
      try {
        router.prefetch(targetUrl)
      } catch {
        // Ignored if prefetching is unavailable
      }

      const currentBasePath =
        typeof window !== "undefined" ? normalizePath(window.location.pathname) : "/"
      const targetBasePath = normalizePath(path)
      const isReturnHome = targetBasePath === "/" && currentBasePath !== "/"
      const isLeavingHome = currentBasePath === "/" && targetBasePath !== "/"
      const direction = isReturnHome ? "reverse" : "forward"

      // Feature detection and accessibility checks
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches

      if (prefersReduced) {
        setTransitionDirection("forward")
        setReturnSourcePath(null)
        setHomeEntryMode("initial")
        router.push(targetUrl)
        return
      }

      // Reverse-match the subpage being left when returning home
      const { preset } = resolveTransition(isReturnHome ? currentBasePath : path, mode)

      // 4. Validate origin element bounds with defensive error handling
      let originRect: OriginRect | null = null
      let originTileId: string | null = null
      if (originEl && originEl.isConnected !== false) {
        const tileEl = (typeof originEl.closest === "function" ? originEl.closest("[data-id]") : null) || originEl
        const idAttr =
          (tileEl as HTMLElement).getAttribute?.("data-id") ||
          (tileEl as HTMLElement).dataset?.id
        if (idAttr) {
          originTileId = idAttr
        }
      }
      if (
        originEl &&
        originEl.isConnected !== false &&
        typeof originEl.getBoundingClientRect === "function"
      ) {
        try {
          const rect = originEl.getBoundingClientRect()
          if (rect.width > 0 && rect.height > 0 && Number.isFinite(rect.left)) {
            originRect = {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              right: rect.right,
              bottom: rect.bottom,
            }
          }
        } catch {
          originRect = null
        }
      }

      // Persist home tile lineage so returning home can unwind directly into it
      if (isLeavingHome) {
        setLastHomeTileId(originTileId)
        setReturnSourcePath(null)
        setHomeEntryMode("initial")
      } else if (isReturnHome) {
        setReturnSourcePath(currentBasePath)
        setHomeEntryMode("return")
      } else {
        setLastHomeTileId(null)
        setReturnSourcePath(null)
        setHomeEntryMode("initial")
      }

      // Orchestrate page transition via UnifiedTransitionOverlay
      if (originRect && !isReturnHome) {
        emitBackgroundEvent({
          type: "shockwave",
          x: originRect.left + originRect.width / 2,
          y: originRect.top + originRect.height / 2,
          kind: "nav",
        })
      }
      setTransitionDirection(direction)
      setOriginRect(originRect)
      setOriginTileId(originTileId)
      setActivePreset(preset)
      setTargetPath(targetUrl)
      setPageLoaded(false)
      setCurtainState("covering")

      // Route swap is deferred to UnifiedTransitionOverlay at full occlusion.
    },
    [
      router,
      resolveTransition,
      setCurtainState,
      setPageLoaded,
      setActivePreset,
      setTargetPath,
      setOriginRect,
      setOriginTileId,
      setTransitionDirection,
      setReturnSourcePath,
      setLastHomeTileId,
      setHomeEntryMode,
    ]
  )

  return { navigateWithTransition }
}
