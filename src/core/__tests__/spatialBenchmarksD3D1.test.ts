import { describe, expect, it } from 'vitest'
import {
  buildGraphIndex,
  computeDeckBounds,
  computeEdgeCurvePoints,
  createSeededRandom,
  generateClusteredLayout,
} from '../index'
import { cosmoraCards, cosmoraDecks, cosmoraEdges } from '../../data'
import type { Card, Edge } from '../../data/types'

function buildFixture(nodeCount: number, edgeCount: number, seed: number) {
  const rng = createSeededRandom(seed)
  const cards: Card[] = Array.from({ length: nodeCount }, (_, i) => ({
    id: `bench-${i}`,
    slug: `bench-${i}`,
    title: `Node ${i}`,
    code: `BN-${String(i).padStart(3, '0')}`,
    category: 'Bench',
    deckId: cosmoraDecks[i % cosmoraDecks.length].id,
    description: 'Bench',
    summary: 'Bench',
    importance: 0.25 + rng() * 0.75,
    sourceIds: [],
  }))
  const edges: Edge[] = Array.from({ length: edgeCount }, (_, i) => {
    const s = Math.floor(rng() * nodeCount)
    let t = Math.floor(rng() * nodeCount)
    if (t === s) t = (s + 1) % nodeCount
    return {
      id: `bench-e-${i}`,
      source: `bench-${s}`,
      target: `bench-${t}`,
      relationship: 'associated_with',
      description: 'Bench edge',
      sourceIds: [],
    }
  })
  return { cards, edges }
}

function minPairwiseDistance(positions: Array<{ x: number; y: number; z: number }>): number {
  let min = Infinity
  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const d = Math.hypot(
        positions[i].x - positions[j].x,
        positions[i].y - positions[j].y,
        positions[i].z - positions[j].z,
      )
      if (d < min) min = d
    }
  }
  return min
}

describe('COSMORA D3-D1 Exact Per-Fixture Benchmarks', () => {
  const fixtures: Array<[string, Card[], Edge[]]> = [
    ['11 nodes / 10 edges', cosmoraCards, cosmoraEdges],
    ['60 nodes / 110 edges', ...Object.values(buildFixture(60, 110, 11)) as [Card[], Edge[]]],
    ['150 nodes / 350 edges', ...Object.values(buildFixture(150, 350, 22)) as [Card[], Edge[]]],
    ['300 nodes / 900 edges', ...Object.values(buildFixture(300, 900, 33)) as [Card[], Edge[]]],
  ]

  for (const [label, cards, edges] of fixtures) {
    it(`measures layout, separation, and curve generation for ${label}`, () => {
      const index = buildGraphIndex(cards, edges, cosmoraDecks)

      // Average across 3 runs for stable CPU timing.
      const layoutRuns: number[] = []
      let layouts = generateClusteredLayout(index, { seed: 20261222 })
      for (let r = 0; r < 3; r++) {
        const t0 = performance.now()
        layouts = generateClusteredLayout(index, { seed: 20261222 })
        layoutRuns.push(performance.now() - t0)
      }
      const avgLayoutMs = layoutRuns.reduce((a, b) => a + b, 0) / layoutRuns.length

      // Measure curved-edge generation across all edges.
      const tCurve0 = performance.now()
      let totalCurveVerts = 0
      for (const edgeId of index.edgeIds) {
        const edge = index.edgesById.get(edgeId)!
        const src = layouts.get(edge.source)!
        const tgt = layouts.get(edge.target)!
        const pts = computeEdgeCurvePoints(edge.id, src.position, tgt.position, 10)
        totalCurveVerts += (pts.length - 1) * 2
      }
      const curveMs = performance.now() - tCurve0

      const allPositions = Array.from(layouts.values()).map((l) => l.position)
      const minSep = minPairwiseDistance(allPositions)

      // Minimum inter-deck centroid distance.
      const bounds = cosmoraDecks.map((d) => computeDeckBounds(d.id, layouts, d.cluster.center))
      let minDeckDist = Infinity
      for (let i = 0; i < bounds.length; i++) {
        for (let j = i + 1; j < bounds.length; j++) {
          const d = Math.hypot(
            bounds[i].center.x - bounds[j].center.x,
            bounds[i].center.y - bounds[j].center.y,
            bounds[i].center.z - bounds[j].center.z,
          )
          if (d < minDeckDist) minDeckDist = d
        }
      }

      console.log(
        `[D3-D1 BENCH] ${label} | layoutAvg=${avgLayoutMs.toFixed(2)}ms | curve=${curveMs.toFixed(2)}ms | verts=${totalCurveVerts} | minNodeSep=${minSep.toFixed(2)} | minDeckDist=${minDeckDist.toFixed(2)}`,
      )

      if (cards.length <= 150) {
        expect(avgLayoutMs).toBeLessThan(100)
      }
      expect(minDeckDist).toBeGreaterThan(15)
    })
  }
})
