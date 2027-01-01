"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import type {
  EducationLocation,
  EducationMapProps,
  EducationType,
  SheetSnapState,
} from "@/types/education-map";
import rawEducationLocations from "@/data/education-locations.json";
import { GoogleMapsSearchBar } from "./GoogleMapsSearchBar";
import { GoogleMapsPlacePanel } from "./GoogleMapsPlacePanel";
import { GoogleMapsControls } from "./GoogleMapsControls";
import { ViewModeToggle } from "@/components/nav/ViewModeToggle";
import { PerformanceToggle } from "@/components/nav/PerformanceToggle";
import { SearchButton } from "@/components/nav/SearchButton";
import { usePageTransition } from "@/hooks/usePageTransition";
import { useNavigationStore } from "@/store/useNavigationStore";
import { cn } from "@/lib/utils";
import { Compass } from "lucide-react";

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Client-only dynamic import of the Leaflet Map Engine
const EducationMapLeaflet = dynamic(() => import("./EducationMapLeaflet"), {
  ssr: false,
  loading: () => null,
});

function MapSkeletonOverlay() {
  return (
    <motion.div
      key="education-map-skeleton"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: SMOOTH_EASE }}
      className="absolute inset-0 z-[5] bg-[#050505] overflow-hidden flex flex-col items-center justify-center pointer-events-none"
    >
      {/* Animated Subtle Grid Lines matching Obsidian Glass theme */}
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(var(--lume-primary)_1px,transparent_1px)] [background-size:24px_24px]" />

      {/* Shimmer Pulse Auras */}
      <div className="relative flex flex-col items-center gap-4 z-10">
        <div className="relative size-16 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-[var(--lume-primary)]/20 animate-ping" />
          <div className="size-12 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl flex items-center justify-center shadow-[0_0_30px_rgba(74,255,180,0.25)]">
            <Compass className="size-6 text-[var(--lume-primary)] animate-pulse" />
          </div>
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="text-xs font-mono font-medium tracking-widest text-white/90 uppercase">
            Loading Geographic Map...
          </span>
          <span className="text-[10px] font-mono text-white/40">
            Singapore Academic Journey Atlas
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export interface FullEducationMapProps extends EducationMapProps {
  fullViewport?: boolean;
}

