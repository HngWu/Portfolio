"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { SpellPageLeft } from "./SpellPageLeft"
import { SpellPageRight } from "./SpellPageRight"
import { HalfTitlePage } from "./HalfTitlePage"
import { EpiloguePage } from "./EpiloguePage"
import type { SpellData } from "@/lib/content/experienceSpells"

export type LeafFlipType = "experience" | "opening-prologue" | "closing-epilogue"

export interface PageFlipLeafProps {
  flipType?: LeafFlipType
  direction?: 1 | -1
  currentSpell: SpellData
  targetSpell?: SpellData | null
  currentPageNumber?: number
  targetPageNumber?: number
  totalSpells: number
  spells?: SpellData[]
  onFlipComplete?: () => void
  isMobile?: boolean
  mobileActiveTab?: "left" | "right"
}

export function PageFlipLeaf({
  flipType = "experience",
  direction = 1,
  currentSpell,
  targetSpell,
  currentPageNumber = 1,
  targetPageNumber = 1,
  totalSpells,
  spells = [],
  onFlipComplete,
  isMobile = false,
  mobileActiveTab = "left",
}: PageFlipLeafProps) {
  const isOpeningPrologue = flipType === "opening-prologue"
  const isClosingEpilogue = flipType === "closing-epilogue"
  const isRightHalfLeaf = isOpeningPrologue || isClosingEpilogue || direction === 1

  const initialRotateY = 0
  const targetRotateY = !isOpeningPrologue && !isClosingEpilogue && direction === -1 ? 180 : -180
  const animDuration = isMobile ? 0.9 : 1.1
  const animEase: readonly number[] = [0.32, 0.04, 0.22, 1]

  const activeDestinationSpell = targetSpell ?? currentSpell

  const leafContainerClasses = isMobile
    ? "inset-0"
    : isRightHalfLeaf
    ? "left-1/2 right-0"
    : "left-0 right-1/2"

  const leafTransformOrigin = isMobile
    ? direction === 1
      ? "left center"
      : "right center"
    : isRightHalfLeaf
    ? "left center"
    : "right center"

  const frontFaceBorders = isMobile
    ? "rounded-3xl border border-white/15"
    : isRightHalfLeaf
    ? "rounded-r-3xl border-r border-white/15"
    : "rounded-l-3xl border-l border-white/15"

  const backFaceBorders = isMobile
    ? "rounded-3xl border border-white/15"
    : isRightHalfLeaf
    ? "rounded-l-3xl border-l border-white/15"
    : "rounded-r-3xl border-r border-white/15"

  return (
    <div
      className={`absolute top-0 bottom-0 z-30 pointer-events-none ${leafContainerClasses}`}
      style={{
        perspective: "2600px",
        transformStyle: "preserve-3d",
      }}
    >
      <motion.div
        className="relative w-full h-full"
        style={{
          transformOrigin: leafTransformOrigin,
          transformStyle: "preserve-3d",
          willChange: "transform",
        }}
        initial={{
          rotateY: initialRotateY,
          rotateZ: 0,
          skewY: 0,
          scaleX: 1,
        }}
        animate={{
          rotateY: targetRotateY,
          rotateZ: isRightHalfLeaf ? [0, 2.2, -1.2, 0] : [0, -2.2, 1.2, 0],
          skewY: isRightHalfLeaf ? [0, -3.2, 1.8, 0] : [0, 3.2, -1.8, 0],
          scaleX: [1, 0.86, 0.94, 1],
        }}
        transition={{
          duration: animDuration,
          ease: animEase as unknown as [number, number, number, number],
        }}
        onAnimationComplete={() => {
          if (onFlipComplete) onFlipComplete()
        }}
      >
        {/* Front Face */}
        <div
          className={`absolute inset-0 w-full h-full overflow-hidden bg-[#070912] ${frontFaceBorders}`}
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(0deg) translateZ(0.5px)",
            pointerEvents: "none",
          }}
        >
          {isOpeningPrologue ? (
            <HalfTitlePage onTurnPage={() => {}} />
          ) : isClosingEpilogue ? (
            <SpellPageRight
              spell={currentSpell}
              pageNumber={currentPageNumber}
              isLastPage={currentPageNumber === totalSpells}
              onNextPage={() => {}}
            />
          ) : isMobile ? (
            mobileActiveTab === "left" ? (
              <SpellPageLeft
                spell={currentSpell}
                pageNumber={currentPageNumber}
                totalSpells={totalSpells}
              />
            ) : (
              <SpellPageRight
                spell={currentSpell}
                pageNumber={currentPageNumber}
                isLastPage={false}
                onNextPage={() => {}}
              />
            )
          ) : isRightHalfLeaf ? (
            <SpellPageRight
              spell={currentSpell}
              pageNumber={currentPageNumber}
              isLastPage={false}
              onNextPage={() => {}}
            />
          ) : (
            <SpellPageLeft
              spell={currentSpell}
              pageNumber={currentPageNumber}
              totalSpells={totalSpells}
            />
          )}

          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isRightHalfLeaf
                ? "linear-gradient(to right, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.3) 40%, transparent 100%)"
                : "linear-gradient(to left, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.3) 40%, transparent 100%)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.7, 0.95] }}
            transition={{ duration: animDuration, ease: "easeInOut" }}
          />

          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(to right, transparent 0%, rgba(var(--mode-glow-rgb), 0.25) 50%, transparent 100%)",
            }}
            initial={{ opacity: 0, x: isRightHalfLeaf ? "-60%" : "60%" }}
            animate={{
              opacity: [0, 0.85, 0],
              x: isRightHalfLeaf ? ["-60%", "25%", "120%"] : ["60%", "-25%", "-120%"],
            }}
            transition={{ duration: animDuration, ease: "easeInOut" }}
          />
        </div>

        {/* Back Face */}
        <div
          className={`absolute inset-0 w-full h-full overflow-hidden bg-[#070912] ${backFaceBorders}`}
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: isRightHalfLeaf
              ? "rotateY(180deg) translateZ(0.5px)"
              : "rotateY(-180deg) translateZ(0.5px)",
          }}
        >
          {isOpeningPrologue ? (
            <SpellPageLeft
              spell={activeDestinationSpell}
              pageNumber={1}
              totalSpells={totalSpells}
            />
          ) : isClosingEpilogue ? (
            <EpiloguePage spells={spells} />
          ) : isMobile ? (
            <SpellPageLeft
              spell={activeDestinationSpell}
              pageNumber={targetPageNumber}
              totalSpells={totalSpells}
            />
          ) : isRightHalfLeaf ? (
            <SpellPageLeft
              spell={activeDestinationSpell}
              pageNumber={targetPageNumber}
              totalSpells={totalSpells}
            />
          ) : (
            <SpellPageRight
              spell={activeDestinationSpell}
              pageNumber={targetPageNumber}
              isLastPage={targetPageNumber === totalSpells}
              onNextPage={() => {}}
            />
          )}

          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isRightHalfLeaf
                ? "linear-gradient(to left, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.2) 40%, transparent 100%)"
                : "linear-gradient(to right, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.2) 40%, transparent 100%)",
            }}
            initial={{ opacity: 0.85 }}
            animate={{ opacity: [0.85, 0.35, 0] }}
            transition={{ duration: animDuration, ease: "easeOut" }}
          />

          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(to right, transparent 0%, rgba(var(--mode-glow-rgb), 0.22) 50%, transparent 100%)",
            }}
            initial={{ opacity: 0.8, x: isRightHalfLeaf ? "100%" : "-100%" }}
            animate={{ opacity: 0, x: isRightHalfLeaf ? "-100%" : "100%" }}
            transition={{ duration: animDuration, ease: "easeOut" }}
          />
        </div>
      </motion.div>
    </div>
  )
}

export default PageFlipLeaf
