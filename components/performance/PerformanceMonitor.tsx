"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { useLagDetector } from "@/hooks/useLagDetector"
import { PerformanceModal } from "./PerformanceModal"

function PerformanceMonitorActive() {
  useLagDetector()
  return <PerformanceModal />
}

/**
 * Global Performance Engine
 * Monitors real-time FPS and frame drops via requestAnimationFrame
 * and renders the interactive PerformanceModal advisory on public routes.
 */
export function PerformanceMonitor() {
  const pathname = usePathname()
  if (pathname?.startsWith("/admin")) {
    return null
  }
  return <PerformanceMonitorActive />
}
