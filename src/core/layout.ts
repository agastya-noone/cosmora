import { createSeededRandom, hashString } from './seededRandom'
import type { DeckBounds, GraphIndex, LayoutOptions, NodeLayout, Vec3 } from './types'

const DEFAULT_SEED = 20261222
const DEFAULT_MIN_SEPARATION = 4.2
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/**
 * Generates a deterministic, organic 3D clustered layout for the graph.
 *
 * - Pure TypeScript: returns plain numeric `{ x, y, z }` coordinates.
 * - Same input dataset + seed always yields identical coordinates.
 * - Distributes nodes organically around each deck's spatial centre with
 *   controlled 3D depth variation and lightweight intra-cluster repulsion.
 * - Scales cleanly to 1,000+ entities using per-cluster relaxation.
 */
export function generateClusteredLayout(
  index: GraphIndex,
  options: LayoutOptions = {},
): Map<string, NodeLayout> {
  const seed = options.seed ?? DEFAULT_SEED
  const relaxationIterations = options.relaxationIterations ?? 6
  const minSeparation = options.minSeparation ?? DEFAULT_MIN_SEPARATION
  const layouts = new Map<string, NodeLayout>()
  const maxDegree = Math.max(1, index.maxDegree)

  const clusterGroups: NodeLayout[][] = []

  for (const [deckId, deck] of index.decksById) {
    const entityIds = index.entityIdsByDeck.get(deckId) ?? []
    if (entityIds.length === 0) continue

    // Sort entity IDs for strict order-independence across datasets.
    const sortedIds = [...entityIds].sort()
    const rng = createSeededRandom(seed ^ hashString(deckId))
    const { center, spread, tilt = 0 } = deck.cluster
    const cosT = Math.cos(tilt)
    const sinT = Math.sin(tilt)
    const count = sortedIds.length
    const group: NodeLayout[] = []

    // Scale cluster radius modestly when a deck contains many nodes (e.g. 100+).
    const densityScale = count <= 12 ? 1 : Math.pow(count / 12, 0.38)

    for (let i = 0; i < count; i++) {
      const id = sortedIds[i]
      const card = index.entitiesById.get(id)!
      const degree = index.degrees.get(id) ?? 0
      const degreeRatio = degree / maxDegree
      const radius = 0.72 + card.importance * 0.75 + degreeRatio * 0.55

      let lx = 0
      let ly = 0
      let lz = 0

      if (count === 1) {
        // Slight deterministic offset so single-node decks still feel organic.
        lx = (rng() - 0.5) * 1.4
        ly = (rng() - 0.5) * 1.4
        lz = (rng() - 0.5) * 1.4
      } else {
        // Fibonacci sphere direction + organic radial & axis jitter.
        const t = (i + 0.5) / count
        const phi = Math.acos(1 - 2 * t)
        const theta = GOLDEN_ANGLE * i + (rng() - 0.5) * 0.55
        const radialShell = 0.38 + 0.62 * Math.cbrt((i + 1) / count)
        const jitter = 0.85 + rng() * 0.3

        const nx = Math.sin(phi) * Math.cos(theta)
        const ny = Math.cos(phi)
        const nz = Math.sin(phi) * Math.sin(theta)

        lx = nx * spread.x * densityScale * radialShell * jitter
        ly = ny * spread.y * densityScale * radialShell * jitter
        lz = nz * spread.z * densityScale * radialShell * jitter

        // Keep very high-degree hub nodes closer to their cluster centre.
        const hubPull = degreeRatio > 0.65 ? 0.55 : 1
        lx *= hubPull
        ly *= hubPull
        lz *= hubPull
      }

      // Apply cluster tilt around Y axis for organic 3D orientation.
      const rx = lx * cosT - lz * sinT
      const rz = lx * sinT + lz * cosT

      const node: NodeLayout = {
        id,
        deckId,
        position: {
          x: center.x + rx,
          y: center.y + ly,
          z: center.z + rz,
        },
        radius,
        degree,
      }
      group.push(node)
      layouts.set(id, node)
    }

    clusterGroups.push(group)
  }

  // Lightweight intra-cluster anti-overlap relaxation (O(sum n_k^2), fast for 1,000+ nodes across 8 decks).
  if (relaxationIterations > 0) {
    const minSepSq = minSeparation * minSeparation
    for (let iter = 0; iter < relaxationIterations; iter++) {
      for (const group of clusterGroups) {
        const len = group.length
        if (len < 2) continue
        // Cap pairwise relaxation for extremely large clusters so layout stays responsive.
        const step = len > 180 ? 0.2 : 0.45
        for (let i = 0; i < len; i++) {
          const a = group[i].position
          for (let j = i + 1; j < len; j++) {
            const b = group[j].position
            const dx = b.x - a.x
            const dy = b.y - a.y
            const dz = b.z - a.z
            const distSq = dx * dx + dy * dy + dz * dz
            if (distSq >= minSepSq) continue

            const dist = Math.sqrt(distSq) || 0.001
            const push = ((minSeparation - dist) / dist) * step
            const px = dx * push
            const py = dy * push
            const pz = dz * push
            a.x -= px
            a.y -= py
            a.z -= pz
            b.x += px
            b.y += py
            b.z += pz
          }
        }
      }
    }
  }

  return layouts
}

/**
 * Computes the axis-aligned bounding box and encompassing sphere for a deck's nodes.
 */
export function computeDeckBounds(
  deckId: string,
  layouts: Map<string, NodeLayout>,
  fallbackCenter: Vec3 = { x: 0, y: 0, z: 0 },
): DeckBounds {
  const min: Vec3 = { x: Infinity, y: Infinity, z: Infinity }
  const max: Vec3 = { x: -Infinity, y: -Infinity, z: -Infinity }
  const nodes: NodeLayout[] = []

  for (const layout of layouts.values()) {
    if (layout.deckId !== deckId) continue
    nodes.push(layout)
    if (layout.position.x < min.x) min.x = layout.position.x
    if (layout.position.y < min.y) min.y = layout.position.y
    if (layout.position.z < min.z) min.z = layout.position.z
    if (layout.position.x > max.x) max.x = layout.position.x
    if (layout.position.y > max.y) max.y = layout.position.y
    if (layout.position.z > max.z) max.z = layout.position.z
  }

  if (nodes.length === 0) {
    return {
      deckId,
      center: { ...fallbackCenter },
      min: { ...fallbackCenter },
      max: { ...fallbackCenter },
      radius: 12,
      nodeCount: 0,
    }
  }

  const center: Vec3 = {
    x: (min.x + max.x) * 0.5,
    y: (min.y + max.y) * 0.5,
    z: (min.z + max.z) * 0.5,
  }

  let maxDist = 0
  for (const node of nodes) {
    const dx = node.position.x - center.x
    const dy = node.position.y - center.y
    const dz = node.position.z - center.z
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + node.radius
    if (dist > maxDist) maxDist = dist
  }

  return {
    deckId,
    center,
    min,
    max,
    radius: Math.max(10, maxDist),
    nodeCount: nodes.length,
  }
}
