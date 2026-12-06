"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./education-map.css";
import type { EducationLocation, SheetSnapState } from "@/types/education-map";
import { TYPE_CONFIGS, createMarkerHtml } from "./EducationPinSvg";

interface EducationMapLeafletProps {
  locations: EducationLocation[];
  activeId: string | null;
  onSelectLocation: (location: EducationLocation) => void;
  theme?: "light" | "dark" | "auto";
  mapStyle?: "high-res" | "minimal";
  isPanelOpen?: boolean;
  sheetSnap?: SheetSnapState;
  onMapClick?: () => void;
  zoomInTrigger?: number;
  zoomOutTrigger?: number;
  recenterTrigger?: number;
}

export default function EducationMapLeaflet({
  locations,
  activeId,
  onSelectLocation,
  theme = "dark",
  mapStyle = "minimal",
  isPanelOpen = true,
  sheetSnap = "half",
  onMapClick,
  zoomInTrigger = 0,
  zoomOutTrigger = 0,
  recenterTrigger = 0,
}: EducationMapLeafletProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const markersRef = React.useRef<Map<string, L.Marker>>(new Map());
  const tileLayerRef = React.useRef<L.TileLayer | null>(null);
  const hasAnimatedEntry = React.useRef<boolean>(false);
  const onMapClickRef = React.useRef(onMapClick);
  const sheetSnapRef = React.useRef(sheetSnap);
  const [hasTileError, setHasTileError] = React.useState(false);

  React.useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  React.useEffect(() => {
    sheetSnapRef.current = sheetSnap;
  }, [sheetSnap]);

  // Basemap configuration: Default Minimalist Gray Canvas vs High-Resolution Street Map
  const getTileConfig = React.useCallback(
    (currentTheme: "light" | "dark" | "auto", currentStyle: "high-res" | "minimal") => {
      const isRetina = typeof window !== "undefined" && window.devicePixelRatio > 1;

      if (currentStyle === "minimal") {
        if (currentTheme === "light") {
          return {
            url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
            attribution:
              '&copy; <a href="https://www.esri.com" target="_blank" rel="noopener noreferrer">Esri</a> &mdash; Esri, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
            maxNativeZoom: isRetina ? 15 : 16,
            maxZoom: 20,
            subdomains: "abc",
            detectRetina: true,
          };
        }
        return {
          url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
          attribution:
            '&copy; <a href="https://www.esri.com" target="_blank" rel="noopener noreferrer">Esri</a> &mdash; Esri, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
          maxNativeZoom: isRetina ? 15 : 16,
          maxZoom: 20,
          subdomains: "abc",
          detectRetina: true,
        };
      }

      // High-Resolution OpenStreetMap engine with full zoom levels up to 19
      return {
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
        maxNativeZoom: 19,
        maxZoom: 20,
        subdomains: "abc",
        detectRetina: true,
      };
    },
    []
  );

  // Format date range nicely
  const formatDateRange = (start: string, end: string) => {
    const format = (d: string) => {
      if (!d || d.toLowerCase() === "present") return "Present";
      const parts = d.split("-");
      if (parts.length >= 2) {
        const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1);
        return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
      }
      return d;
    };
    return `${format(start)} – ${format(end)}`;
  };

  // Generate lightweight tooltip
  const createTooltipContent = (loc: EducationLocation, index: number) => {
    const dateRange = formatDateRange(loc.startDate, loc.endDate);
    return `
      <div class="space-y-0.5 text-left font-sans">
        <div class="flex items-center gap-1.5">
          <span class="size-4 rounded-full bg-blue-500/20 text-[#4A8FFF] text-[9px] font-mono font-bold flex items-center justify-center">${index + 1}</span>
          <span class="font-semibold text-white/95 text-xs">${loc.name}</span>
        </div>
        <div class="text-[10px] text-white/60 font-medium pl-5">${loc.program}</div>
        <div class="text-[9px] text-white/40 font-mono pl-5">${dateRange}</div>
      </div>
    `;
  };

  // 1. Initialize Map instance ONCE on mount
  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Create Map instance starting at high-altitude overview with full zoom range 2-20
    const map = L.map(containerRef.current, {
      center: [1.3521, 103.8198],
      zoom: 11,
      zoomControl: false,
      attributionControl: true,
      minZoom: 2,
      maxZoom: 20,
      worldCopyJump: true,
      bounceAtZoomLimits: true,
    });

    // Map background tap listener (collapses mobile bottom sheet to peek)
    map.on("click", (e) => {
      const originalEvent = (e as any).originalEvent;
      const target = originalEvent?.target as HTMLElement | null;
      if (target?.closest(".education-custom-marker")) return;
      onMapClickRef.current?.();
    });

    // Add Initial Basemap TileLayer with native zoom, subdomains, and retina support
    const tileConfig = getTileConfig(theme, mapStyle);
    const tileLayer = L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      subdomains: tileConfig.subdomains || "abc",
      maxZoom: tileConfig.maxZoom || 20,
      maxNativeZoom: tileConfig.maxNativeZoom ?? 16,
      detectRetina: Boolean(tileConfig.detectRetina),
    }).addTo(map);

    tileLayer.on("tileerror", () => setHasTileError(true));
    tileLayer.on("load", () => setHasTileError(false));

    tileLayerRef.current = tileLayer;
    mapRef.current = map;

    // Smooth entrance fly-in zoom into Singapore with desktop sidebar compensation
    if (!hasAnimatedEntry.current) {
      hasAnimatedEntry.current = true;
      if (!activeId) {
        setTimeout(() => {
          if (mapRef.current) {
            const isDesktop = typeof window !== "undefined" && window.innerWidth >= 640;
            const prefersReduced =
              typeof window !== "undefined" &&
              window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const zoom = 12;
            const targetPoint = mapRef.current.project([1.3521, 103.8198], zoom);
            const pixelOffsetX = isDesktop ? -240 : 0;
            const offsetLatLng = mapRef.current.unproject(targetPoint.add([pixelOffsetX, 0]), zoom);

            mapRef.current.flyTo(offsetLatLng, zoom, {
              duration: prefersReduced ? 0 : 1.5,
              easeLinearity: 0.25,
            });
          }
        }, 250);
      }
    }

    // Observe container resize (e.g. fullscreen toggle / window resize)
    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [getTileConfig]);

  // 2. Seamlessly update TileLayer URL and options when Theme or MapStyle changes
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    setHasTileError(false);
    const tileConfig = getTileConfig(theme, mapStyle);

    const newLayer = L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      subdomains: tileConfig.subdomains || "abc",
      maxZoom: tileConfig.maxZoom || 20,
      maxNativeZoom: tileConfig.maxNativeZoom ?? 16,
      detectRetina: Boolean(tileConfig.detectRetina),
    }).addTo(map);

    newLayer.on("tileerror", () => setHasTileError(true));
    newLayer.on("load", () => setHasTileError(false));

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    tileLayerRef.current = newLayer;
  }, [theme, mapStyle, getTileConfig]);

  // 3. Handle Zoom In trigger
  React.useEffect(() => {
    if (zoomInTrigger > 0 && mapRef.current) {
      mapRef.current.zoomIn();
    }
  }, [zoomInTrigger]);

  // 4. Handle Zoom Out trigger
  React.useEffect(() => {
    if (zoomOutTrigger > 0 && mapRef.current) {
      mapRef.current.zoomOut();
    }
  }, [zoomOutTrigger]);

  // 5. Handle Recenter trigger with sidebar compensation
  React.useEffect(() => {
    const map = mapRef.current;
    if (recenterTrigger > 0 && map) {
      const isDesktop = typeof window !== "undefined" && window.innerWidth >= 640;
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const zoom = 12;
      const targetPoint = map.project([1.3521, 103.8198], zoom);
      const pixelOffsetX = isDesktop ? -240 : 0;
      let pixelOffsetY = 0;
      const currentSnap = sheetSnapRef.current;
      if (!isDesktop) {
        const vh = typeof window !== "undefined" ? window.innerHeight : 800;
        if (currentSnap === "half") {
          pixelOffsetY = Math.round(vh * 0.22);
        } else if (currentSnap === "peek") {
          pixelOffsetY = 35;
        }
      }

      const offsetLatLng = map.unproject(targetPoint.add([pixelOffsetX, pixelOffsetY]), zoom);

      map.flyTo(offsetLatLng, zoom, {
        duration: prefersReduced ? 0 : 1.2,
        easeLinearity: 0.25,
      });
    }
  }, [recenterTrigger]);

  // 6. Render & Manage Markers (permanently visible across all layer styles and themes)
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || locations.length === 0) return;

    // Clear old markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    // Add landmark markers with school image thumbnail and theme
    locations.forEach((loc, index) => {
      const latLng: [number, number] = [loc.lat, loc.lng];
      const isActive = loc.id === activeId;
      const customIcon = L.divIcon({
        className: "education-div-icon",
        html: createMarkerHtml(loc.type, index, isActive, loc.thumbnail, theme),
        iconSize: [48, 48],
        iconAnchor: [24, 48],
        popupAnchor: [0, -48],
      });

      const marker = L.marker(latLng, {
        icon: customIcon,
        riseOnHover: true,
        keyboard: true,
        title: `${loc.name} - ${loc.program}`,
      }).addTo(map);

      // Desktop Hover Tooltip
      marker.bindTooltip(createTooltipContent(loc, index), {
        direction: "top",
        offset: [0, -48],
        className: "education-map-tooltip",
        opacity: 0.95,
      });

      // Click Event
      marker.on("click", () => {
        onSelectLocation(loc);
      });

      markersRef.current.set(loc.id, marker);
    });
  }, [locations, onSelectLocation]);

  // 7a. Update active marker icon styling without re-triggering camera flyTo on theme/sheet snap changes
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    locations.forEach((loc, index) => {
      const marker = markersRef.current.get(loc.id);
      if (marker) {
        const isActive = loc.id === activeId;
        const newIcon = L.divIcon({
          className: "education-div-icon",
          html: createMarkerHtml(loc.type, index, isActive, loc.thumbnail, theme),
          iconSize: [48, 48],
          iconAnchor: [24, 48],
          popupAnchor: [0, -48],
        });
        marker.setIcon(newIcon);
      }
    });
  }, [activeId, locations, theme]);

  // 7b. Smoothly pan camera ONLY when the active milestone or filtered list changes
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeId) return;

    const activeLoc = locations.find((l) => l.id === activeId);
    if (!activeLoc) return;

    const isDesktop = typeof window !== "undefined" && window.innerWidth >= 640;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isUniversity =
      (activeLoc.name + " " + activeLoc.program).toLowerCase().includes("university") ||
      (activeLoc.name + " " + activeLoc.program).toLowerCase().includes("nus") ||
      (activeLoc.name + " " + activeLoc.program).toLowerCase().includes("bcomp");

    const defaultLevelZoom = isUniversity ? 14.2 : 15.4;
    const currentZoom = map.getZoom();
    const targetZoom = currentZoom >= 14 ? Math.max(currentZoom, defaultLevelZoom) : defaultLevelZoom;

    const pixelOffsetX = isDesktop ? -240 : 0;

    let pixelOffsetY = 0;
    const currentSnap = sheetSnapRef.current;
    if (!isDesktop) {
      const vh = typeof window !== "undefined" ? window.innerHeight : 800;
      if (currentSnap === "half") {
        pixelOffsetY = Math.round(vh * 0.22);
      } else if (currentSnap === "peek") {
        pixelOffsetY = 35;
      } else if (currentSnap === "full") {
        pixelOffsetY = 0;
      }
    }

    const targetPoint = map.project([activeLoc.lat, activeLoc.lng], targetZoom);
    const offsetPoint = targetPoint.add([pixelOffsetX, pixelOffsetY]);
    const offsetLatLng = map.unproject(offsetPoint, targetZoom);

    const currentCenter = map.getCenter();
    const distMeters = currentCenter.distanceTo(L.latLng(activeLoc.lat, activeLoc.lng));
    const distKm = distMeters / 1000;

    let flightDuration = 1.2;
    let easeLinearity = 0.25;

    if (distKm > 6) {
      flightDuration = 1.75;
      easeLinearity = 0.2;
    } else if (distKm <= 2) {
      flightDuration = 0.9;
      easeLinearity = 0.3;
    }

    map.flyTo(offsetLatLng, targetZoom, {
      duration: prefersReduced ? 0 : flightDuration,
      easeLinearity,
      noMoveStart: true,
    });
  }, [activeId, locations]);

  const containerClasses = [
    "education-map-container",
    "w-full",
    "h-full",
    theme === "light" ? "education-map-theme-light" : "",
    mapStyle === "minimal" ? "education-map-style-minimal" : "education-map-style-highres",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={containerClasses}>
      <div ref={containerRef} className="w-full h-full" />
      {hasTileError && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[460] px-3 py-1.5 rounded-full bg-black/90 border border-amber-500/40 text-amber-300 text-xs font-mono flex items-center gap-2 shadow-lg pointer-events-auto"
        >
          <span>Map tiles failed to load. Check network or switch layer.</span>
          <button
            type="button"
            onClick={() => setHasTileError(false)}
            aria-label="Dismiss map error notice"
            className="text-white/60 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
