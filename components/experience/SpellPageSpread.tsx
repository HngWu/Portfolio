"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { SpellPageLeft } from "./SpellPageLeft"
import { SpellPageRight } from "./SpellPageRight"
import { PageFlipLeaf } from "./PageFlipLeaf"
import { BookmarkRibbon } from "./BookmarkRibbon"
import { BookThumbTabs } from "./BookThumbTabs"
import { SpellOpeningFlourish } from "./SpellOpeningFlourish"
import { BlankRunicPage } from "./BlankRunicPage"
import { HalfTitlePage } from "./HalfTitlePage"
import { EpiloguePage } from "./EpiloguePage"
import { AfterwordPage } from "./AfterwordPage"
import type { SpellData } from "@/lib/content/experienceSpells"
import { ChevronLeft, ChevronRight } from "lucide-react"

export type BookLifecycle =
  | "prologue"
  | "opening-flip"
  | "idle"
  | "turning-page"
  | "closing-flip"
  | "epilogue"
  | "exiting"

interface SpellPageSpreadProps {
  lifecycle: BookLifecycle
  onLifecycleAdvance: (nextState: BookLifecycle) => void
  onOpeningFlip: () => void
  onReturnHome: () => void
  onBackFromEpilogue: () => void

  currentSpell: SpellData
  targetSpell: SpellData | null
  currentIndex: number
  targetIndex: number | null
  totalSpells: number
  direction: 1 | -1 | 0
  isTurning: boolean
  onNextPage: () => void
  onPrevPage: () => void
  onFlipComplete: () => void

  spells: SpellData[]
  onSelectRole: (index: number) => void
}

