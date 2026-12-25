"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./education-map.css";
import type { EducationLocation, SheetSnapState } from "@/types/education-map";
import { createMarkerHtml } from "./EducationPinSvg";
import {
  buildCurvedSegment,
  buildJourneyArcCoords,
} from "./educationRouteMath";

interface EducationMapLeafletProps {
  locations: EducationLocation[];
  activeId: string | null;
  activeIndex?: number;
  onSelectLocation: (location: EducationLocation) => void;
  theme?: "light" | "dark" | "auto";
  mapStyle?: "high-res" | "minimal";
  isPanelOpen?: boolean;
  sheetSnap?: SheetSnapState;
  isCurtainRevealing?: boolean;
  onMapReady?: () => void;
  onMapClick?: () => void;
  zoomInTrigger?: number;
  zoomOutTrigger?: number;
  recenterTrigger?: number;
}

const SINGAPORE_CENTER: [number, number] = [1.3521, 103.8198];

function isReducedMotionPreferred(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function getDesktopSidebarOffsetX(isPanelOpen: boolean): number {
  if (!isPanelOpen || typeof window === "undefined") return 0;
  const vw = window.innerWidth;
  if (vw >= 1280) return -270;
  if (vw >= 1024) return -260;
  if (vw >= 768) return -240;
  if (vw >= 640) return -210;
  return 0;
}

function getMobileSheetOffsetY(sheetSnap: SheetSnapState): number {
  if (typeof window === "undefined") return 0;
  const vh = window.innerHeight;
  if (sheetSnap === "half") return Math.round(vh * 0.22);
  if (sheetSnap === "peek") return 35;
  return 0;
}

function computeOffsetLatLng(
  map: L.Map,
  lat: number,
  lng: number,
  zoom: number,
  isPanelOpen: boolean,
  sheetSnap: SheetSnapState
): L.LatLng {
  const isDesktop = typeof window !== "undefined" && window.innerWidth >= 640;
  const targetPoint = map.project([lat, lng], zoom);
  const pixelOffsetX = isDesktop ? getDesktopSidebarOffsetX(isPanelOpen) : 0;
  const pixelOffsetY = isDesktop ? 0 : getMobileSheetOffsetY(sheetSnap);
  return map.unproject(targetPoint.add([pixelOffsetX, pixelOffsetY]), zoom);
}

function formatDateRange(start: string, end: string) {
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
}

function createTooltipContent(loc: EducationLocation, index: number) {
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
}

export default function EducationMapLeaflet({
  locations,
  activeId,
  activeIndex = 0,
  onSelectLocation,
  theme = "dark",
  mapStyle = "minimal",
  isPanelOpen = true,
  sheetSnap = "half",
  isCurtainRevealing = true,
  onMapReady,
  onMapClick,
  zoomInTrigger = 0,
  zoomOutTrigger = 0,
  recenterTrigger = 0,
}: EducationMapLeafletProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const markersRef = React.useRef<Map<string, L.Marker>>(new Map());
  const tileLayerRef = React.useRef<L.TileLayer | null>(null);
  const incomingTileLayerRef = React.useRef<L.TileLayer | null>(null);
  const swapTimerRef = React.useRef<number | null>(null);
  const swapRemoveTimerRef = React.useRef<number | null>(null);
  const lastBasemapKeyRef = React.useRef<string>(`${theme}|${mapStyle}`);
  const ghostArcRef = React.useRef<L.Polyline | null>(null);
  const segmentArcsRef = React.useRef<L.Polyline[]>([]);
  const hasDoneInitialFlightRef = React.useRef<boolean>(false);
  const entryTimerRef = React.useRef<number | null>(null);
  const prevLayoutKeyRef = React.useRef<string>(`${isPanelOpen}|${sheetSnap}`);

  const onMapClickRef = React.useRef(onMapClick);
  const onSelectLocationRef = React.useRef(onSelectLocation);
  const onMapReadyRef = React.useRef(onMapReady);
  const sheetSnapRef = React.useRef(sheetSnap);
  const isPanelOpenRef = React.useRef(isPanelOpen);
  const activeIdRef = React.useRef(activeId);
  const activeIndexRef = React.useRef(activeIndex);
  const locationsRef = React.useRef(locations);
  const themeRef = React.useRef(theme);
  const mapStyleRef = React.useRef(mapStyle);

  const [hasTileError, setHasTileError] = React.useState(false);

  React.useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);
  React.useEffect(() => {
    onSelectLocationRef.current = onSelectLocation;
  }, [onSelectLocation]);
  React.useEffect(() => {
    onMapReadyRef.current = onMapReady;
  }, [onMapReady]);
  React.useEffect(() => {
    sheetSnapRef.current = sheetSnap;
  }, [sheetSnap]);
  React.useEffect(() => {
    isPanelOpenRef.current = isPanelOpen;
  }, [isPanelOpen]);
  React.useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  React.useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);
  React.useEffect(() => {
    locationsRef.current = locations;
  }, [locations]);
  React.useEffect(() => {
    themeRef.current = theme;
  }, [theme]);
  React.useEffect(() => {
    mapStyleRef.current = mapStyle;
  }, [mapStyle]);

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

  // Synchronize each per-segment progress arc (immune to Leaflet viewport clipping!)
  const syncProgressArcDash = React.useCallback((immediate = false) => {
    const segs = segmentArcsRef.current;
    if (segs.length === 0) return;
    const activeIdx = activeIndexRef.current;
    const skipAnim = immediate || isReducedMotionPreferred();

    segs.forEach((poly, segIdx) => {
      const pathEl = (poly as unknown as { _path?: SVGPathElement })?._path;
      if (!pathEl || typeof pathEl.getTotalLength !== "function") return;
      const segLen = pathEl.getTotalLength();
      if (!Number.isFinite(segLen) || segLen <= 0) return;

      const isActiveSeg = segIdx < activeIdx;
      const targetOffset = isActiveSeg ? 0 : segLen;

      if (skipAnim) {
        pathEl.style.transition = "none";
        pathEl.style.strokeDasharray = `${segLen} ${segLen}`;
        pathEl.style.strokeDashoffset = `${targetOffset}`;
        pathEl.style.opacity = isActiveSeg ? "1" : "0";
        void pathEl.getBoundingClientRect();
        requestAnimationFrame(() => {
          if (pathEl.isConnected) {
            pathEl.style.transition = "";
          }
        });
      } else {
        pathEl.style.strokeDasharray = `${segLen} ${segLen}`;
        pathEl.style.strokeDashoffset = `${targetOffset}`;
        pathEl.style.opacity = isActiveSeg ? "1" : "0";
      }
    });
  }, []);

  // 1. Initialize Map instance ONCE on mount
  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: SINGAPORE_CENTER,
      zoom: 11,
      zoomControl: false,
      attributionControl: true,
      minZoom: 2,
      maxZoom: 20,
      worldCopyJump: true,
      bounceAtZoomLimits: true,
    });

    // Dedicated pane for the chronological curved route arc (below markers, above tiles)
    const arcPane = map.createPane("journeyArcPane");
    arcPane.style.zIndex = "350";
    arcPane.style.pointerEvents = "none";

    // Map background tap listener (collapses mobile bottom sheet to peek)
    map.on("click", (e) => {
      const originalEvent = (e as unknown as { originalEvent?: { target?: HTMLElement | null } }).originalEvent;
      const target = originalEvent?.target ?? null;
      if (target?.closest(".education-custom-marker")) return;
      onMapClickRef.current?.();
    });

    // Re-sync SVG dash geometry immediately when Leaflet reprojects the path on zoom/move
    map.on("zoomend viewreset moveend", () => {
      syncProgressArcDash(true);
    });

    const initialConfig = getTileConfig(themeRef.current, mapStyleRef.current);
    const tileLayer = L.tileLayer(initialConfig.url, {
      attribution: initialConfig.attribution,
      subdomains: initialConfig.subdomains || "abc",
      maxZoom: initialConfig.maxZoom || 20,
      maxNativeZoom: initialConfig.maxNativeZoom ?? 16,
      detectRetina: Boolean(initialConfig.detectRetina),
      className: "edu-tile-layer",
      opacity: 1,
    }).addTo(map);

    tileLayer.on("tileerror", () => setHasTileError(true));
    tileLayer.on("load", () => setHasTileError(false));

    tileLayerRef.current = tileLayer;
    lastBasemapKeyRef.current = `${themeRef.current}|${mapStyleRef.current}`;
    mapRef.current = map;

    // Report genuine readiness after first animation frame
    const readyRaf = requestAnimationFrame(() => {
      onMapReadyRef.current?.();
    });

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    });
    resizeObserver.observe(containerRef.current);

    const activeMarkers = markersRef.current;

    return () => {
      cancelAnimationFrame(readyRaf);
      if (entryTimerRef.current !== null) {
        window.clearTimeout(entryTimerRef.current);
        entryTimerRef.current = null;
      }
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }
      if (swapRemoveTimerRef.current !== null) {
        window.clearTimeout(swapRemoveTimerRef.current);
        swapRemoveTimerRef.current = null;
      }
      resizeObserver.disconnect();
      activeMarkers.clear();
      ghostArcRef.current = null;
      segmentArcsRef.current = [];
      incomingTileLayerRef.current = null;
      tileLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [getTileConfig, syncProgressArcDash]);

  // 2. Smooth crossfading basemap updates (never remove old layer before new layer loads)
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const nextKey = `${theme}|${mapStyle}`;
    if (nextKey === lastBasemapKeyRef.current) return;
    lastBasemapKeyRef.current = nextKey;

    setHasTileError(false);

    // Cancel any in-flight swap timers and stale incoming layer
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (swapRemoveTimerRef.current !== null) {
      window.clearTimeout(swapRemoveTimerRef.current);
      swapRemoveTimerRef.current = null;
    }
    if (incomingTileLayerRef.current) {
      incomingTileLayerRef.current.remove();
      incomingTileLayerRef.current = null;
    }

    const tileConfig = getTileConfig(theme, mapStyle);
    const prevLayer = tileLayerRef.current;

    const newLayer = L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      subdomains: tileConfig.subdomains || "abc",
      maxZoom: tileConfig.maxZoom || 20,
      maxNativeZoom: tileConfig.maxNativeZoom ?? 16,
      detectRetina: Boolean(tileConfig.detectRetina),
      className: "edu-tile-layer",
      opacity: 0,
    }).addTo(map);

    incomingTileLayerRef.current = newLayer;

    let committed = false;
    const commitCrossfade = () => {
      if (committed || incomingTileLayerRef.current !== newLayer) return;
      committed = true;

      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }

      newLayer.setOpacity(1);
      tileLayerRef.current = newLayer;
      incomingTileLayerRef.current = null;

      swapRemoveTimerRef.current = window.setTimeout(() => {
        if (prevLayer && prevLayer !== newLayer && mapRef.current) {
          prevLayer.remove();
        }
        swapRemoveTimerRef.current = null;
      }, 360);
    };

    newLayer.on("tileerror", () => setHasTileError(true));
    newLayer.once("load", () => {
      setHasTileError(false);
      commitCrossfade();
    });

    // Failsafe so offline/slow tiles never leave an unresolved incoming layer
    swapTimerRef.current = window.setTimeout(commitCrossfade, 1200);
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

  // 5. Handle Recenter trigger with responsive sidebar/sheet compensation
  React.useEffect(() => {
    const map = mapRef.current;
    if (recenterTrigger > 0 && map) {
      map.stop();
      const zoom = 12;
      const offsetLatLng = computeOffsetLatLng(
        map,
        SINGAPORE_CENTER[0],
        SINGAPORE_CENTER[1],
        zoom,
        isPanelOpenRef.current,
        sheetSnapRef.current
      );

      map.flyTo(offsetLatLng, zoom, {
        duration: isReducedMotionPreferred() ? 0 : 1.0,
        easeLinearity: 0.25,
      });
    }
  }, [recenterTrigger]);

  // 6. Build Persistent Markers & Curved Chronological Journey Arc once per filtered locations list
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    if (ghostArcRef.current) {
      ghostArcRef.current.remove();
      ghostArcRef.current = null;
    }
    segmentArcsRef.current.forEach((seg) => seg.remove());
    segmentArcsRef.current = [];

    if (locations.length === 0) return;

    // Build chronological dashed ghost arc + per-segment progress arcs (100% immune to viewport clipping)
    if (locations.length >= 2) {
      const arcCoords = buildJourneyArcCoords(locations, 24);
      const isLight = themeRef.current === "light";

      const ghostArc = L.polyline(arcCoords, {
        pane: "journeyArcPane",
        className: "edu-journey-ghost",
        color: isLight ? "#334155" : "#94a3b8",
        opacity: isLight ? 0.28 : 0.24,
        weight: 2,
        dashArray: "6 8",
        interactive: false,
      }).addTo(map);
      ghostArcRef.current = ghostArc;

      const createdSegments: L.Polyline[] = [];
      for (let i = 0; i < locations.length - 1; i++) {
        const segCoords = buildCurvedSegment(locations[i], locations[i + 1], {
          samples: 24,
          curvature: 0.18,
          flip: i % 2 === 1,
        });
        const segPoly = L.polyline(segCoords, {
          pane: "journeyArcPane",
          className: "edu-journey-progress",
          color: isLight ? "#2563EB" : "#4A8FFF",
          opacity: 0.92,
          weight: 3,
          interactive: false,
        }).addTo(map);
        createdSegments.push(segPoly);
      }
      segmentArcsRef.current = createdSegments;

      requestAnimationFrame(() => {
        syncProgressArcDash(true);
      });
    }

    // Create persistent landmark markers (CSS entrance staggered chronologically)
    locations.forEach((loc, index) => {
      const latLng: [number, number] = [loc.lat, loc.lng];
      const isActive = loc.id === activeIdRef.current;
      const customIcon = L.divIcon({
        className: "education-div-icon",
        html: createMarkerHtml(
          loc.type,
          index,
          isActive,
          loc.thumbnail,
          themeRef.current,
          index * 55
        ),
        iconSize: [48, 48],
        iconAnchor: [24, 48],
        popupAnchor: [0, -48],
      });

      const marker = L.marker(latLng, {
        icon: customIcon,
        riseOnHover: true,
        keyboard: true,
        zIndexOffset: isActive ? 1000 : 0,
        title: `${loc.name} - ${loc.program}`,
      }).addTo(map);

      marker.bindTooltip(createTooltipContent(loc, index), {
        direction: "top",
        offset: [0, -48],
        className: "education-map-tooltip",
        opacity: 0.95,
      });

      marker.on("click", () => {
        onSelectLocationRef.current(loc);
      });

      markersRef.current.set(loc.id, marker);
    });
  }, [locations, syncProgressArcDash]);

  // 7a. Mutate existing marker DOM classes & arc theme in place (no setIcon() DOM destruction!)
  React.useEffect(() => {
    const isLight = theme === "light";

    markersRef.current.forEach((marker, id) => {
      const isActive = id === activeId;
      marker.setZIndexOffset(isActive ? 1000 : 0);
      const el = marker.getElement()?.querySelector(".education-custom-marker");
      if (!el) return;
      el.classList.toggle("is-active", isActive);
      el.classList.toggle("marker-theme-light", isLight);
      el.classList.toggle("marker-theme-dark", !isLight);
    });

    if (ghostArcRef.current) {
      ghostArcRef.current.setStyle({
        color: isLight ? "#334155" : "#94a3b8",
        opacity: isLight ? 0.28 : 0.24,
      });
    }
    segmentArcsRef.current.forEach((seg) => {
      seg.setStyle({
        color: isLight ? "#2563EB" : "#4A8FFF",
      });
    });
  }, [activeId, theme, locations]);

  // 7b. Smoothly animate progress arc along the curve whenever activeIndex changes
  React.useEffect(() => {
    requestAnimationFrame(() => {
      syncProgressArcDash(false);
    });
  }, [activeIndex, locations, syncProgressArcDash]);

  // 8a. Smooth camera flight when active milestone or filtered list changes (gated on curtain reveal)
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !isCurtainRevealing) return;

    const flyToMilestone = (isInitial: boolean) => {
      if (!mapRef.current) return;
      const activeLoc = activeId
        ? locations.find((l) => l.id === activeId)
        : null;

      if (!activeLoc) {
        if (isInitial) {
          mapRef.current.stop();
          const zoom = 12;
          const offsetLatLng = computeOffsetLatLng(
            mapRef.current,
            SINGAPORE_CENTER[0],
            SINGAPORE_CENTER[1],
            zoom,
            isPanelOpenRef.current,
            sheetSnapRef.current
          );
          mapRef.current.flyTo(offsetLatLng, zoom, {
            duration: isReducedMotionPreferred() ? 0 : 1.1,
            easeLinearity: 0.25,
          });
        }
        return;
      }

      mapRef.current.stop();

      const isUniversity =
        (activeLoc.name + " " + activeLoc.program).toLowerCase().includes("university") ||
        (activeLoc.name + " " + activeLoc.program).toLowerCase().includes("nus") ||
        (activeLoc.name + " " + activeLoc.program).toLowerCase().includes("bcomp");

      const defaultLevelZoom = isUniversity ? 14.2 : 15.4;
      const currentZoom = mapRef.current.getZoom();
      const targetZoom =
        !isInitial && currentZoom >= 14
          ? Math.max(currentZoom, defaultLevelZoom)
          : defaultLevelZoom;

      const offsetLatLng = computeOffsetLatLng(
        mapRef.current,
        activeLoc.lat,
        activeLoc.lng,
        targetZoom,
        isPanelOpenRef.current,
        sheetSnapRef.current
      );

      const currentCenter = mapRef.current.getCenter();
      const distKm =
        currentCenter.distanceTo(L.latLng(activeLoc.lat, activeLoc.lng)) / 1000;

      let flightDuration = 1.05;
      let easeLinearity = 0.25;
      if (isInitial) {
        flightDuration = 1.25;
        easeLinearity = 0.22;
      } else if (distKm > 6) {
        flightDuration = 1.45;
        easeLinearity = 0.2;
      } else if (distKm <= 2) {
        flightDuration = 0.8;
        easeLinearity = 0.3;
      }

      mapRef.current.flyTo(offsetLatLng, targetZoom, {
        duration: isReducedMotionPreferred() ? 0 : flightDuration,
        easeLinearity,
        noMoveStart: true,
      });
    };

    if (!hasDoneInitialFlightRef.current) {
      hasDoneInitialFlightRef.current = true;
      if (entryTimerRef.current !== null) {
        window.clearTimeout(entryTimerRef.current);
      }
      entryTimerRef.current = window.setTimeout(() => {
        entryTimerRef.current = null;
        flyToMilestone(true);
      }, 90);
      return;
    }

    flyToMilestone(false);
  }, [activeId, locations, isCurtainRevealing]);

  // 8b. Re-frame active pin gently when desktop sidebar collapses/expands or mobile sheet snaps
  React.useEffect(() => {
    const nextKey = `${isPanelOpen}|${sheetSnap}`;
    if (nextKey === prevLayoutKeyRef.current) return;
    prevLayoutKeyRef.current = nextKey;

    const map = mapRef.current;
    if (!map || !hasDoneInitialFlightRef.current || !activeId) return;
    if (sheetSnap === "full") return;

    const activeLoc = locations.find((l) => l.id === activeId);
    if (!activeLoc) return;

    const zoom = map.getZoom();
    const offsetLatLng = computeOffsetLatLng(
      map,
      activeLoc.lat,
      activeLoc.lng,
      zoom,
      isPanelOpen,
      sheetSnap
    );

    map.stop();
    map.panTo(offsetLatLng, {
      animate: !isReducedMotionPreferred(),
      duration: 0.45,
      easeLinearity: 0.25,
    });
  }, [isPanelOpen, sheetSnap, activeId, locations]);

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
