"use client";

import * as React from "react";
import Image from "next/image";
import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import type { EducationLocation, SheetSnapState } from "@/types/education-map";
import { useViewModeStore } from "@/store/useViewModeStore";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  MapPin,
  Calendar,
  Award,
  GraduationCap,
  Compass,
} from "lucide-react";

export interface GoogleMapsPlacePanelProps {
  location: EducationLocation | null;
  currentIndex: number;
  totalCount: number;
  onPrev: () => void;
  onNext: () => void;
  onSelectIndex?: (index: number) => void;
  onRecenter: () => void;
  // Support both new tri-state sheetSnap and legacy boolean isOpen
  sheetSnap?: SheetSnapState;
  onSnapChange?: (snap: SheetSnapState) => void;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  className?: string;
  isMobileSheet?: boolean;
}

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function getMilestoneLevel(loc: EducationLocation) {
  const norm = `${loc.name} ${loc.program} ${loc.caption || ""}`.toLowerCase();
  if (
    norm.includes("primary") ||
    norm.includes("psle") ||
    norm.includes("peiying") ||
    norm.includes("elementary")
  ) {
    return {
      label: "Primary Education",
      shortLabel: "Primary",
      badgeColor: "#F59E0B",
      badgeBg: "rgba(245, 158, 11, 0.15)",
      badgeBorder: "rgba(245, 158, 11, 0.45)",
      badgeGlow: "rgba(245, 158, 11, 0.3)",
      isUniversity: false,
    };
  }
  if (
    norm.includes("secondary") ||
    norm.includes("o level") ||
    norm.includes("o-level") ||
    norm.includes("chung cheng") ||
    norm.includes("high school")
  ) {
    return {
      label: "Secondary Education",
      shortLabel: "Secondary",
      badgeColor: "#38BDF8",
      badgeBg: "rgba(56, 189, 248, 0.15)",
      badgeBorder: "rgba(56, 189, 248, 0.45)",
      badgeGlow: "rgba(56, 189, 248, 0.3)",
      isUniversity: false,
    };
  }
  if (
    norm.includes("diploma") ||
    norm.includes("polytechnic") ||
    norm.includes("poly") ||
    norm.includes("nyp") ||
    norm.includes("nanyang poly")
  ) {
    return {
      label: "Diploma / Polytechnic",
      shortLabel: "Diploma",
      badgeColor: "#A855F7",
      badgeBg: "rgba(168, 85, 247, 0.15)",
      badgeBorder: "rgba(168, 85, 247, 0.45)",
      badgeGlow: "rgba(168, 85, 247, 0.3)",
      isUniversity: false,
    };
  }
  if (
    norm.includes("university") ||
    norm.includes("bachelor") ||
    norm.includes("degree") ||
    norm.includes("nus") ||
    norm.includes("bcomp") ||
    norm.includes("undergraduate") ||
    norm.includes("stanford")
  ) {
    return {
      label: "University Level",
      shortLabel: "University",
      badgeColor: "#4A8FFF",
      badgeBg: "rgba(74, 143, 255, 0.18)",
      badgeBorder: "rgba(74, 143, 255, 0.55)",
      badgeGlow: "rgba(74, 143, 255, 0.45)",
      isUniversity: true,
    };
  }
  return {
    label: "Academic Milestone",
    shortLabel: "Milestone",
    badgeColor: "#4AFFB4",
    badgeBg: "rgba(74, 255, 180, 0.15)",
    badgeBorder: "rgba(74, 255, 180, 0.4)",
    badgeGlow: "rgba(74, 255, 180, 0.3)",
    isUniversity: false,
  };
}

function formatDateRange(start?: string, end?: string): string {
  if (!start) return "";
  const format = (d: string) => {
    if (!d || d.toLowerCase() === "present") return "Present";
    const parts = d.split("-");
    if (parts.length >= 2) {
      const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1);
      return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    }
    return d;
  };
  return `${format(start)} – ${format(end || "Present")}`;
}

