"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft } from "lucide-react"
import { ViewModeToggle } from "./ViewModeToggle"
import { PerformanceToggle } from "./PerformanceToggle"
import { SearchButton } from "./SearchButton"
import { Logo } from "@/components/ui/Logo"
import { useSiteLoaderStore } from "@/store/useSiteLoaderStore"
import { usePageTransition } from "@/hooks/usePageTransition"
import { useViewModeStore } from "@/store/useViewModeStore"
import { useNavigationStore } from "@/store/useNavigationStore"

export function Navbar() {
  const pathname = usePathname()
  const isLoaded = useSiteLoaderStore((s) => s.isLoaded)
  const { navigateWithTransition } = usePageTransition()
  const mode = useViewModeStore((s) => s.mode)
  const homeEntryMode = useNavigationStore((s) => s.homeEntryMode)
  const curtainState = useNavigationStore((s) => s.curtainState)
  const isReturningHome = homeEntryMode === "return"
  const revealReady =
    !isReturningHome || curtainState === "revealing" || curtainState === "idle"

  // Performance: use ref-based tilt to avoid React re-renders on every mouse move.
  // Only isHovered triggers a re-render (for Logo prop), and only on enter/leave (not move).
  const logoTiltRef = React.useRef<HTMLDivElement>(null)
  const tiltRafRef = React.useRef<number | null>(null)
  const pendingTiltRef = React.useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const [isHovered, setIsHovered] = React.useState(false)

  React.useEffect(() => {
    return () => {
      if (tiltRafRef.current !== null) {
        cancelAnimationFrame(tiltRafRef.current)
      }
    }
  }, [])

  const handleMouseMove = React.useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    pendingTiltRef.current = { x: x * 18, y: -y * 18 }

    // Apply transform directly via rAF — zero React re-renders
    if (tiltRafRef.current === null) {
      tiltRafRef.current = requestAnimationFrame(() => {
        if (logoTiltRef.current) {
          const { x: tx, y: ty } = pendingTiltRef.current
          logoTiltRef.current.style.transform = `rotateX(${ty}deg) rotateY(${tx}deg)`
        }
        tiltRafRef.current = null
      })
    }
  }, [])

  const handleMouseEnter = React.useCallback(() => {
    setIsHovered(true)
  }, [])

  const handleMouseLeave = React.useCallback(() => {
    pendingTiltRef.current = { x: 0, y: 0 }
    if (logoTiltRef.current) {
      logoTiltRef.current.style.transform = `rotateX(0deg) rotateY(0deg)`
    }
    if (tiltRafRef.current !== null) {
      cancelAnimationFrame(tiltRafRef.current)
      tiltRafRef.current = null
    }
    setIsHovered(false)
  }, [])

  // All hooks must be called before any conditional returns.
  if (
    pathname?.startsWith("/admin") ||
    pathname === "/cv" ||
    pathname === "/education" ||
    pathname === "/experience" ||
    pathname === "/skills"
  ) {
    return null
  }

  const isHome = pathname === "/"

  return (
    <motion.header
      initial={isReturningHome ? { opacity: 0, y: -8 } : { opacity: 0, y: -16 }}
      animate={{
        opacity: isLoaded && revealReady ? 1 : 0,
        y: isLoaded && revealReady ? 0 : isReturningHome ? -8 : -16,
      }}
      transition={
        isReturningHome
          ? { duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: 0 }
          : { duration: 0.42, ease: [0.16, 1, 0.3, 1], delay: 0.16 }
      }
      className="fixed top-3 left-3 right-3 sm:top-6 sm:left-6 sm:right-6 z-50 flex justify-between items-center pointer-events-none select-none"
    >
      {/* Brand Logo / Back Button */}
      <div className="pointer-events-auto">
        <Link
          href="/"
          onClick={(e) => {
            if (isHome) {
              window.scrollTo({ top: 0, behavior: "smooth" })
            } else {
              e.preventDefault()
              navigateWithTransition("/")
            }
          }}
          className="flex items-center gap-2 group cursor-pointer"
          aria-label={isHome ? "Home" : "Back to home"}
          title={isHome ? "Home" : "Back to home"}
        >
          <div
            style={{ viewTransitionName: "brand-logo" }}
            onMouseMove={isHome ? handleMouseMove : undefined}
            onMouseEnter={isHome ? handleMouseEnter : undefined}
            onMouseLeave={isHome ? handleMouseLeave : undefined}
            className="w-10 h-10 bg-white/[0.03] border border-white/10 rounded-xl flex items-center justify-center text-white transition-all duration-300 hover:bg-white/[0.08] hover:border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl group-hover:scale-105 active:scale-95 [perspective:600px]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isHome ? (
                <motion.div
                  key="home-logo"
                  ref={logoTiltRef}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  style={{ transformStyle: "preserve-3d" }}
                  className="flex items-center justify-center"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`home-logo-${mode}`}
                      initial={{ rotateY: 180, scale: 0.85, opacity: 0.7 }}
                      animate={{ rotateY: 0, scale: 1, opacity: 1 }}
                      exit={{ rotateY: -180, scale: 0.85, opacity: 0.7 }}
                      transition={{
                        duration: 0.55,
                        ease: [0.34, 1.25, 0.64, 1],
                      }}
                      style={{ transformStyle: "preserve-3d" }}
                      className="flex items-center justify-center"
                    >
                      <Logo
                        mode={mode}
                        isHovered={isHovered}
                        className="size-5 text-white/85 group-hover:text-lume-primary transition-colors duration-300"
                      />
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.div
                  key="back-icon"
                  initial={{ opacity: 0, scale: 0.7, x: 4 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.7, x: -4 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="flex items-center justify-center"
                >
                  <ArrowLeft className="size-5 text-white/85 group-hover:text-lume-primary transition-all duration-300 group-hover:-translate-x-0.5" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Link>
      </div>

      {/* Global Actions: Search, Performance & Mode Toggle */}
      <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto">
        <SearchButton />
        <PerformanceToggle />
        <ViewModeToggle />
      </div>
    </motion.header>
  )
}
