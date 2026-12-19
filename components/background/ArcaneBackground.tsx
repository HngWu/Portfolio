"use client"

import React, { useRef } from "react"
import { usePathname } from "next/navigation"
import { useArcaneLoop } from "@/hooks/useArcaneLoop"

function ArcaneBackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Attach the 60fps delta-time render loop & delegated pointer/tile tracking
  useArcaneLoop(canvasRef)

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none block w-full h-full"
      />
      {/* Subtle film-grain texture overlay (static bitmap tile, zero feTurbulence filter) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none opacity-[0.025] select-none bg-[url('/assets/noise.png')] bg-repeat"
      />
    </>
  )
}

/**
 * ArcaneBackground
 *
 * Full-viewport canvas background providing mode-aware ambient visuals.
 * Skips rendering on `/admin/*` routes where an opaque dashboard surface is shown.
 */
export function ArcaneBackground() {
  const pathname = usePathname()
  if (pathname?.startsWith("/admin")) {
    return null
  }
  return <ArcaneBackgroundCanvas />
}

export default ArcaneBackground
