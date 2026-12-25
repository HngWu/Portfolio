import { describe, it, expect, beforeEach } from "bun:test";
import { useNavigationStore } from "@/store/useNavigationStore";
import { cleanLiftRenderer } from "@/components/layout/transitions/renderCleanLift";
import { blueprintRenderer } from "@/components/layout/transitions/renderBlueprint";
import { arcaneRenderer } from "@/components/layout/transitions/renderArcane";
import { matrixRenderer } from "@/components/layout/transitions/renderMatrix";
import { singularityRenderer } from "@/components/layout/transitions/renderSingularity";
import { resolveCanvasPalette } from "@/lib/theme-palette";

describe("Home-return transition store & renderer hooks", () => {
  beforeEach(() => {
    useNavigationStore.setState({
      originTileId: null,
      originRect: null,
      curtainState: "idle",
      isPageLoaded: false,
      targetPath: null,
      activePreset: null,
      transitionDirection: "forward",
      returnSourcePath: null,
      lastHomeTileId: null,
      homeEntryMode: "initial",
    });
  });

  it("tracks forward departure and reverse return lineage cleanly", () => {
    const store = useNavigationStore.getState();

    store.setLastHomeTileId("edu-tile-1");
    store.setTransitionDirection("forward");
    expect(useNavigationStore.getState().lastHomeTileId).toBe("edu-tile-1");
    expect(useNavigationStore.getState().transitionDirection).toBe("forward");

    store.setReturnSourcePath("/education");
    store.setTransitionDirection("reverse");
    store.setHomeEntryMode("return");

    const updated = useNavigationStore.getState();
    expect(updated.returnSourcePath).toBe("/education");
    expect(updated.transitionDirection).toBe("reverse");
    expect(updated.homeEntryMode).toBe("return");
    expect(updated.lastHomeTileId).toBe("edu-tile-1");
  });

  it("exposes updateOrigin on all transition renderers and updates radius for radial presets", () => {
    const pal = resolveCanvasPalette("legacy", "quick");
    const initialOrigin = { x: 100, y: 100 };
    const newOrigin = { x: 1200, y: 700 };

    const sClean = cleanLiftRenderer.initState("quick", 1440, 900, initialOrigin, pal, "reverse");
    cleanLiftRenderer.updateOrigin?.(sClean, newOrigin, 1440, 900);
    expect(sClean.origin).toEqual(newOrigin);

    const sBlue = blueprintRenderer.initState("quick", 1440, 900, initialOrigin, pal, "reverse");
    blueprintRenderer.updateOrigin?.(sBlue, newOrigin, 1440, 900);
    expect(sBlue.origin).toEqual(newOrigin);

    const sArcane = arcaneRenderer.initState("quick", 1440, 900, initialOrigin, pal, "reverse");
    const prevArcaneRadius = sArcane.maxRadius;
    arcaneRenderer.updateOrigin?.(sArcane, newOrigin, 1440, 900);
    expect(sArcane.origin).toEqual(newOrigin);
    expect(sArcane.maxRadius).not.toBe(prevArcaneRadius);

    const sMatrix = matrixRenderer.initState("quick", 1440, 900, initialOrigin, pal, "reverse");
    matrixRenderer.updateOrigin?.(sMatrix, newOrigin, 1440, 900);
    expect(sMatrix.origin).toEqual(newOrigin);

    const sSing = singularityRenderer.initState("quick", 1440, 900, initialOrigin, pal, "reverse");
    singularityRenderer.updateOrigin?.(sSing, newOrigin, 1440, 900);
    expect(sSing.origin).toEqual(newOrigin);
  });
});
