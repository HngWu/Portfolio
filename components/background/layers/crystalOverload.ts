import { HexCenter, LayerContext, rgbaToString } from '../types'
import { drawGlowSprite, getBloomSprite, getSparkSprite } from '../sprites'

export interface OverloadLink {
  fromX: number
  fromY: number
  toX: number
  toY: number
  startDelay: number
  duration: number
}

export interface CrystalOverloadState {
  active: boolean
  elapsed: number
  maxDuration: number
  links: OverloadLink[]
  nodes: Array<{ x: number; y: number; startDelay: number }>
}

const MAX_CHAIN_CELLS = 14
const MAX_HOP_DISTANCE = 260
const HOP_DELAY = 0.12
const LINK_DURATION = 0.55

export function createCrystalOverloadState(): CrystalOverloadState {
  return {
    active: false,
    elapsed: 0,
    maxDuration: 0,
    links: [],
    nodes: [],
  }
}

export function resetCrystalOverload(state: CrystalOverloadState): void {
  state.active = false
  state.elapsed = 0
  state.maxDuration = 0
  state.links = []
  state.nodes = []
}

/**
 * Triggers a BFS crystal overload cascade starting from the nearest crystal cell
 * to `origin` (or a random crystal cell in view).
 */
export function triggerCrystalOverload(
  state: CrystalOverloadState,
  hexCenters: HexCenter[],
  origin?: { x: number; y: number },
  viewport?: { width: number; height: number }
): boolean {
  const crystals = hexCenters.filter((cell) => {
    if (!cell.isCrystal) return false
    if (viewport) {
      return cell.x >= 0 && cell.x <= viewport.width && cell.y >= 0 && cell.y <= viewport.height
    }
    return true
  })

  if (crystals.length === 0) {
    return false
  }

  // Pick seed crystal
  let seed = crystals[Math.floor(Math.random() * crystals.length)]
  if (origin) {
    let bestDistSq = Infinity
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i]
      const dSq = (c.x - origin.x) ** 2 + (c.y - origin.y) ** 2
      if (dSq < bestDistSq) {
        bestDistSq = dSq
        seed = c
      }
    }
  }

  const visited = new Set<HexCenter>([seed])
  const queue: Array<{ cell: HexCenter; depth: number }> = [{ cell: seed, depth: 0 }]
  const links: OverloadLink[] = []
  const nodes: Array<{ x: number; y: number; startDelay: number }> = [
    { x: seed.x, y: seed.y, startDelay: 0 },
  ]
  const maxDistSq = MAX_HOP_DISTANCE * MAX_HOP_DISTANCE

  let maxDelay = 0
  while (queue.length > 0 && visited.size < MAX_CHAIN_CELLS) {
    const current = queue.shift()!
    const startDelay = current.depth * HOP_DELAY
    if (startDelay > maxDelay) maxDelay = startDelay

    // Gather up to 2 nearest unvisited crystal neighbors
    const candidates: Array<{ cell: HexCenter; distSq: number }> = []
    for (let i = 0; i < crystals.length; i++) {
      const target = crystals[i]
      if (visited.has(target)) continue
      const dSq = (target.x - current.cell.x) ** 2 + (target.y - current.cell.y) ** 2
      if (dSq <= maxDistSq) {
        candidates.push({ cell: target, distSq: dSq })
      }
    }
    candidates.sort((a, b) => a.distSq - b.distSq)

    const branchCount = Math.min(2, candidates.length)
    for (let b = 0; b < branchCount && visited.size < MAX_CHAIN_CELLS; b++) {
      const next = candidates[b].cell
      visited.add(next)
      const childDelay = (current.depth + 1) * HOP_DELAY
      links.push({
        fromX: current.cell.x,
        fromY: current.cell.y,
        toX: next.x,
        toY: next.y,
        startDelay,
        duration: LINK_DURATION,
      })
      nodes.push({ x: next.x, y: next.y, startDelay: childDelay })
      queue.push({ cell: next, depth: current.depth + 1 })
      if (childDelay > maxDelay) maxDelay = childDelay
    }
  }

  state.active = true
  state.elapsed = 0
  state.maxDuration = maxDelay + LINK_DURATION + 0.35
  state.links = links
  state.nodes = nodes
  return true
}