export function GoogleMapsPlacePanel({
  location,
  currentIndex,
  totalCount,
  onPrev,
  onNext,
  onSelectIndex,
  onRecenter,
  sheetSnap = "half",
  onSnapChange,
  isOpen = true,
  onToggleOpen,
  className,
  isMobileSheet = false,
}: GoogleMapsPlacePanelProps) {
  // Synchronous derived-state slide direction so frame 1 always moves the right way
  const [navState, setNavState] = React.useState({ index: currentIndex, direction: 0 });
  if (navState.index !== currentIndex) {
    let dir = currentIndex > navState.index ? 1 : -1;
    if (navState.index === totalCount - 1 && currentIndex === 0) {
      dir = 1;
    } else if (navState.index === 0 && currentIndex === totalCount - 1) {
      dir = -1;
    }
    setNavState({ index: currentIndex, direction: dir });
  }
  const direction = navState.direction;

  const mode = useViewModeStore((s) => s.mode);
  const isDeepDive = mode === "deep";

  if (!location) return null;

  const levelMeta = getMilestoneLevel(location);

  const displayName =
    isDeepDive && location.deepDiveInstitution ? location.deepDiveInstitution : location.name;
  const displayProgram =
    isDeepDive && location.deepDiveDegree ? location.deepDiveDegree : location.program;
  const displayGpa = isDeepDive && location.deepDiveGpa ? location.deepDiveGpa : location.gpa;
  const dateText =
    isDeepDive && location.deepDiveDate
      ? location.deepDiveDate
      : formatDateRange(location.startDate, location.endDate);

  // Shared synchronized motion variants (zero blank mode="wait" gap)
  const slideRowVariants = {
    enter: (dir: number) => ({
      x: dir >= 0 ? 44 : -44,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.3, ease: SMOOTH_EASE },
    },
    exit: (dir: number) => ({
      x: dir >= 0 ? -44 : 44,
      opacity: 0,
      transition: { duration: 0.22, ease: SMOOTH_EASE },
    }),
  };

  const photoVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      scale: 1.05,
      x: dir >= 0 ? 24 : -24,
    }),
    center: {
      opacity: 1,
      scale: 1,
      x: 0,
      transition: { duration: 0.36, ease: SMOOTH_EASE },
    },
    exit: (dir: number) => ({
      opacity: 0,
      scale: 0.98,
      x: dir >= 0 ? -24 : 24,
      transition: { duration: 0.24, ease: SMOOTH_EASE },
    }),
  };

  const titleVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      y: 10,
      x: dir >= 0 ? 18 : -18,
    }),
    center: {
      opacity: 1,
      y: 0,
      x: 0,
      transition: { duration: 0.32, ease: SMOOTH_EASE },
    },
    exit: (dir: number) => ({
      opacity: 0,
      y: -8,
      x: dir >= 0 ? -18 : 18,
      transition: { duration: 0.2, ease: SMOOTH_EASE },
    }),
  };

  const bodyContainerVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      x: dir >= 0 ? 26 : -26,
    }),
    center: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.32, ease: SMOOTH_EASE },
    },
    exit: (dir: number) => ({
      opacity: 0,
      x: dir >= 0 ? -26 : 26,
      transition: { duration: 0.2, ease: SMOOTH_EASE },
    }),
  };

  // Compact chronological milestone dots stepper
  const renderStepDots = (scope: "desktop" | "mobile") => {
    if (totalCount <= 1) return null;
    return (
      <div
        className="flex items-center justify-center gap-1.5"
        role="tablist"
        aria-label="Education milestone progress"
      >
        {Array.from({ length: totalCount }).map((_, idx) => {
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-label={`Jump to milestone ${idx + 1} of ${totalCount}`}
              onClick={() => onSelectIndex?.(idx)}
              className="relative flex items-center justify-center p-1 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-lume-primary rounded-full"
            >
              <span
                className={cn(
                  "block h-1.5 rounded-full transition-all duration-300",
                  isCurrent ? "w-5 bg-transparent" : "w-1.5 bg-white/25 hover:bg-white/50"
                )}
              />
              {isCurrent && (
                <motion.span
                  layoutId={`${scope}-edu-step-active`}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-x-1 h-1.5 rounded-full"
                  style={{
                    backgroundColor: levelMeta.badgeColor,
                    boxShadow: `0 0 10px ${levelMeta.badgeGlow}`,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    );
  };

  // Gesture drag handler for unified mobile bottom sheet
  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const { offset, velocity } = info;
    const isVertical = Math.abs(offset.y) >= Math.abs(offset.x);

    if (isVertical) {
      if (sheetSnap === "peek") {
        if (offset.y < -35 || velocity.y < -250) {
          onSnapChange?.("half");
        }
      } else if (sheetSnap === "half") {
        if (offset.y < -60 || velocity.y < -350) {
          onSnapChange?.("full");
        } else if (offset.y > 60 || velocity.y > 350) {
          onSnapChange?.("peek");
        }
      } else if (sheetSnap === "full") {
        if (offset.y > 70 || velocity.y > 350) {
          onSnapChange?.("half");
        }
      }
    } else {
      if (offset.x < -50 || velocity.x < -300) {
        onNext();
      } else if (offset.x > 50 || velocity.x > 300) {
        onPrev();
      }
    }
  };

  // ==========================================
  // UNIFIED MOBILE TRI-STATE BOTTOM SHEET
  // ==========================================
  if (isMobileSheet) {
    const isPeek = sheetSnap === "peek";
    const isFull = sheetSnap === "full";
    const targetHeight = isFull ? "88dvh" : isPeek ? "auto" : "48dvh";

    return (
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1, height: targetHeight }}
        transition={{
          y: { type: "spring", stiffness: 320, damping: 32 },
          opacity: { duration: 0.28, ease: SMOOTH_EASE },
          height: { type: "spring", stiffness: 340, damping: 34, mass: 0.9 },
        }}
        className={cn(
          "w-full pointer-events-auto flex flex-col rounded-t-3xl",
          isFull ? "h-[88dvh]" : isPeek ? "h-auto" : "h-[48dvh]",
          "bg-[#0a0a0a]/96 backdrop-blur-3xl border-t border-white/15",
          "shadow-[0_-20px_60px_rgba(0,0,0,0.95)] overflow-hidden select-none",
          "pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]",
          className
        )}
      >
        {/* Persistent Draggable Handle */}
        <motion.button
          type="button"
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.2, bottom: 0.16 }}
          onDragEnd={handleDragEnd}
          onClick={() => {
            if (isPeek) onSnapChange?.("half");
            else if (isFull) onSnapChange?.("half");
            else onSnapChange?.("full");
          }}
          title={isPeek ? "Swipe up for place details" : "Drag to resize place details"}
          aria-label="Expand place details handle"
          className="w-full flex items-center justify-center pt-2.5 pb-1 shrink-0 cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/60 rounded-t-3xl touch-none"
        >
          <div className="w-12 h-1.5 rounded-full bg-white/40" />
        </motion.button>

        {/* Smoothly Morphing Peek vs Expanded Inner Surface */}
        <AnimatePresence mode="popLayout" initial={false}>
          {isPeek ? (
            <motion.div
              key="mobile-peek-content"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
              className="flex items-center justify-between px-4 py-2 min-w-0"
            >
              <button
                type="button"
                className="flex items-center gap-3 min-w-0 flex-1 pr-2 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/60 rounded-xl overflow-hidden"
                onClick={() => onSnapChange?.("half")}
                aria-label={`Expand details for ${displayName}`}
              >
                <span
                  className="size-9 rounded-full flex items-center justify-center text-xs font-mono font-bold shrink-0 transition-all duration-300"
                  style={{
                    backgroundColor: levelMeta.badgeColor,
                    color: "#000000",
                    boxShadow: `0 0 14px ${levelMeta.badgeGlow}`,
                  }}
                >
                  {currentIndex + 1}
                </span>
                <AnimatePresence custom={direction} mode="popLayout" initial={false}>
                  <motion.div
                    key={location.id}
                    custom={direction}
                    variants={slideRowVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="flex flex-col min-w-0"
                  >
                    <span className="text-sm font-semibold text-white truncate">
                      {displayName}
                    </span>
                    <span className="text-xs text-white/50 truncate">
                      {displayProgram}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </button>

              <div className="flex items-center gap-1.5 shrink-0 border-l border-white/10 pl-2.5">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={totalCount <= 1}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/80 transition-colors disabled:opacity-30 active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                  title="Previous milestone"
                  aria-label="Previous milestone"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={totalCount <= 1}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/80 transition-colors disabled:opacity-30 active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                  title="Next milestone"
                  aria-label="Next milestone"
                >
                  <ChevronRight className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSnapChange?.("half")}
                  className="p-2 rounded-xl bg-lume-primary/10 hover:bg-lume-primary/20 text-lume-primary transition-colors border border-lume-primary/20 ml-1 active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                  title="Expand place details"
                  aria-label="Expand place details"
                >
                  <ChevronUp className="size-4" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="mobile-expanded-content"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
              className="flex flex-col flex-1 min-h-0"
            >
              {/* Cover Photo & Header Section (supports horizontal swipe) */}
              <motion.div
                drag="x"
                dragDirectionLock={true}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.14}
                onDragEnd={handleDragEnd}
                className={cn(
                  "relative w-full bg-neutral-900 overflow-hidden shrink-0 transition-[height] duration-300 ease-out",
                  isFull ? "h-44 sm:h-52" : "h-32 sm:h-36"
                )}
              >
                <AnimatePresence custom={direction} mode="popLayout" initial={false}>
                  <motion.div
                    key={`mobile-photo-${location.id}`}
                    custom={direction}
                    variants={photoVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="absolute inset-0 w-full h-full"
                  >
                    {location.thumbnail ? (
                      <Image
                        src={location.thumbnail}
                        alt={location.name}
                        fill
                        sizes="100vw"
                        className="object-cover"
                        priority={currentIndex === 0}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-neutral-900 via-neutral-800 to-black flex items-center justify-center">
                        <GraduationCap className="size-16 text-white/20" />
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/50 to-transparent pointer-events-none z-[1]" />

                {/* Top Panel Actions */}
                <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between pointer-events-auto z-[2]">
                  <span
                    className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/80 backdrop-blur-md border shadow-lg flex items-center gap-1.5 transition-all duration-300"
                    style={{
                      borderColor: levelMeta.badgeBorder,
                      color: levelMeta.badgeColor,
                      boxShadow: `0 0 14px ${levelMeta.badgeGlow}`,
                    }}
                  >
                    {levelMeta.isUniversity && <GraduationCap className="size-3 text-[#4A8FFF]" />}
                    <span>
                      {levelMeta.isUniversity ? "Milestone" : `${levelMeta.shortLabel} Milestone`} •{" "}
                      {currentIndex + 1}/{totalCount}
                    </span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onRecenter}
                      className="p-1.5 rounded-full bg-black/80 hover:bg-black text-white/80 transition-all backdrop-blur-md border border-white/10 active:scale-95 min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer"
                      title="Focus on Campus"
                      aria-label="Focus on Campus"
                    >
                      <Compass className="size-3.5 text-lume-primary" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onSnapChange?.(isFull ? "half" : "peek")}
                      className="p-1.5 rounded-full bg-black/80 hover:bg-black text-white/80 transition-all backdrop-blur-md border border-white/10 active:scale-95 min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer"
                      title={isFull ? "Collapse to half view" : "Minimize to peek bar"}
                      aria-label={isFull ? "Collapse to half view" : "Minimize to peek bar"}
                    >
                      <ChevronDown className="size-3.5" />
                    </button>

                    {!isFull && (
                      <button
                        type="button"
                        onClick={() => onSnapChange?.("full")}
                        className="p-1.5 rounded-full bg-black/80 hover:bg-black text-white/80 transition-all backdrop-blur-md border border-white/10 active:scale-95 min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer"
                        title="Expand to full screen"
                        aria-label="Expand to full screen"
                      >
                        <ChevronUp className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Bottom Title on Header Photo (synchronized popLayout) */}
                <div className="absolute bottom-2.5 left-3.5 right-3.5 z-[2] overflow-hidden min-h-[42px]">
                  <AnimatePresence custom={direction} mode="popLayout" initial={false}>
                    <motion.div
                      key={`mobile-title-${location.id}`}
                      custom={direction}
                      variants={titleVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="space-y-0.5"
                    >
                      <h2 className="text-base sm:text-xl font-display font-medium text-white leading-tight drop-shadow-md line-clamp-1">
                        {displayName}
                      </h2>
                      <p className="text-xs text-white/85 font-medium leading-tight drop-shadow-sm line-clamp-1">
                        {displayProgram}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Scrollable Content Body */}
              <div className="relative p-3.5 sm:p-4 space-y-3 overflow-y-auto overflow-x-hidden flex-1 min-h-0 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                <AnimatePresence custom={direction} mode="popLayout" initial={false}>
                  <motion.div
                    key={`mobile-body-${location.id}`}
                    custom={direction}
                    variants={bodyContainerVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="space-y-3"
                  >
                    {/* Quick Metrics Bar */}
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: 0.02, ease: SMOOTH_EASE }}
                      className="flex flex-wrap items-center gap-1.5 sm:gap-2"
                    >
                      {displayGpa && displayGpa !== "-" && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-lume-primary/10 border border-lume-primary/30 text-lume-primary text-xs font-mono font-semibold">
                          <GraduationCap className="size-3.5" />
                          <span>GPA / Score: {displayGpa}</span>
                        </div>
                      )}

                      {dateText && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-white/80 text-xs font-mono">
                          <Calendar className="size-3 text-white/40" />
                          <span>{dateText}</span>
                        </div>
                      )}

                      {(location.city || location.country) && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-white/70 text-xs">
                          <MapPin className="size-3 text-white/40" />
                          <span>
                            {location.city ? `${location.city}, ` : ""}
                            {location.country || "Singapore"}
                          </span>
                        </div>
                      )}
                    </motion.div>

                    {/* Academic Honours Highlight Card */}
                    {location.honours && location.honours !== "-" && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.26, delay: 0.055, ease: SMOOTH_EASE }}
                        className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-1 shadow-[0_0_20px_rgba(245,158,11,0.08)]"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                          <Award className="size-3.5" />
                          <span>Honours & Recognition</span>
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed text-amber-200 font-medium">
                          {location.honours}
                        </p>
                      </motion.div>
                    )}

                    {/* Deep-Dive Academic Coordinates & Telemetry */}
                    {isDeepDive && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.26, delay: 0.085, ease: SMOOTH_EASE }}
                        className="p-2.5 rounded-xl bg-mode-accent/10 border border-mode-accent/25 text-[11px] font-mono text-white/75 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span>
                          GEO: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                        </span>
                        <span className="text-mode-accent-bright uppercase">
                          {levelMeta.shortLabel} Track
                        </span>
                      </motion.div>
                    )}

                    {/* Milestone Overview Narrative */}
                    {location.caption && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: 0.11, ease: SMOOTH_EASE }}
                        className="space-y-1"
                      >
                        <span className="text-[10px] uppercase font-mono tracking-widest text-white/45 block">
                          Milestone Overview
                        </span>
                        <p className="text-xs sm:text-sm text-white/80 leading-relaxed bg-white/[0.02] p-3 rounded-xl border border-white/5 font-sans">
                          {location.caption}
                        </p>
                      </motion.div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Footer Navigation Bar with Milestone Journey Stepper */}
              <div className="px-3 pt-2 pb-3 bg-black/80 border-t border-white/10 flex flex-col gap-2 shrink-0">
                {renderStepDots("mobile")}
                <div className="flex items-center justify-between gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={onPrev}
                    disabled={totalCount <= 1}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-mono text-xs font-medium transition-colors duration-200 cursor-pointer",
                      "bg-white/5 hover:bg-white/15 text-white/80 hover:text-white border border-white/10",
                      "disabled:opacity-30 disabled:pointer-events-none min-h-[42px]"
                    )}
                    aria-label="Previous milestone"
                  >
                    <ChevronLeft className="size-3.5" />
                    <span>Previous</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={onNext}
                    disabled={totalCount <= 1}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-mono text-xs font-semibold transition-colors duration-200 cursor-pointer",
                      "bg-lume-primary text-black hover:bg-lume-primary/90 shadow-[0_0_20px_rgba(74,255,180,0.25)]",
                      "disabled:opacity-30 disabled:pointer-events-none min-h-[42px]"
                    )}
                    aria-label="Next milestone"
                  >
                    <span>Next Milestone</span>
                    <ChevronRight className="size-3.5" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  // ==========================================
  // UNIFIED DESKTOP & TABLET SIDEBAR PANEL
  // ==========================================
  return (
    <div
      className={cn(
        "pointer-events-auto w-full flex flex-col min-h-0",
        isOpen ? "flex-1" : "shrink-0",
        className
      )}
    >
      <div
        className={cn(
          "relative w-full overflow-hidden flex flex-col",
          isOpen ? "flex-1 min-h-0" : "shrink-0",
          "bg-[#0a0a0a]/95 backdrop-blur-3xl",
          "rounded-2xl border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {!isOpen ? (
            <motion.div
              key="desktop-collapsed-bar"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: SMOOTH_EASE }}
              className="w-full flex items-center justify-between p-3.5 select-none"
            >
              <div className="flex items-center gap-3 min-w-0 pr-2 overflow-hidden">
                <span
                  className="size-9 rounded-full flex items-center justify-center text-xs font-mono font-bold shrink-0 transition-all duration-300"
                  style={{
                    backgroundColor: levelMeta.badgeColor,
                    color: "#000000",
                    boxShadow: `0 0 14px ${levelMeta.badgeGlow}`,
                  }}
                >
                  {currentIndex + 1}
                </span>
                <AnimatePresence custom={direction} mode="popLayout" initial={false}>
                  <motion.div
                    key={`desktop-collapsed-${location.id}`}
                    custom={direction}
                    variants={slideRowVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="flex flex-col min-w-0"
                  >
                    <span className="text-sm sm:text-base font-semibold text-white truncate">
                      {displayName}
                    </span>
                    <span className="text-xs text-white/50 truncate">
                      {displayProgram}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 border-l border-white/10 pl-2.5">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={totalCount <= 1}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/80 transition-colors disabled:opacity-30 active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                  title="Previous milestone"
                  aria-label="Previous milestone"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={totalCount <= 1}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/80 transition-colors disabled:opacity-30 active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                  title="Next milestone"
                  aria-label="Next milestone"
                >
                  <ChevronRight className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={onToggleOpen}
                  className="p-2 rounded-xl bg-lume-primary/10 hover:bg-lume-primary/20 text-lume-primary transition-colors border border-lume-primary/20 ml-1 active:scale-95 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                  title="Expand place details"
                  aria-label="Expand place details"
                >
                  <ChevronUp className="size-4" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="desktop-expanded-body"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.26, ease: SMOOTH_EASE }}
              className="flex flex-col flex-1 min-h-0 w-full"
            >
              {/* Header Cover Photo */}
              <div className="relative w-full h-44 sm:h-52 md:h-56 lg:h-64 bg-neutral-900 overflow-hidden shrink-0">
                <AnimatePresence custom={direction} mode="popLayout" initial={false}>
                  <motion.div
                    key={`desktop-photo-${location.id}`}
                    custom={direction}
                    variants={photoVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="absolute inset-0 w-full h-full"
                  >
                    {location.thumbnail ? (
                      <Image
                        src={location.thumbnail}
                        alt={location.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 480px, 540px"
                        className="object-cover"
                        priority={currentIndex === 0}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-neutral-900 via-neutral-800 to-black flex items-center justify-center">
                        <GraduationCap className="size-16 sm:size-20 text-white/20" />
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/45 to-transparent pointer-events-none z-[1]" />

                {/* Top Panel Actions */}
                <div className="absolute top-3 left-3 right-3 sm:top-3.5 sm:left-3.5 sm:right-3.5 flex items-center justify-between pointer-events-auto z-[2]">
                  <span
                    className="text-[11px] sm:text-xs font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-black/80 backdrop-blur-md border shadow-lg flex items-center gap-1.5 transition-all duration-300"
                    style={{
                      borderColor: levelMeta.badgeBorder,
                      color: levelMeta.badgeColor,
                      boxShadow: `0 0 16px ${levelMeta.badgeGlow}`,
                    }}
                  >
                    {levelMeta.isUniversity && <GraduationCap className="size-3.5 text-[#4A8FFF]" />}
                    <span>
                      {levelMeta.label} • Milestone {currentIndex + 1}/{totalCount}
                    </span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onRecenter}
                      className="p-2 rounded-full bg-black/80 hover:bg-black text-white/80 hover:text-white transition-all backdrop-blur-md border border-white/10 shadow-lg active:scale-95 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                      title="Focus on Campus"
                      aria-label="Focus on Campus"
                    >
                      <Compass className="size-4 text-lume-primary" />
                    </button>

                    <button
                      type="button"
                      onClick={onToggleOpen}
                      className="p-2 rounded-full bg-black/80 hover:bg-black text-white/80 hover:text-white transition-all backdrop-blur-md border border-white/10 shadow-lg active:scale-95 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                      title="Minimize Place Details"
                      aria-label="Minimize place details"
                    >
                      <ChevronUp className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Bottom Title on Header Photo (synchronized popLayout) */}
                <div className="absolute bottom-3 left-4 right-4 sm:bottom-4 sm:left-5 sm:right-5 z-[2] overflow-hidden min-h-[54px]">
                  <AnimatePresence custom={direction} mode="popLayout" initial={false}>
                    <motion.div
                      key={`desktop-title-${location.id}`}
                      custom={direction}
                      variants={titleVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="space-y-1"
                    >
                      <h2 className="text-lg sm:text-2xl md:text-3xl font-display font-medium text-white leading-tight drop-shadow-md">
                        {displayName}
                      </h2>
                      <p className="text-xs sm:text-sm md:text-base text-white/85 font-medium leading-tight drop-shadow-sm">
                        {displayProgram}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Scrollable Content Body */}
              <div className="relative p-4 sm:p-5 md:p-6 space-y-4 sm:space-y-5 overflow-y-auto overflow-x-hidden flex-1 min-h-0 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                <AnimatePresence custom={direction} mode="popLayout" initial={false}>
                  <motion.div
                    key={`desktop-body-${location.id}`}
                    custom={direction}
                    variants={bodyContainerVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="space-y-4 sm:space-y-5"
                  >
                    {/* Quick Metrics Bar */}
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: 0.02, ease: SMOOTH_EASE }}
                      className="flex flex-wrap items-center gap-2 sm:gap-2.5"
                    >
                      {displayGpa && displayGpa !== "-" && (
                        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-lume-primary/10 border border-lume-primary/30 text-lume-primary text-xs sm:text-sm font-mono font-semibold shadow-[0_0_15px_rgba(74,255,180,0.1)]">
                          <GraduationCap className="size-4" />
                          <span>GPA / Score: {displayGpa}</span>
                        </div>
                      )}

                      {dateText && (
                        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-white/80 text-xs sm:text-sm font-mono">
                          <Calendar className="size-3.5 text-white/40" />
                          <span>{dateText}</span>
                        </div>
                      )}

                      {(location.city || location.country) && (
                        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-white/70 text-xs sm:text-sm">
                          <MapPin className="size-3.5 text-white/40" />
                          <span>
                            {location.city ? `${location.city}, ` : ""}
                            {location.country || "Singapore"}
                          </span>
                        </div>
                      )}
                    </motion.div>

                    {/* Honours / Recognition Highlight Card */}
                    {location.honours && location.honours !== "-" && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: 0.055, ease: SMOOTH_EASE }}
                        className="p-3.5 sm:p-4 md:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-1.5 shadow-[0_0_20px_rgba(245,158,11,0.08)]"
                      >
                        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400 font-bold">
                          <Award className="size-4" />
                          <span>Academic Honours & Awards</span>
                        </div>
                        <p className="text-xs sm:text-sm md:text-base leading-relaxed text-amber-200 font-medium">
                          {location.honours}
                        </p>
                      </motion.div>
                    )}

                    {/* Deep-Dive Coordinate & Curriculum Metadata */}
                    {isDeepDive && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: 0.085, ease: SMOOTH_EASE }}
                        className="p-3.5 rounded-2xl bg-mode-accent/10 border border-mode-accent/25 text-xs font-mono text-white/80 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span>
                          GEO TELEMETRY: {location.lat.toFixed(4)}°N, {location.lng.toFixed(4)}°E
                        </span>
                        <span className="text-mode-accent-bright uppercase">
                          {levelMeta.shortLabel} Stage · {location.type}
                        </span>
                      </motion.div>
                    )}

                    {/* Narrative Summary / Description */}
                    {location.caption && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.115, ease: SMOOTH_EASE }}
                        className="space-y-1.5 sm:space-y-2"
                      >
                        <span className="text-[11px] sm:text-xs uppercase font-mono tracking-widest text-white/45 block">
                          Milestone Overview
                        </span>
                        <p className="text-xs sm:text-sm md:text-base text-white/80 leading-relaxed bg-white/[0.02] p-3.5 sm:p-4 md:p-5 rounded-2xl border border-white/5 font-sans">
                          {location.caption}
                        </p>
                      </motion.div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Footer Navigation Bar with Milestone Journey Stepper */}
              <div className="px-3.5 sm:px-4 pt-2.5 pb-3.5 sm:pb-4 bg-black/70 border-t border-white/10 flex flex-col gap-2.5 shrink-0">
                {renderStepDots("desktop")}
                <div className="flex items-center justify-between gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={onPrev}
                    disabled={totalCount <= 1}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-2 py-3 sm:py-3.5 px-4 rounded-xl font-mono text-xs sm:text-sm font-medium transition-colors duration-200 cursor-pointer",
                      "bg-white/5 hover:bg-white/15 text-white/80 hover:text-white border border-white/10",
                      "disabled:opacity-30 disabled:pointer-events-none min-h-[44px]"
                    )}
                    aria-label="Previous milestone"
                  >
                    <ChevronLeft className="size-4" />
                    <span>Previous</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={onNext}
                    disabled={totalCount <= 1}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-2 py-3 sm:py-3.5 px-4 rounded-xl font-mono text-xs sm:text-sm font-semibold transition-colors duration-200 cursor-pointer",
                      "bg-lume-primary text-black hover:bg-lume-primary/90 shadow-[0_0_20px_rgba(74,255,180,0.25)]",
                      "disabled:opacity-30 disabled:pointer-events-none min-h-[44px]"
                    )}
                    aria-label="Next milestone"
                  >
                    <span>Next Milestone</span>
                    <ChevronRight className="size-4" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