export function SpellPageSpread({
  lifecycle,
  onLifecycleAdvance,
  onOpeningFlip,
  onReturnHome,
  onBackFromEpilogue,
  currentSpell,
  targetSpell,
  currentIndex,
  targetIndex,
  totalSpells,
  direction,
  isTurning,
  onNextPage,
  onPrevPage,
  onFlipComplete,
  spells,
  onSelectRole,
}: SpellPageSpreadProps) {
  const isFirstPage = currentIndex === 0
  const isIdle = lifecycle === "idle" || lifecycle === "turning-page"

  const baseLeftSpell = isTurning && direction === -1 && targetSpell ? targetSpell : currentSpell
  const baseLeftPage = isTurning && direction === -1 && targetIndex !== null ? targetIndex + 1 : currentIndex + 1

  const baseRightSpell = isTurning && direction === 1 && targetSpell ? targetSpell : currentSpell
  const baseRightPage = isTurning && direction === 1 && targetIndex !== null ? targetIndex + 1 : currentIndex + 1

  return (
    <div
      className="relative w-full max-w-[1220px] mx-auto h-[min(78vh,780px)] min-h-[520px] flex items-center justify-center p-1 sm:p-2"
      style={{
        perspective: "2600px",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Multi-tier ambient ground shadows with mode accent tint */}
      <div className="absolute -bottom-6 inset-x-8 h-14 bg-black/80 blur-2xl rounded-full pointer-events-none z-0" />
      <div className="absolute -bottom-8 inset-x-16 h-16 bg-[var(--mode-accent)]/12 blur-3xl rounded-full pointer-events-none z-0 transition-colors duration-500" />

      {/* Indexed Thumb Tabs (now visible from lg+) */}
      {isIdle && (
        <BookThumbTabs
          spells={spells}
          activeIndex={currentIndex}
          targetIndex={targetIndex}
          isTurning={isTurning}
          onSelectRole={onSelectRole}
        />
      )}

      {/* Translucent 3D Hardcover Casing letting ArcaneBackground shine around & subtly through */}
      <div
        className="relative w-full h-full p-1 border border-white/15 rounded-[28px] bg-gradient-to-b from-[#161c30]/78 via-[#0a0e1b]/75 to-[#04060d]/82 shadow-[0_30px_90px_rgba(0,0,0,0.8),0_12px_35px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.16)] backdrop-blur-2xl z-10 transition-colors duration-300"
        style={{
          perspective: "2600px",
          transformStyle: "preserve-3d",
        }}
      >
        <div className="relative w-full h-full overflow-hidden border-b-[3px] border-b-[#121828]/80 border-l-[3px] border-l-[#1b233a]/80 border-r-[3px] border-r-[#1b233a]/80 rounded-3xl bg-[#060911]/82 shadow-[inset_0_0_40px_rgba(0,0,0,0.75)]">
          {/* Top edge mode highlight */}
          <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--mode-accent)]/50 to-transparent pointer-events-none z-40 transition-colors duration-300" />

          {/* Corner ornaments */}
          <div className="absolute top-2.5 left-2.5 size-4 border-t-2 border-l-2 border-[var(--mode-accent)]/55 rounded-tl pointer-events-none z-40 transition-colors duration-300" />
          <div className="absolute bottom-2.5 left-2.5 size-4 border-b-2 border-l-2 border-[var(--mode-accent)]/55 rounded-bl pointer-events-none z-40 transition-colors duration-300" />
          <div className="absolute top-2.5 right-2.5 size-4 border-t-2 border-r-2 border-[var(--mode-accent)]/55 rounded-tr pointer-events-none z-40 transition-colors duration-300" />
          <div className="absolute bottom-2.5 right-2.5 size-4 border-b-2 border-r-2 border-[var(--mode-accent)]/55 rounded-br pointer-events-none z-40 transition-colors duration-300" />

          {/* Central Spine Gutter */}
          <div className="absolute left-1/2 top-0 bottom-0 w-7 -translate-x-1/2 z-20 pointer-events-none">
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-white/[0.06] to-black/85 shadow-[inset_0_0_10px_rgba(0,0,0,0.9)]" />
            <div className="absolute left-1/2 top-0 bottom-0 w-[1.5px] -translate-x-1/2 bg-white/20" />
            <div className="absolute top-6 left-1/2 -translate-x-1/2 size-1.5 rounded-full bg-[var(--mode-accent)]/75 shadow-[0_0_8px_var(--mode-accent)] transition-colors duration-300" />
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 size-1.5 rounded-full bg-[var(--mode-accent)]/75 shadow-[0_0_8px_var(--mode-accent)] transition-colors duration-300" />
          </div>

          <SpellOpeningFlourish
            mode={lifecycle === "opening-flip" ? "opening" : lifecycle === "closing-flip" ? "closing" : "idle"}
          />

          {isIdle && (
            <BookmarkRibbon
              currentChapter={currentIndex + 1}
              totalChapters={totalSpells}
              realmName={currentSpell.realm}
            />
          )}

          {/* Margin Navigation Zones */}
          {isIdle && !isFirstPage && !isTurning && (
            <button
              type="button"
              onClick={onPrevPage}
              aria-label="Previous chapter"
              className="flex absolute left-0 top-0 bottom-0 w-14 z-20 items-center justify-start pl-2.5 opacity-0 hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-w-resize group/leftedge"
            >
              <div className="size-9 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-white/80 group-hover/leftedge:text-[var(--mode-accent-bright)] group-hover/leftedge:scale-110 transition-all shadow-lg">
                <ChevronLeft className="size-5" />
              </div>
            </button>
          )}

          {isIdle && !isTurning && (
            <button
              type="button"
              onClick={onNextPage}
              aria-label={currentIndex === totalSpells - 1 ? "Open epilogue" : "Next chapter"}
              className="flex absolute right-0 top-0 bottom-0 w-14 z-20 items-center justify-end pr-2.5 opacity-0 hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-e-resize group/rightedge"
            >
              <div className="size-9 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-white/80 group-hover/rightedge:text-[var(--mode-accent-bright)] group-hover/rightedge:scale-110 transition-all shadow-lg">
                <ChevronRight className="size-5" />
              </div>
            </button>
          )}

          {/* Base Spread Layer */}
          <div className="grid grid-cols-2 w-full h-full">
            <div className="relative border-r border-white/10 bg-white/[0.01] h-full overflow-hidden block">
              {lifecycle === "prologue" || lifecycle === "opening-flip" ? (
                <BlankRunicPage side="left" variant={1} />
              ) : lifecycle === "epilogue" ? (
                <EpiloguePage spells={spells} />
              ) : (
                <SpellPageLeft
                  spell={baseLeftSpell}
                  pageNumber={baseLeftPage}
                  totalSpells={totalSpells}
                  isRevealing={false}
                />
              )}

              {isIdle && isTurning && direction === -1 && (
                <motion.div
                  className="absolute inset-0 bg-black pointer-events-none"
                  initial={{ opacity: 0.55 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                />
              )}
            </div>

            <div className="relative bg-white/[0.01] h-full overflow-hidden block">
              {lifecycle === "prologue" ? (
                <HalfTitlePage onTurnPage={onOpeningFlip} />
              ) : lifecycle === "opening-flip" ? (
                <SpellPageRight
                  spell={spells[0]}
                  pageNumber={1}
                  isLastPage={spells.length <= 1}
                  onNextPage={onNextPage}
                  isRevealing={false}
                />
              ) : lifecycle === "closing-flip" || lifecycle === "epilogue" ? (
                <AfterwordPage
                  onReturnHome={onReturnHome}
                  onBackToChapters={onBackFromEpilogue}
                />
              ) : (
                <SpellPageRight
                  spell={baseRightSpell}
                  pageNumber={baseRightPage}
                  isLastPage={baseRightPage === totalSpells}
                  onNextPage={onNextPage}
                  isRevealing={false}
                />
              )}

              {isIdle && isTurning && direction === 1 && (
                <motion.div
                  className="absolute inset-0 bg-black pointer-events-none"
                  initial={{ opacity: 0.55 }}
                  animate={{ opacity: 0.8 }}
                  transition={{ duration: 0.48, ease: "easeOut" }}
                />
              )}
            </div>
          </div>

          {/* 3D Flipping Leaf */}
          {lifecycle === "opening-flip" && (
            <PageFlipLeaf
              flipType="opening-prologue"
              direction={1}
              currentSpell={spells[0]}
              targetSpell={spells[0]}
              currentPageNumber={1}
              targetPageNumber={1}
              totalSpells={totalSpells}
              onFlipComplete={() => onLifecycleAdvance("idle")}
            />
          )}

          {lifecycle === "closing-flip" && (
            <PageFlipLeaf
              flipType="closing-epilogue"
              direction={1}
              currentSpell={currentSpell}
              targetSpell={currentSpell}
              currentPageNumber={currentIndex + 1}
              targetPageNumber={currentIndex + 1}
              totalSpells={totalSpells}
              spells={spells}
              onFlipComplete={() => onLifecycleAdvance("epilogue")}
            />
          )}

          {isIdle && isTurning && targetSpell && direction !== 0 && (
            <PageFlipLeaf
              flipType="experience"
              direction={direction as 1 | -1}
              currentSpell={currentSpell}
              targetSpell={targetSpell}
              currentPageNumber={currentIndex + 1}
              targetPageNumber={(targetIndex ?? currentIndex) + 1}
              totalSpells={totalSpells}
              onFlipComplete={onFlipComplete}
            />
          )}
        </div>
      </div>
    </div>
  )
}