/**
 * Renders the Deep-Dive Crystal Overload cascade (previously declared in
 * `arcaneConfig.stretch.enableCrystalOverload`).
 */
export function renderCrystalOverload(
  ctx: LayerContext,
  state: CrystalOverloadState
): void {
  if (
    ctx.mix < 0.2 ||
    ctx.reducedMotion ||
    ctx.width <= 0 ||
    ctx.height <= 0 ||
    ctx.config?.stretch?.enableCrystalOverload === false
  ) {
    return
  }

  const { ctx: c, dt, width, height, mix, palette, hexCenters, runtime, scroll, sprites } = ctx
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0.016

  // Periodic automatic cascade in Deep-Dive when runtime timer is provided
  if (!state.active && runtime && hexCenters.length > 0) {
    runtime.overloadTimer -= safeDt
    if (runtime.overloadTimer <= 0) {
      triggerCrystalOverload(state, hexCenters, undefined, { width, height })
      runtime.overloadTimer = 16 + Math.random() * 6
    }
  }

  if (!state.active) return

  state.elapsed += safeDt
  if (state.elapsed >= state.maxDuration) {
    resetCrystalOverload(state)
    return
  }

  const scrollY = Math.max(-42, Math.min(42, (scroll?.smoothY ?? 0) * 0.06))
  const alphaMult = mix * (palette.isLight ? 0.4 : 0.9)
  const sparkSprite = getSparkSprite(sprites, 'bright', palette.accentBright)
  const bloomSprite = getBloomSprite(sprites, 'secondary', palette.secondaryAmethyst ?? palette.accentSoft)

  c.save()
  c.translate(0, -scrollY)
  const prevOp = c.globalCompositeOperation
  if (!palette.isLight) {
    c.globalCompositeOperation = 'lighter'
  }

  // 1. Filaments jumping crystal-to-crystal (right-angle elbow matching hex blueprint vibe)
  for (let i = 0; i < state.links.length; i++) {
    const link = state.links[i]
    const localT = (state.elapsed - link.startDelay) / link.duration
    if (localT < 0 || localT > 1) continue

    const fade = Math.sin(localT * Math.PI) * alphaMult
    const midX = (link.fromX + link.toX) * 0.5
    const midY = link.fromY

    c.strokeStyle = rgbaToString(palette.accentBright, fade * 0.58)
    c.lineWidth = 1.25
    c.beginPath()
    c.moveTo(link.fromX, link.fromY)
    c.lineTo(midX, midY)
    c.lineTo(link.toX, link.toY)
    c.stroke()

    // Traveling spark dot along the 2-segment elbow
    const sx = localT < 0.5 ? link.fromX + (midX - link.fromX) * (localT * 2) : midX + (link.toX - midX) * ((localT - 0.5) * 2)
    const sy = localT < 0.5 ? link.fromY : midY + (link.toY - midY) * ((localT - 0.5) * 2)
    if (!drawGlowSprite(c, sparkSprite, sx, sy, 10, fade * 0.9)) {
      c.fillStyle = rgbaToString(palette.accentBright, fade)
      c.beginPath()
      c.arc(sx, sy, 2.2, 0, Math.PI * 2)
      c.fill()
    }
  }

  // 2. Blooming overloaded crystal nodes
  for (let i = 0; i < state.nodes.length; i++) {
    const n = state.nodes[i]
    const localT = (state.elapsed - n.startDelay) / 0.65
    if (localT < 0 || localT > 1) continue

    const pulse = Math.sin(localT * Math.PI) * alphaMult
    if (!drawGlowSprite(c, bloomSprite, n.x, n.y, 40 + localT * 18, pulse * 0.42)) {
      c.fillStyle = rgbaToString(palette.lumePrimary, pulse * 0.25)
      c.beginPath()
      c.arc(n.x, n.y, 16, 0, Math.PI * 2)
      c.fill()
    }
  }

  c.globalCompositeOperation = prevOp
  c.restore()
}
