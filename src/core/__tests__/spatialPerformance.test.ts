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

function makeSyntheticGraph(nodeCount: number, edgeCount: number, seed = 2026) {
  const rng = createSeededRandom(seed)
  const cards: Card[] = Array.from({ length: nodeCount }, (_, i) => ({
    id: `syn-${i}`,
    slug: `syn-${i}`,
    title: `Synthetic Entity ${i}`,
    code: `SY-${String(i).padStart(3, '0')}`,
    category: 'Benchmark',
    deckId: cosmoraDecks[i % cosmoraDecks.length].id,
    description: 'Benchmark node',
    summary: 'Benchmark node',
    importance: 0.25 + rng() * 0.75,
    sourceIds: [],
  }))
  const edges: Edge[] = Array.from({ length: edgeCount }, (_, i) => {
    const s = Math.floor(rng() * nodeCount)
    let t = Math.floor(rng() * nodeCount)
    if (t === s) t = (s + 1) % nodeCount
    return {
      id: `syn-e-${i}`,
      source: `syn-${s}`,
      target: `syn-${t}`,
      relationship: 'associated_with',
      description: 'Benchmark edge',
      sourceIds: [],
      isIllustrative: i % 5 === 0,
      verificationStatus: i % 7 === 0 ? 'verified' : 'needs_review',
    }
  })
  return { cards, edges }
}

describe('COSMORA D3-D Spatial Intelligence & Performance', () => {
  it('computes deterministic layouts across 11, 60, and 150 nodes under 100ms', () => {
    const cases: Array<[string, Card[], Edge[]]> = [
      ['11-node prototype', cosmoraCards, cosmoraEdges],
      ['60-node fixture', ...Object.values(makeSyntheticGraph(60, 110, 101)) as [Card[], Edge[]]],
      ['150-node / 350-edge fixture', ...Object.values(makeSyntheticGraph(150, 350, 202)) as [Card[], Edge[]]],
    ]

    for (const [label, cards, edges] of cases) {
      const idx = buildGraphIndex(cards, edges, cosmoraDecks)
      const t0 = performance.now()
      const layoutA = generateClusteredLayout(idx, { seed: 20261222 })
      const elapsed = performance.now() - t0
      const layoutB = generateClusteredLayout(idx, { seed: 20261222 })

      expect(layoutA.size).toBe(cards.length)
      expect(elapsed, `${label} took ${elapsed.toFixed(2)}ms`).toBeLessThan(100)

      // All 8 deck regions populated cleanly with finite coordinates.
      for (const deck of cosmoraDecks) {
        const bounds = computeDeckBounds(deck.id, layoutA, deck.cluster.center)
        expect(bounds.nodeCount).toBeGreaterThan(0)
        expect(Number.isFinite(bounds.center.x)).toBe(true)
        expect(Number.isFinite(bounds.center.y)).toBe(true)
        expect(Number.isFinite(bounds.center.z)).toBe(true)
      }

      // Strict determinism check.
      for (const id of idx.entityIds) {
        const a = layoutA.get(id)!
        const b = layoutB.get(id)!
        expect(a.position).toEqual(b.position)
        expect(Number.isFinite(a.position.x)).toBe(true)
        expect(Number.isFinite(a.position.y)).toBe(true)
        expect(Number.isFinite(a.position.z)).toBe(true)
      }
    }
  })

  it('generates deterministic, smooth 3D quadratic Bézier edge curves', () => {
    const start = { x: -30, y: 10, z: -12 }
    const end = { x: 24, y: -8, z: 18 }
    const curveA = computeEdgeCurvePoints('edge-m87-eht', start, end, 10)
    const curveB = computeEdgeCurvePoints('edge-m87-eht', start, end, 10)
    const curveOther = computeEdgeCurvePoints('edge-titan-saturn', start, end, 10)

    expect(curveA).toHaveLength(11)
    expect(curveA).toEqual(curveB)
    expect(curveA[0]).toEqual(start)
    expect(curveA[10]).toEqual(end)
    // Different edge IDs curve along different deterministic orbital arcs.
    expect(curveA[5]).not.toEqual(curveOther[5])

    // Degenerate zero-length chord returns safe endpoints without NaN.
    const same = computeEdgeCurvePoints('edge-zero', start, start, 10)
    expect(same).toEqual([start, start])
  })
})
