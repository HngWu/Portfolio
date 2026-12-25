export interface GeoPoint {
  lat: number;
  lng: number;
}

/**
 * Web Mercator projection (zoom-invariant proportional coordinates).
 * Ensures cumulative arc ratios match Leaflet's rendered SVG path lengths exactly.
 */
function projectMercator(point: GeoPoint): [number, number] {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, point.lat));
  const x = (point.lng * Math.PI) / 180;
  const latRad = (clampedLat * Math.PI) / 180;
  const y = Math.log(Math.tan(Math.PI / 4 + latRad / 2));
  return [x, y];
}

/**
 * Generates smooth quadratic Bezier arc points between two geographic coordinates.
 * Applies a subtle perpendicular curvature scaled to segment length so closely
 * spaced Singapore campuses remain visually distinct without leaving the island.
 */
export function buildCurvedSegment(
  start: GeoPoint,
  end: GeoPoint,
  options?: { samples?: number; curvature?: number; flip?: boolean }
): Array<[number, number]> {
  const samples = Math.max(4, options?.samples ?? 24);
  const curvature = options?.curvature ?? 0.16;
  const flipSign = options?.flip ? -1 : 1;

  const dLat = end.lat - start.lat;
  const dLng = end.lng - start.lng;
  const dist = Math.hypot(dLat, dLng);

  if (dist < 1e-6) {
    return [
      [start.lat, start.lng],
      [end.lat, end.lng],
    ];
  }

  const midLat = (start.lat + end.lat) / 2;
  const midLng = (start.lng + end.lng) / 2;
  const offset = dist * curvature * flipSign;
  const nx = -dLng / dist;
  const ny = dLat / dist;
  const ctrlLat = midLat + nx * offset;
  const ctrlLng = midLng + ny * offset;

  const points: Array<[number, number]> = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const inv = 1 - t;
    const lat = inv * inv * start.lat + 2 * inv * t * ctrlLat + t * t * end.lat;
    const lng = inv * inv * start.lng + 2 * inv * t * ctrlLng + t * t * end.lng;
    points.push([lat, lng]);
  }
  return points;
}

export interface JourneyArcData {
  coords: Array<[number, number]>;
  /**
   * Normalized cumulative arc length fraction [0..1] for each milestone index
   * in Web Mercator space so the progress line always terminates dead-on the active pin.
   */
  milestoneRatios: number[];
}

/**
 * Builds a single continuous curved polyline across chronological milestones
 * along with exact zoom-invariant cumulative length fractions per milestone.
 */
export function buildJourneyArcData(
  locations: GeoPoint[],
  samplesPerSegment = 24
): JourneyArcData {
  if (locations.length < 2) {
    return { coords: [], milestoneRatios: locations.length === 1 ? [0] : [] };
  }

  const coords: Array<[number, number]> = [];
  const cumulativeLengths: number[] = [0];
  let totalLength = 0;

  for (let i = 0; i < locations.length - 1; i++) {
    const seg = buildCurvedSegment(locations[i], locations[i + 1], {
      samples: samplesPerSegment,
      curvature: 0.18,
      flip: i % 2 === 1,
    });

    for (let s = 1; s < seg.length; s++) {
      const [x1, y1] = projectMercator({ lat: seg[s - 1][0], lng: seg[s - 1][1] });
      const [x2, y2] = projectMercator({ lat: seg[s][0], lng: seg[s][1] });
      totalLength += Math.hypot(x2 - x1, y2 - y1);
    }
    cumulativeLengths.push(totalLength);

    if (i === 0) {
      coords.push(...seg);
    } else {
      coords.push(...seg.slice(1));
    }
  }

  const milestoneRatios = cumulativeLengths.map((len) =>
    totalLength > 0 ? Math.max(0, Math.min(1, len / totalLength)) : 0
  );

  return { coords, milestoneRatios };
}

/**
 * Convenience helper returning just the curved polyline coordinates.
 */
export function buildJourneyArcCoords(
  locations: GeoPoint[],
  samplesPerSegment = 24
): Array<[number, number]> {
  return buildJourneyArcData(locations, samplesPerSegment).coords;
}

/**
 * Computes the fraction [0, 1] along the full journey path represented by activeIndex.
 * Uses exact `milestoneRatios` when provided, falling back to uniform spacing.
 */
export function computeJourneyProgressRatio(
  activeIndex: number,
  totalCount: number,
  milestoneRatios?: number[]
): number {
  if (milestoneRatios && milestoneRatios.length > 0) {
    const clamped = Math.max(0, Math.min(milestoneRatios.length - 1, activeIndex));
    return Math.max(0, Math.min(1, milestoneRatios[clamped]));
  }
  if (totalCount <= 1) return 0;
  const clamped = Math.max(0, Math.min(totalCount - 1, activeIndex));
  return clamped / (totalCount - 1);
}

/**
 * Computes exact SVG dash offset for a path of length `totalLength`
 * given `activeIndex` out of `totalCount` milestones (or exact `milestoneRatios`).
 */
export function computeJourneyDashOffset(
  totalLength: number,
  activeIndex: number,
  totalCount: number,
  milestoneRatios?: number[]
): number {
  if (!Number.isFinite(totalLength) || totalLength <= 0) return 0;
  const ratio = computeJourneyProgressRatio(activeIndex, totalCount, milestoneRatios);
  return totalLength * (1 - ratio);
}
