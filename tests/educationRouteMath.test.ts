import { describe, it, expect } from "bun:test";
import {
  buildCurvedSegment,
  buildJourneyArcCoords,
  buildJourneyArcData,
  computeJourneyProgressRatio,
  computeJourneyDashOffset,
} from "@/components/education/educationRouteMath";

describe("educationRouteMath", () => {
  const peiying = { lat: 1.4174, lng: 103.8301 };
  const cchy = { lat: 1.4192, lng: 103.8374 };
  const nyp = { lat: 1.3803, lng: 103.8486 };
  const nus = { lat: 1.295, lng: 103.7738 };

  it("generates a smooth curved segment anchored at start and end coordinates", () => {
    const pts = buildCurvedSegment(peiying, nus, { samples: 20, curvature: 0.16 });
    expect(pts.length).toBe(21);
    expect(pts[0]).toEqual([peiying.lat, peiying.lng]);
    expect(pts[pts.length - 1]).toEqual([nus.lat, nus.lng]);

    // Midpoint should deviate perpendicularly from the straight-line midpoint
    const straightMidLat = (peiying.lat + nus.lat) / 2;
    const straightMidLng = (peiying.lng + nus.lng) / 2;
    const arcMid = pts[10];
    expect(Math.hypot(arcMid[0] - straightMidLat, arcMid[1] - straightMidLng)).toBeGreaterThan(0.005);
  });

  it("handles identical coordinates gracefully without NaN", () => {
    const pts = buildCurvedSegment(nyp, nyp, { samples: 12 });
    expect(pts).toEqual([
      [nyp.lat, nyp.lng],
      [nyp.lat, nyp.lng],
    ]);
  });

  it("chains multiple milestones without duplicating shared vertices", () => {
    const arc = buildJourneyArcCoords([peiying, cchy, nyp, nus], 10);
    // 3 segments * 10 steps + 1 start vertex = 31 points
    expect(arc.length).toBe(31);
    expect(arc[0]).toEqual([peiying.lat, peiying.lng]);
    expect(arc[10]).toEqual([cchy.lat, cchy.lng]);
    expect(arc[20]).toEqual([nyp.lat, nyp.lng]);
    expect(arc[30]).toEqual([nus.lat, nus.lng]);
  });

  it("returns empty array when fewer than two milestones exist", () => {
    expect(buildJourneyArcCoords([])).toEqual([]);
    expect(buildJourneyArcCoords([nus])).toEqual([]);
  });

  it("computes exact non-uniform cumulative ratios matching real Singapore segment distances", () => {
    const { coords, milestoneRatios } = buildJourneyArcData([peiying, cchy, nyp, nus], 12);
    expect(coords.length).toBe(37);
    expect(milestoneRatios.length).toBe(4);
    expect(milestoneRatios[0]).toBe(0);
    expect(milestoneRatios[3]).toBe(1);
    // Peiying -> CCHY (~0.8km) is much shorter than NYP -> NUS (~12.6km)
    expect(milestoneRatios[1]).toBeLessThan(0.15);
    expect(milestoneRatios[2]).toBeGreaterThan(milestoneRatios[1]);
    expect(milestoneRatios[2]).toBeLessThan(0.5);

    expect(computeJourneyDashOffset(1000, 1, 4, milestoneRatios)).toBeCloseTo(
      1000 * (1 - milestoneRatios[1]),
      5
    );
  });

  it("computes clamped progress ratio and SVG dash offset", () => {
    expect(computeJourneyProgressRatio(0, 4)).toBe(0);
    expect(computeJourneyProgressRatio(1, 4)).toBeCloseTo(1 / 3, 5);
    expect(computeJourneyProgressRatio(3, 4)).toBe(1);
    expect(computeJourneyProgressRatio(10, 4)).toBe(1);
    expect(computeJourneyProgressRatio(-2, 4)).toBe(0);
    expect(computeJourneyProgressRatio(0, 1)).toBe(0);

    expect(computeJourneyDashOffset(300, 0, 4)).toBe(300);
    expect(computeJourneyDashOffset(300, 1, 4)).toBeCloseTo(200, 5);
    expect(computeJourneyDashOffset(300, 3, 4)).toBe(0);
    expect(computeJourneyDashOffset(0, 1, 4)).toBe(0);
  });
});
