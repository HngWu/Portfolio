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
      {/* Subtle film-grain texture overlay */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none opacity-[0.025] contrast-125 mix-blend-overlay select-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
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