export function EducationMap({
  education: dbEducation,
  locations: customLocations,
  initialActiveId,
  className,
  theme: initialTheme = "dark",
  fullViewport = true,
  onSelectLocation,
}: FullEducationMapProps) {
  const { navigateWithTransition } = usePageTransition();
  const curtainState = useNavigationStore((s) => s.curtainState);
  const chromeVisible = curtainState === "revealing" || curtainState === "idle";

  const [isMapReady, setIsMapReady] = React.useState(false);
  const hasReportedReadyRef = React.useRef(false);

  const reportReadyOnce = React.useCallback(() => {
    if (hasReportedReadyRef.current) return;
    hasReportedReadyRef.current = true;
    useNavigationStore.getState().reportPageLoaded("/education");
  }, []);

  const handleMapReady = React.useCallback(() => {
    setIsMapReady(true);
    reportReadyOnce();
  }, [reportReadyOnce]);

  // Failsafe so slow networks/chunks never trap the transition curtain
  React.useEffect(() => {
    const timer = window.setTimeout(reportReadyOnce, 600);
    return () => window.clearTimeout(timer);
  }, [reportReadyOnce]);

  // Transform dbEducation or customLocations to EducationLocation array
  const allLocations: EducationLocation[] = React.useMemo(() => {
    if (dbEducation && dbEducation.length > 0) {
      return dbEducation
        .map((edu, idx) => ({
          id: edu.id || `edu-${idx}`,
          name: edu.institution || "Educational Institution",
          program: edu.degree || "Academic Milestone",
          type: (edu.type as EducationType) || "degree",
          lat: edu.lat ?? 1.3521,
          lng: edu.lng ?? 103.8198,
          startDate: edu.startDate || "2020-01",
          endDate: edu.endDate || "Present",
          gpa: edu.gpa,
          honours: edu.honours,
          deepDiveDegree: edu.deepDiveDegree,
          deepDiveInstitution: edu.deepDiveInstitution,
          deepDiveDate: edu.deepDiveDate,
          deepDiveGpa: edu.deepDiveGpa,
          city: edu.city || "Singapore",
          country: edu.country || "Singapore",
          caption:
            edu.caption ||
            (edu.honours && edu.honours !== "-"
              ? `${edu.degree} at ${edu.institution} (${edu.honours}).`
              : `${edu.degree} foundations at ${edu.institution}.`),
          thumbnail: edu.thumbnail,
        }))
        .sort((a, b) => a.startDate.localeCompare(b.startDate));
    }

    if (customLocations && customLocations.length > 0) {
      return [...customLocations].sort((a, b) => a.startDate.localeCompare(b.startDate));
    }

    return (rawEducationLocations as EducationLocation[]).sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );
  }, [dbEducation, customLocations]);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState("all");
  const [activeId, setActiveId] = React.useState<string | null>(
    initialActiveId || (allLocations.length > 0 ? allLocations[0].id : null)
  );

  // Tri-state Google Maps bottom sheet snap state (peek, half, full)
  const [sheetSnap, setSheetSnap] = React.useState<SheetSnapState>("half");
  const isPlacePanelOpen = sheetSnap !== "peek";

  const [mapTheme, setMapTheme] = React.useState<"light" | "dark" | "auto">(initialTheme);
  const [mapStyle, setMapStyle] = React.useState<"high-res" | "minimal">("minimal");

  // Zoom and recenter triggers
  const [zoomInTrigger, setZoomInTrigger] = React.useState(0);
  const [zoomOutTrigger, setZoomOutTrigger] = React.useState(0);
  const [recenterTrigger, setRecenterTrigger] = React.useState(0);

  // Filtered locations matching name, program, caption, honours, and category
  const filteredLocations = React.useMemo(() => {
    return allLocations.filter((loc) => {
      const normProg = (loc.program || "").toLowerCase();
      const normName = (loc.name || "").toLowerCase();
      const normCaption = (loc.caption || "").toLowerCase();
      const fullText = `${normName} ${normProg} ${normCaption} ${loc.type || ""}`;

      if (selectedCategory !== "all") {
        if (selectedCategory === "primary") {
          const isPrimary =
            fullText.includes("primary") ||
            fullText.includes("psle") ||
            fullText.includes("peiying") ||
            fullText.includes("elementary");
          if (!isPrimary) return false;
        } else if (selectedCategory === "secondary") {
          const isSecondary =
            fullText.includes("secondary") ||
            fullText.includes("o level") ||
            fullText.includes("o-level") ||
            fullText.includes("high school") ||
            fullText.includes("chung cheng") ||
            fullText.includes("gce");
          if (!isSecondary) return false;
        } else if (selectedCategory === "diploma") {
          const isDiploma =
            fullText.includes("diploma") ||
            fullText.includes("polytechnic") ||
            fullText.includes("poly") ||
            fullText.includes("nyp") ||
            fullText.includes("nanyang poly");
          if (!isDiploma) return false;
        } else if (selectedCategory === "degree") {
          const isUniversity =
            fullText.includes("university") ||
            fullText.includes("bachelor") ||
            fullText.includes("degree") ||
            fullText.includes("nus") ||
            fullText.includes("bcomp") ||
            fullText.includes("undergraduate");
          if (!isUniversity) return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = normName.includes(q);
        const matchProg = normProg.includes(q);
        const matchCity = (loc.city || "").toLowerCase().includes(q);
        const matchHonours = (loc.honours || "").toLowerCase().includes(q);
        const matchCaption = normCaption.includes(q);
        if (!matchName && !matchProg && !matchCity && !matchHonours && !matchCaption) return false;
      }

      return true;
    });
  }, [allLocations, selectedCategory, searchQuery]);

  const activeIndex = filteredLocations.findIndex((l) => l.id === activeId);
  const safeActiveIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeLocation =
    filteredLocations.length > 0 ? filteredLocations[safeActiveIndex] : null;
  const resolvedActiveId = activeLocation?.id ?? null;

  const handleSelectLocation = React.useCallback(
    (loc: EducationLocation) => {
      setActiveId(loc.id);
      setSheetSnap("half");
      onSelectLocation?.(loc);
    },
    [onSelectLocation]
  );

  const handleSelectIndex = React.useCallback(
    (idx: number) => {
      const loc = filteredLocations[idx];
      if (!loc) return;
      handleSelectLocation(loc);
    },
    [filteredLocations, handleSelectLocation]
  );

  const handlePrev = React.useCallback(() => {
    if (filteredLocations.length === 0) return;
    const nextIdx = safeActiveIndex <= 0 ? filteredLocations.length - 1 : safeActiveIndex - 1;
    handleSelectLocation(filteredLocations[nextIdx]);
  }, [safeActiveIndex, filteredLocations, handleSelectLocation]);

  const handleNext = React.useCallback(() => {
    if (filteredLocations.length === 0) return;
    const nextIdx = safeActiveIndex >= filteredLocations.length - 1 ? 0 : safeActiveIndex + 1;
    handleSelectLocation(filteredLocations[nextIdx]);
  }, [safeActiveIndex, filteredLocations, handleSelectLocation]);

  const handleMapClick = React.useCallback(() => {
    setSheetSnap("peek");
  }, []);

  // Keyboard navigation (Arrow keys for prev/next, Escape to collapse full sheet or exit)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        e.preventDefault();
        if (sheetSnap === "full") {
          setSheetSnap("half");
        } else {
          navigateWithTransition("/");
        }
        return;
      }

      if (isInput) return;

      if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === "ArrowRight") {
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePrev, handleNext, sheetSnap, navigateWithTransition]);

  const handleRecenter = () => {
    setRecenterTrigger((prev) => prev + 1);
  };

  const handleToggleMapStyle = () => {
    setMapStyle((prev) => (prev === "minimal" ? "high-res" : "minimal"));
  };

  const mobileRecenterOffset =
    sheetSnap === "peek"
      ? "calc(108px + env(safe-area-inset-bottom, 0px))"
      : sheetSnap === "half"
      ? "calc(48dvh + 1rem)"
      : "calc(88dvh + 1rem)";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "relative w-full h-[100dvh] overflow-hidden bg-[#050505] select-none",
          fullViewport ? "w-screen fixed inset-0 z-30" : "h-[650px] rounded-3xl border border-white/10",
          className
        )}
      >
        {/* Screen Reader Accessible Fallback List */}
        <div className="sr-only">
          <h2>Chronological Education Journey in Singapore</h2>
          <ul>
            {allLocations.map((loc, idx) => (
              <li key={loc.id}>
                <h3>
                  {idx + 1}. {loc.name} - {loc.program} ({loc.type})
                </h3>
                <p>
                  Period: {loc.startDate} to {loc.endDate}
                </p>
                <p>
                  Location: {loc.city}, {loc.country}
                </p>
                <p>{loc.caption}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* Fullscreen Leaflet Map Canvas + Smooth Skeleton Crossfade */}
        <div className="absolute inset-0 z-0 w-full h-full">
          <EducationMapLeaflet
            locations={filteredLocations}
            activeId={resolvedActiveId}
            activeIndex={safeActiveIndex}
            onSelectLocation={handleSelectLocation}
            theme={mapTheme}
            mapStyle={mapStyle}
            isPanelOpen={isPlacePanelOpen}
            sheetSnap={sheetSnap}
            isCurtainRevealing={chromeVisible}
            onMapReady={handleMapReady}
            onMapClick={handleMapClick}
            zoomInTrigger={zoomInTrigger}
            zoomOutTrigger={zoomOutTrigger}
            recenterTrigger={recenterTrigger}
          />
          <AnimatePresence>{!isMapReady && <MapSkeletonOverlay />}</AnimatePresence>
        </div>

        {/* DESKTOP & TABLET MODE: Single persistent fixed shell (collapses card cleanly without container snapping) */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: chromeVisible ? 1 : 0, x: chromeVisible ? 0 : -24 }}
          transition={{ duration: 0.42, ease: SMOOTH_EASE }}
          className="hidden sm:flex fixed left-0 top-0 bottom-0 z-[450] w-full sm:w-[420px] md:w-[480px] lg:w-[520px] xl:w-[540px] flex-col pointer-events-none"
        >
          <div
            className={cn(
              "pointer-events-auto flex flex-col p-4 sm:p-5 gap-3.5 bg-[#080808]/94 backdrop-blur-3xl border-r border-white/10 shadow-[24px_0_60px_rgba(0,0,0,0.92)] transition-[border-radius,border-color,box-shadow] duration-300",
              isPlacePanelOpen ? "flex-1 min-h-0" : "rounded-br-3xl border-b"
            )}
          >
            {/* Top Search & Category Filter Bar */}
            <GoogleMapsSearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              locationsCount={filteredLocations.length}
              totalCount={allLocations.length}
              locations={allLocations}
              onSelectLocation={handleSelectLocation}
              layoutIdPrefix="desktop"
              className="w-full shrink-0"
            />

            {/* Place Details Card Body */}
            {activeLocation ? (
              <GoogleMapsPlacePanel
                location={activeLocation}
                currentIndex={safeActiveIndex}
                totalCount={filteredLocations.length}
                onPrev={handlePrev}
                onNext={handleNext}
                onSelectIndex={handleSelectIndex}
                onRecenter={handleRecenter}
                isOpen={isPlacePanelOpen}
                onToggleOpen={() => setSheetSnap((prev) => (prev === "peek" ? "half" : "peek"))}
                isMobileSheet={false}
                className={isPlacePanelOpen ? "w-full flex-1 min-h-0" : "w-full shrink-0"}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center rounded-2xl bg-white/[0.02] border border-white/5 gap-3">
                <Compass className="size-10 text-white/30" />
                <div>
                  <p className="text-sm text-white/75 font-medium">
                    No educational institutions found
                  </p>
                  <p className="text-xs text-white/45 mt-1">
                    Try clearing your search or category filter
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-mode-accent/15 hover:bg-mode-accent/25 border border-mode-accent/35 text-xs font-mono text-mode-accent-bright transition-colors cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            )}
          </div>
        </motion.div>

        {/* MOBILE MODE: Floating Top Search Bar with Safe Area Inset */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: chromeVisible ? 1 : 0, y: chromeVisible ? 0 : -12 }}
          transition={{ duration: 0.32, ease: SMOOTH_EASE }}
          className="sm:hidden fixed top-0 left-0 right-0 z-[450] p-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pointer-events-auto"
        >
          <GoogleMapsSearchBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            locationsCount={filteredLocations.length}
            totalCount={allLocations.length}
            locations={allLocations}
            onSelectLocation={handleSelectLocation}
            layoutIdPrefix="mobile"
            className="w-full"
          />
        </motion.div>

        {/* MOBILE EMBEDDED SHELL CONTROLS: Mode, Performance, Search */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: chromeVisible ? 1 : 0, y: chromeVisible ? 0 : -10 }}
          transition={{ duration: 0.32, delay: 0.06, ease: SMOOTH_EASE }}
          className="sm:hidden fixed top-[calc(7.75rem+env(safe-area-inset-top,0px))] left-3 z-[450] pointer-events-auto flex items-center gap-1.5"
        >
          <ViewModeToggle />
          <PerformanceToggle />
          <SearchButton />
        </motion.div>

        {/* TOP-RIGHT VIEW CONTROLS: Desktop Shell Controls + Map Layer & Basemap Theme */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: chromeVisible ? 1 : 0, y: chromeVisible ? 0 : -10 }}
          transition={{ duration: 0.32, delay: 0.06, ease: SMOOTH_EASE }}
          className="fixed top-[calc(7.75rem+env(safe-area-inset-top,0px))] right-3.5 sm:top-6 sm:right-6 z-[450] pointer-events-auto flex flex-col items-end gap-2"
        >
          <div className="hidden sm:flex items-center gap-2">
            <SearchButton />
            <PerformanceToggle />
            <ViewModeToggle />
          </div>
          <GoogleMapsControls
            mode="layers-only"
            orientation="horizontal"
            mapTheme={mapTheme}
            onToggleTheme={() => setMapTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            mapStyle={mapStyle}
            onToggleMapStyle={handleToggleMapStyle}
            onZoomIn={() => setZoomInTrigger((prev) => prev + 1)}
            onZoomOut={() => setZoomOutTrigger((prev) => prev + 1)}
            onRecenterSingapore={handleRecenter}
          />
        </motion.div>

        {/* MOBILE MODE: Floating Recenter FAB riding smoothly with Bottom Sheet spring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{
            opacity: chromeVisible && sheetSnap !== "full" ? 1 : 0,
            scale: chromeVisible && sheetSnap !== "full" ? 1 : 0.88,
            bottom: mobileRecenterOffset,
          }}
          transition={{
            bottom: { type: "spring", stiffness: 340, damping: 34, mass: 0.9 },
            opacity: { duration: 0.22, ease: SMOOTH_EASE },
            scale: { duration: 0.22, ease: SMOOTH_EASE },
          }}
          className={cn(
            "sm:hidden fixed right-3.5 z-[450]",
            sheetSnap === "full" ? "pointer-events-none" : "pointer-events-auto"
          )}
        >
          <GoogleMapsControls
            mode="recenter-only"
            mapTheme={mapTheme}
            onToggleTheme={() => setMapTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            mapStyle={mapStyle}
            onToggleMapStyle={handleToggleMapStyle}
            onZoomIn={() => setZoomInTrigger((prev) => prev + 1)}
            onZoomOut={() => setZoomOutTrigger((prev) => prev + 1)}
            onRecenterSingapore={handleRecenter}
          />
        </motion.div>

        {/* MOBILE MODE: Unified Tri-State Bottom Sheet or Empty Recovery State */}
        <div
          className={cn(
            "sm:hidden fixed bottom-0 left-0 right-0 z-[450] pointer-events-auto transition-opacity duration-300",
            chromeVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          {activeLocation ? (
            <GoogleMapsPlacePanel
              location={activeLocation}
              currentIndex={safeActiveIndex}
              totalCount={filteredLocations.length}
              onPrev={handlePrev}
              onNext={handleNext}
              onSelectIndex={handleSelectIndex}
              onRecenter={handleRecenter}
              sheetSnap={sheetSnap}
              onSnapChange={setSheetSnap}
              isMobileSheet={true}
              className="w-full"
            />
          ) : (
            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] bg-[#0a0a0a]/96 backdrop-blur-3xl border-t border-white/15 rounded-t-3xl flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-white">No matching institutions</p>
                <p className="text-xs text-white/50">Reset filters to view milestones</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                }}
                className="px-3.5 py-2 rounded-xl bg-mode-accent/15 border border-mode-accent/35 text-xs font-mono text-mode-accent-bright shrink-0 cursor-pointer"
              >
                Clear filter
              </button>
            </div>
          )}
        </div>

        {/* DESKTOP & TABLET MODE: Floating Navigation Controls (Recenter & Zoom) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: chromeVisible ? 1 : 0, y: chromeVisible ? 0 : 12 }}
          transition={{ duration: 0.34, delay: 0.1, ease: SMOOTH_EASE }}
          className="hidden sm:flex flex-col gap-3 fixed sm:bottom-6 sm:right-6 z-[450] pointer-events-auto"
        >
          <GoogleMapsControls
            mode="recenter-only"
            mapTheme={mapTheme}
            onToggleTheme={() => setMapTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            mapStyle={mapStyle}
            onToggleMapStyle={handleToggleMapStyle}
            onZoomIn={() => setZoomInTrigger((prev) => prev + 1)}
            onZoomOut={() => setZoomOutTrigger((prev) => prev + 1)}
            onRecenterSingapore={handleRecenter}
          />
          <GoogleMapsControls
            mode="zoom-only"
            mapTheme={mapTheme}
            onToggleTheme={() => setMapTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            mapStyle={mapStyle}
            onToggleMapStyle={handleToggleMapStyle}
            onZoomIn={() => setZoomInTrigger((prev) => prev + 1)}
            onZoomOut={() => setZoomOutTrigger((prev) => prev + 1)}
            onRecenterSingapore={handleRecenter}
          />
        </motion.div>
      </div>
    </MotionConfig>
  );
}

export default EducationMap;
