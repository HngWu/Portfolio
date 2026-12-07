import { describe, it, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relPath), "utf8")
}

describe("HexCore pyramid shell lighting cleanup and reliable Deep Dive color transitions", () => {
  it("softens scene directional and point lights while lifting ambient fill in PolyhedronCanvas", () => {
    const src = readRepoFile("components/bento/tiles/PolyhedronCanvas.tsx")

    expect(src).toContain("<ambientLight intensity={0.36} />")
    expect(src).toContain("<pointLight position={[10, 10, 10]} intensity={0.18} />")
    expect(src).toContain('<directionalLight position={[-10, 8, -5]} intensity={0.14} color="#ffffff" />')
    expect(src).toContain('<directionalLight position={[0, -6, 6]} intensity={0.12}')
    expect(src).not.toContain("<pointLight position={[10, 10, 10]} intensity={0.7} />")
    expect(src).not.toContain('<directionalLight position={[-10, 8, -5]} intensity={0.45} color="#ffffff" />')
  })

  it("smooths pyramid shell specular roughness while keeping sharedMaterial and ring materials stable across mode toggles", () => {
    const src = readRepoFile("components/bento/tiles/PolyhedronCanvas.tsx")

    // Materials must remain stable across isDeepDive toggles so materialsRef never goes stale
    // and textures/geometries/edgeMaterial are never prematurely disposed mid-session
    expect(src).toContain("mats.shared.roughness = THREE.MathUtils.lerp(0.38, 0.44, sharedSpellState.modeProgress)")
    expect(src).toContain("mats.shared.metalness = THREE.MathUtils.lerp(0.85, 0.88, sharedSpellState.modeProgress)")
    expect(src).toContain("mats.shared.map = isDeepDive ? metallicTexture : null")
    expect(src).toContain("mats.shared.bumpMap = isDeepDive ? metallicBumpMap : null")
    expect(src).toContain("mats.shared.needsUpdate = true")
    expect(src).toContain("bumpScale: 0.025")
    expect(src).not.toContain("}), [isDeepDive, metallicTexture, metallicBumpMap])")
    expect(src).not.toContain('uRuneColor: { value: new THREE.Color(isDeepDive ? "#4AFFB4" : "#ffb44a") }')
    expect(src).not.toContain('uRuneColor: { value: new THREE.Color(isDeepDive ? "#6AFFFF" : "#ffb44a") }')
  })

  it("drives HexcoreMonolithCore and MonolithMicroArcs colors reliably from isDeepDive without stale render-phase reads", () => {
    const monolithSrc = readRepoFile("components/bento/tiles/hexcore/HexcoreMonolithCore.tsx")
    const canvasSrc = readRepoFile("components/bento/tiles/PolyhedronCanvas.tsx")

    expect(monolithSrc).toContain("const modeProgressRef = useRef(isDeepDive ? 1.0 : 0.0)")
    expect(monolithSrc).toContain("modeProgress={isDeepDive ? 1.0 : 0.0}")
    expect(monolithSrc).not.toContain("modeProgress={sharedSpellState.modeProgress}")
    expect(canvasSrc).toContain("const targetRuneCol = isDeepDive ? COLOR_RUNE_DEFAULT : COLOR_RUNE_GOLD")
  })

  it("contains inner monolith pointLight inside the cavity so light cannot reach pyramid shells", () => {
    const src = readRepoFile("components/bento/tiles/hexcore/HexcoreMonolithCore.tsx")

    expect(src).toContain('<pointLight ref={coreLightRef} position={[0, 0, 0]} distance={1.4} intensity={1.2} />')
    expect(src).toContain("const baseIntensity = isActive ? 1.6 : 1.2 + hoverLightRef.current * 0.4")
    expect(src).not.toContain("distance={7}")
    expect(src).not.toContain("isActive ? 5.8 : 4.0")
  })

  it("prevents RunicDustStreams from rendering oversized cross-ray point sprites", () => {
    const dustSrc = readRepoFile("components/bento/tiles/hexcore/RunicDustStreams.tsx")

    expect(dustSrc).not.toContain("glyphLine")
    expect(dustSrc).not.toContain("uSize: { value: 15.0 }")
    expect(dustSrc).toContain("uSize: { value: 0.24 }")
    expect(dustSrc).toContain("gl_PointSize = clamp(rawPointSize, 1.0, 9.0);")
  })

  it("preserves shell edge glow, inner ring visuals, Bloom, lightning arcs, and basalt textures", () => {
    const canvasSrc = readRepoFile("components/bento/tiles/PolyhedronCanvas.tsx")
    const lightningSrc = readRepoFile("components/bento/tiles/hexcore/LightningArcs.tsx")
    const microArcsSrc = readRepoFile("components/bento/tiles/monolith/MonolithMicroArcs.tsx")
    const basaltSrc = readRepoFile("components/bento/tiles/monolith/shaders/BasaltStoneMaterial.ts")

    // Shell edge glow & Bloom untouched
    expect(canvasSrc).toContain("float flowSurge = max(surge1, surge2);")
    expect(canvasSrc).toContain("luminanceThreshold={0.22}")
    expect(canvasSrc).toContain("intensity={0.45}")

    // Inner ring shaders & glass untouched
    expect(canvasSrc).toContain("float runeMask = pow(abs(circuit), 4.0) * 2.0;")
    expect(canvasSrc).toContain("transmission: 0.98")
    expect(canvasSrc).toContain("clearcoat: 1.0")

    // Lightning arcs & basalt texture untouched
    expect(lightningSrc).toContain("const probability = activeSpell ? 0.95 : THREE.MathUtils.lerp(0.70, 0.88, hoverBoost);")
    expect(microArcsSrc).toContain("export const MonolithMicroArcs")
    expect(basaltSrc).toContain("createBasaltBumpTexture")
  })
})
