"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { useIgniteStore } from "@/store/useIgniteStore"
import gsap from "gsap"
import { ForceMobileContext } from "./ForceMobileContext"
import { useSiteLoaderStore } from "@/store/useSiteLoaderStore"
import { useNavigationStore } from "@/store/useNavigationStore"

export function BentoGrid({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const { isIgnited } = useIgniteStore()
  const forceMobile = React.useContext(ForceMobileContext)
  const gridRef = React.useRef<HTMLDivElement>(null)
  const flashRef = React.useRef<HTMLDivElement>(null)
  const prevIgnited = React.useRef(isIgnited)
  const isLoaded = useSiteLoaderStore((s) => s.isLoaded)

  React.useEffect(() => {
    useNavigationStore.getState().reportPageLoaded("/")
  }, [])

  // Handle initial bento radial shockwave entrance from Hero Tile epicenter
  React.useEffect(() => {
    if (!gridRef.current) return
    const gridEl = gridRef.current
    const tiles = Array.from(gridEl.querySelectorAll("[data-id]")) as HTMLElement[]
    if (tiles.length === 0) return

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (prefersReduced) return

    if (!isLoaded) {
      gsap.set(tiles, { y: 18, scale: 0.965 })
      return
    }

    const activeGlintCleanups: Array<() => void> = []
    const ctx = gsap.context(() => {
      // Determine wave epicenter from live [data-hero-anchor], stored heroAnchorRect, or hero tile
      let ex: number | null = null
      let ey: number | null = null
      const anchorEl = document.querySelector<HTMLElement>("[data-hero-anchor]")
      if (anchorEl) {
        const ar = anchorEl.getBoundingClientRect()
        if (ar.width > 0 && ar.height > 0) {
          ex = ar.left + ar.width / 2
          ey = ar.top + ar.height / 2
        }
      }
      if (ex === null || ey === null) {
        const stored = useSiteLoaderStore.getState().heroAnchorRect
        if (stored) {
          ex = stored.x
          ey = stored.y
        }
      }
      if (ex === null || ey === null) {
        const heroTile =
          tiles.find(
            (t) =>
              t.getAttribute("data-id")?.includes("hero") ||
              t.getAttribute("data-id")?.includes("polyhedron") ||
              Boolean(t.querySelector("canvas"))
          ) ?? tiles[0]
        const hr = heroTile.getBoundingClientRect()
        ex = hr.left + hr.width / 2
        ey = hr.top + hr.height / 2
      }

      const WAVE_SPEED_PX_PER_SEC = 2100
      const MAX_DELAY_SEC = 0.38

      tiles.forEach((tile) => {
        const r = tile.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        const dist = Math.hypot(cx - ex!, cy - ey!)
        const delay = Math.min(MAX_DELAY_SEC, dist / WAVE_SPEED_PX_PER_SEC)

        gsap.fromTo(
          tile,
          { y: 18, scale: 0.965 },
          {
            y: 0,
            scale: 1,
            duration: 0.58,
            delay,
            ease: "expo.out",
            clearProps: "transform",
            onStart: () => {
              tile.setAttribute("data-wave-glint", "true")
              const handleEnd = () => {
                tile.removeAttribute("data-wave-glint")
              }
              tile.addEventListener("animationend", handleEnd, { once: true })
              activeGlintCleanups.push(() => {
                tile.removeEventListener("animationend", handleEnd)
                tile.removeAttribute("data-wave-glint")
              })
            },
          }
        )
      })
    }, gridEl)

    return () => {
      activeGlintCleanups.forEach((fn) => fn())
      ctx.revert()
    }
  }, [isLoaded])

  React.useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (isIgnited && !prevIgnited.current && !prefersReduced) {
      // 1. Screen Flash
      if (flashRef.current) {
        gsap.to(flashRef.current, {
          opacity: 0.15,
          duration: 0.04,
          onComplete: () => {
            gsap.to(flashRef.current, {
              opacity: 0,
              duration: 0.2,
            })
          },
        })
      }

      // 2. Tile Ripple
      if (gridRef.current) {
        const tiles = gridRef.current.querySelectorAll('[data-id]')
        gsap.to(tiles, {
          scale: 1.05,
          rotate: (i) => (i % 2 === 0 ? 1 : -1),
          duration: 0.1,
          stagger: {
            amount: 0.2,
            from: "center",
          },
          onComplete: () => {
            gsap.to(tiles, {
              scale: 1,
              rotate: 0,
              duration: 0.3,
              ease: "elastic.out(1, 0.3)",
            })
          },
        })
      }
    }
    prevIgnited.current = isIgnited
  }, [isIgnited])

  const baseGridClasses =
    "grid grid-cols-2 md:grid-cols-6 xl:grid-cols-12 auto-rows-[minmax(60px,auto)] grid-flow-dense gap-2 md:gap-3 xl:gap-4 max-w-[1440px] mx-auto w-full px-2"

  const gridClasses = forceMobile
    ? baseGridClasses
        .split(" ")
        .filter((c) => !c.startsWith("md:") && !c.startsWith("xl:"))
        .join(" ")
    : baseGridClasses

  return (
    <div className="relative">
      {/* Flash Overlay */}
      <div 
        ref={flashRef}
        className="fixed inset-0 bg-white pointer-events-none z-[100] opacity-0"
      />
      
      <div 
        ref={gridRef}
        className={cn(
          "w-full relative",
          !isLoaded ? "invisible pointer-events-none" : "visible"
        )}
      >
        <div
          className={cn(
            gridClasses,
            className
          )}
        >
          {React.Children.map(children, (child, index) => {
            if (React.isValidElement(child)) {
              return React.cloneElement(child, { index } as Record<string, unknown>)
            }
            return child
          })}
        </div>
      </div>
    </div>
  )
}
