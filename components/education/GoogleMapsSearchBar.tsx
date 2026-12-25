"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { EducationLocation } from "@/types/education-map";
import { TYPE_CONFIGS } from "./EducationPinSvg";
import { usePageTransition } from "@/hooks/usePageTransition";
import { cn } from "@/lib/utils";
import { ArrowLeft, Search, X, MapPin, GraduationCap, School } from "lucide-react";

export interface GoogleMapsSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  locationsCount: number;
  totalCount: number;
  locations?: EducationLocation[];
  onSelectLocation?: (loc: EducationLocation) => void;
  layoutIdPrefix?: string;
  className?: string;
}

const CATEGORY_CHIPS = [
  { id: "all", label: "All", icon: MapPin },
  { id: "primary", label: "Primary", icon: School },
  { id: "secondary", label: "Secondary", icon: School },
  { id: "diploma", label: "Diploma / Poly", icon: GraduationCap },
  { id: "degree", label: "University", icon: GraduationCap },
];

export function GoogleMapsSearchBar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  locationsCount,
  locations = [],
  onSelectLocation,
  layoutIdPrefix = "desktop",
  className,
}: GoogleMapsSearchBarProps) {
  const { navigateWithTransition } = usePageTransition();
  const [isFocused, setIsFocused] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  // Filter matching suggestions when typing
  const searchSuggestions = React.useMemo(() => {
    if (!searchQuery.trim() || locations.length === 0) return [];
    const q = searchQuery.toLowerCase().trim();
    return locations
      .filter((loc) => {
        const matchName = (loc.name || "").toLowerCase().includes(q);
        const matchProg = (loc.program || "").toLowerCase().includes(q);
        const matchCity = (loc.city || "").toLowerCase().includes(q);
        return matchName || matchProg || matchCity;
      })
      .slice(0, 5);
  }, [searchQuery, locations]);

  // Handle clicking outside to dismiss suggestions dropdown
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn("relative flex flex-col gap-2.5 w-full pointer-events-auto", className)}
    >
      {/* Floating Main Search Box */}
      <div
        className={cn(
          "flex items-center gap-3 px-3.5 sm:px-4.5 py-3 sm:py-3.5 rounded-2xl transition-all duration-300",
          "bg-[#0a0a0a]/94 backdrop-blur-3xl border",
          "shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_30px_rgba(74,143,255,0.08)]",
          isFocused ? "border-lume-primary/60 ring-2 ring-lume-primary/30" : "border-white/12"
        )}
      >
        {/* Back Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={(e) => navigateWithTransition("/", e.currentTarget)}
          className="p-2 sm:p-2.5 rounded-xl bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition-colors group shrink-0 border border-white/5 min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
          title="Back to Home"
          aria-label="Return to portfolio home"
        >
          <ArrowLeft className="size-4 sm:size-4.5 transform transition-transform group-hover:-translate-x-0.5" />
        </motion.button>

        {/* Search Icon */}
        <Search className="size-4 sm:size-5 text-white/40 shrink-0" />

        {/* Input */}
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          aria-label="Search educational milestones in Singapore"
          placeholder="Search milestones in Singapore..."
          className="w-full bg-transparent text-sm sm:text-base text-white placeholder:text-white/40 font-sans outline-none leading-none"
        />

        {/* Animated Clear Button <-> Count Badge */}
        <div className="relative flex items-center justify-end shrink-0 min-w-[68px]">
          <AnimatePresence mode="popLayout" initial={false}>
            {searchQuery ? (
              <motion.button
                key="clear-btn"
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                whileTap={{ scale: 0.88 }}
                onClick={() => {
                  onSearchChange("");
                  setIsFocused(false);
                }}
                className="p-1.5 sm:p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors shrink-0 cursor-pointer"
                title="Clear search"
                aria-label="Clear search"
              >
                <X className="size-4 sm:size-4.5" />
              </motion.button>
            ) : (
              <motion.span
                key="count-badge"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="text-[11px] sm:text-xs font-mono text-white/50 px-2.5 py-1 rounded-full bg-white/5 shrink-0 border border-white/5 whitespace-nowrap"
              >
                {locationsCount} {locationsCount === 1 ? "place" : "places"}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Animated Instant Search Suggestions Dropdown */}
      <AnimatePresence>
        {isFocused && searchSuggestions.length > 0 && (
          <motion.div
            key="search-suggestions"
            role="listbox"
            aria-label="Matching educational milestones"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-[calc(100%-0.25rem)] left-0 right-0 z-50 rounded-2xl bg-[#0a0a0a]/96 backdrop-blur-3xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.95)] overflow-hidden divide-y divide-white/5 p-1"
          >
            {searchSuggestions.map((loc, idx) => {
              const config = TYPE_CONFIGS[loc.type] || TYPE_CONFIGS.degree;
              return (
                <motion.button
                  key={loc.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.18,
                    delay: idx * 0.025,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelectLocation?.(loc);
                    setIsFocused(false);
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/10 active:bg-white/15 text-left transition-colors cursor-pointer group"
                >
                  <span
                    className="size-7 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0"
                    style={{
                      backgroundColor: config.pinColor,
                      color: "#000000",
                      boxShadow: `0 0 10px ${config.glow}`,
                    }}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-xs sm:text-sm font-semibold text-white group-hover:text-lume-primary transition-colors truncate">
                      {loc.name}
                    </span>
                    <span className="text-[11px] text-white/50 truncate">
                      {loc.program} • {config.label}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Category Filter Chips with Shared-Element Sliding Pill */}
      <div className="edu-chip-rail flex items-center gap-1.5 overflow-x-auto pb-0.5 px-0.5 pr-20 sm:pr-0.5 touch-pan-x">
        {CATEGORY_CHIPS.map((chip) => {
          const isSelected = selectedCategory === chip.id;
          const Icon = chip.icon;

          return (
            <motion.button
              key={chip.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelectCategory(isSelected && chip.id !== "all" ? "all" : chip.id)}
              className={cn(
                "relative flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-colors duration-200 shrink-0 select-none cursor-pointer whitespace-nowrap",
                "backdrop-blur-xl border shadow-lg",
                isSelected
                  ? "border-white text-black font-semibold"
                  : "bg-[#0a0a0a]/90 text-white/70 hover:text-white hover:bg-white/10 border-white/10"
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId={`${layoutIdPrefix}-edu-category-pill`}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-white shadow-white/10"
                  aria-hidden="true"
                />
              )}
              <Icon
                className={cn(
                  "relative z-10 size-3.5 sm:size-4 transition-colors duration-200",
                  isSelected ? "text-black" : "text-white/50"
                )}
              />
              <span className="relative z-10">{chip.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
