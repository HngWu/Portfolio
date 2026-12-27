"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { useIgniteStore } from "@/store/useIgniteStore"
import gsap from "gsap"
import { ForceMobileContext } from "./ForceMobileContext"
import { useSiteLoaderStore } from "@/store/useSiteLoaderStore"
import { normalizePath, useNavigationStore } from "@/store/useNavigationStore"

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
  const curtainState = useNavigationStore((s) => s.curtainState)
  const homeEntryMode = useNavigationStore((s) => s.homeEntryMode)
  const hasPlayedInitialRef = React.useRef(false)
  const hasPlayedReturnRef = React.useRef(false)
  const returnCtxRef = React.useRef<gsap.Context | null>(null)
  const returnGlintCleanupsRef = React.useRef<Array<() => void>>([])
  const mountedAsReturnRef = React.useRef(
    useNavigationStore.getState().homeEntryMode === "return"
  )

  React.useEffect(() => {
    useNavigationStore.getState().reportPageLoaded("/")
  }, [])

  // Cleanup return-settle GSAP context ONLY on unmount so curtainState "revealing" -> "idle"
  // never reverts the in-progress settle tween back to its initial staged values.
  React.useEffect(() => {
    return () => {
      returnGlintCleanupsRef.current.forEach((fn) => fn())
      returnGlintCleanupsRef.current = []
      returnCtxRef.current?.revert()
      returnCtxRef.current = null
    }
  }, [])

  // Return-from-subpage staging & crisp radial settle (never collides with loader shockwave or Framer layout)
  React.useEffect(() => {
    if (!mountedAsReturnRef.current || hasPlayedReturnRef.current) return
    if (!gridRef.current) return

    const gridEl = gridRef.current
    const tileEls = Array.from(gridEl.querySelectorAll("[data-id]")) as HTMLElement[]
    if (tileEls.length === 0) return

    const settleTargets = tileEls.map(
      (t) => (t.querySelector<HTMLElement>("[data-tile-settle]") ?? t)
    )

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (prefersReduced) {
      hasPlayedReturnRef.current = true
      useNavigationStore.getState().setHomeEntryMode("initial")
      useNavigationStore.getState().setLastHomeTileId(null)
      return
    }

    // Hold tiles subtly poised while curtain is covering/holding/peaking
    if (curtainState === "covering" || curtainState === "holding" || curtainState === "peak") {
      gsap.set(settleTargets, { y: 10, scale: 0.985, opacity: 0.92 })
      return
    }

    // Play gentle radial settle synchronized with reveal (or immediately if idle)
    hasPlayedReturnRef.current = true
    const navState = useNavigationStore.getState()
    const targetTileId = navState.lastHomeTileId
    const sourcePath = navState.returnSourcePath ? normalizePath(navState.returnSourcePath) : null

    const findOriginTile = (): HTMLElement | null => {
      if (targetTileId) {
        const match = tileEls.find((t) => t.getAttribute("data-id") === targetTileId)
        if (match) return match
      }
      if (sourcePath) {
        const linkMatch = tileEls.find((t) => {
          const href = t.querySelector("a[href]")?.getAttribute("href")
          return href ? normalizePath(href) === sourcePath : false
        })
        if (linkMatch) return linkMatch
        if (sourcePath === "/cv") {
          const heroMatch = tileEls.find((t) => Boolean(t.querySelector("[data-hero-anchor]")))
          if (heroMatch) return heroMatch
        }
      }
      return null
    }

    const originTile = findOriginTile()
    let ex = window.innerWidth / 2
    let ey = window.innerHeight / 2
    if (originTile) {
      const hr = originTile.getBoundingClientRect()
      if (hr.width > 0 && hr.height > 0) {
        ex = hr.left + hr.width / 2
        ey = hr.top + hr.height / 2
      }
    }

    const ctx = gsap.context(() => {
      const WAVE_SPEED_PX_PER_SEC = 3400
      const MAX_DELAY_SEC = 0.16
      let completed = 0
      const total = tileEls.length

      tileEls.forEach((tile, i) => {
        const target = settleTargets[i]
        const r = tile.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        const dist = Math.hypot(cx - ex, cy - ey)
        const delay = Math.min(MAX_DELAY_SEC, dist / WAVE_SPEED_PX_PER_SEC)

        gsap.fromTo(
          target,
          { y: 10, scale: 0.985, opacity: 0.92 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.38,
            delay,
            ease: "power3.out",
            clearProps: "transform,opacity",
            onStart: () => {
              if (originTile && tile === originTile) {
                tile.setAttribute("data-wave-glint", "true")
                const handleEnd = () => {
                  tile.removeAttribute("data-wave-glint")
                }
                tile.addEventListener("animationend", handleEnd, { once: true })
                returnGlintCleanupsRef.current.push(() => {
                  tile.removeEventListener("animationend", handleEnd)
                  tile.removeAttribute("data-wave-glint")
                })
              }
            },
            onComplete: () => {
              completed += 1
              if (completed === total) {
                const st = useNavigationStore.getState()
                if (st.homeEntryMode === "return") {
                  st.setHomeEntryMode("initial")
                  st.setLastHomeTileId(null)
                }
              }
            },
          }
        )
      })
    }, gridEl)

    returnCtxRef.current = ctx
  }, [curtainState])

  // Handle initial bento radial shockwave entrance from Hero Tile epicenter (cold boot only)
  React.useEffect(() => {
    if (mountedAsReturnRef.current || homeEntryMode === "return" || hasPlayedInitialRef.current) {
      return
    }
    if (!gridRef.current) return
    const gridEl = gridRef.current
    const tiles = Array.from(gridEl.querySelectorAll("[data-id]")) as HTMLElement[]
    if (tiles.length === 0) return

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (prefersReduced) return

    if (!isLoaded) {
      gsap.set(tiles, { y: 16, scale: 0.98 })
      return
    }

    hasPlayedInitialRef.current = true
    gridEl.setAttribute("data-grid-entering", "true")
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

      const WAVE_SPEED_PX_PER_SEC = 2600
      const MAX_DELAY_SEC = 0.22

      const tl = gsap.timeline({
        defaults: { duration: 0.42, ease: "expo.out", force3D: true },
        onComplete: () => {
          gridEl.removeAttribute("data-grid-entering")
        },
      })

      gsap.set(tiles, { willChange: "transform" })

      tiles.forEach((tile) => {
        const r = tile.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        const dist = Math.hypot(cx - ex!, cy - ey!)
        const delay = Math.min(MAX_DELAY_SEC, dist / WAVE_SPEED_PX_PER_SEC)

        tl.fromTo(
          tile,
          { y: 16, scale: 0.98 },
          {
            y: 0,
            scale: 1,
            clearProps: "transform,willChange",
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
          },
          delay
        )
      })
    }, gridEl)

    return () => {
      gridEl.removeAttribute("data-grid-entering")
      activeGlintCleanups.forEach((fn) => fn())
      ctx.revert()
    }
  }, [isLoaded, homeEntryMode])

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
