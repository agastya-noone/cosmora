import { describe, expect, it } from 'vitest'
import {
  buildGraphIndex,
  computeDeckBounds,
  createSeededRandom,
  filterGraphByDecks,
  fuzzySearchEntities,
  generateClusteredLayout,
  getConnectionsForEntity,
  getDegreeCentrality,
  getEntityById,
  getNeighbors,
  validateGraphEdges,
} from '../index'
import { cosmoraCards, cosmoraDecks, cosmoraEdges } from '../../data'
import type { Card, Edge } from '../../data/types'

describe('COSMORA Core Graph Engine', () => {
  const index = buildGraphIndex(cosmoraCards, cosmoraEdges, cosmoraDecks)

  it('1. builds adjacency index symmetrically for all edges', () => {
    expect(index.entityIds.length).toBe(cosmoraCards.length)
    expect(index.edgeIds.length).toBe(cosmoraEdges.length)

    for (const edge of cosmoraEdges) {
      expect(index.adjacency.get(edge.source)?.has(edge.target)).toBe(true)
      expect(index.adjacency.get(edge.target)?.has(edge.source)).toBe(true)
    }
  })

  it('2. looks up entities by ID accurately', () => {
    const sgr = getEntityById(index, 'ent-sgr-a')
    expect(sgr?.title).toBe('Sagittarius A*')
    expect(sgr?.deckId).toBe('deck-black-holes')
    expect(getEntityById(index, 'non-existent')).toBeUndefined()
  })

  it('3. looks up incident connections for an entity', () => {
    const connections = getConnectionsForEntity(index, 'ent-milky-way')
    expect(connections.length).toBe(4)
    expect(connections.every((e) => e.source === 'ent-milky-way' || e.target === 'ent-milky-way')).toBe(true)
  })

  it('4. calculates degree centrality accurately', () => {
    const mw = getDegreeCentrality(index, 'ent-milky-way')
    expect(mw.degree).toBe(4)
    expect(mw.normalized).toBeCloseTo(4 / (cosmoraCards.length - 1), 5)

    const einstein = getDegreeCentrality(index, 'ent-einstein')
    expect(einstein.degree).toBe(1)
  })

  it('5. generates a strictly deterministic 3D clustered layout', () => {
    const layoutA = generateClusteredLayout(index, { seed: 12345 })
    const layoutB = generateClusteredLayout(index, { seed: 12345 })
    const layoutC = generateClusteredLayout(index, { seed: 99999 })

    expect(layoutA.size).toBe(cosmoraCards.length)
    for (const id of index.entityIds) {
      const a = layoutA.get(id)!
      const b = layoutB.get(id)!
      expect(a.position).toEqual(b.position)
      expect(a.radius).toBe(b.radius)
    }

    // Different seeds should produce different positions for multi-node or jittered clusters.
    const posA = layoutA.get('ent-milky-way')!.position
    const posC = layoutC.get('ent-milky-way')!.position
    expect(posA.x !== posC.x || posA.y !== posC.y || posA.z !== posC.z).toBe(true)
  })

  it('6. maintains clear spatial separation between all 8 deck clusters', () => {
    const layouts = generateClusteredLayout(index)
    const centers = cosmoraDecks.map((deck) => computeDeckBounds(deck.id, layouts, deck.cluster.center))

    for (let i = 0; i < centers.length; i++) {
      for (let j = i + 1; j < centers.length; j++) {
        const a = centers[i].center
        const b = centers[j].center
        const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
        expect(dist).toBeGreaterThan(20)
      }
    }
  })

  it('7. performs fuzzy search across title, slug, deck, and catalog code', () => {
    const byTitle = fuzzySearchEntities(index, 'voyager')
    expect(byTitle[0]?.id).toBe('ent-voyager-1')

    const bySubseq = fuzzySearchEntities(index, 'sgra')
    expect(bySubseq.some((m) => m.id === 'ent-sgr-a')).toBe(true)

    const byCode = fuzzySearchEntities(index, 'PH-001')
    expect(byCode[0]?.id).toBe('ent-general-relativity')

    const byDeck = fuzzySearchEntities(index, 'exoplanets')
    expect(byDeck.some((m) => m.id === 'ent-trappist-1')).toBe(true)

    expect(fuzzySearchEntities(index, 'zzzzzz-no-match')).toEqual([])
  })

  it('8. filters entities and cross-deck edges correctly when decks are toggled', () => {
    const onlyMissions = new Set(['deck-missions'])
    const filtered = filterGraphByDecks(index, onlyMissions)
    expect(filtered.visibleEntityIds.has('ent-voyager-1')).toBe(true)
    expect(filtered.visibleEntityIds.has('ent-eht')).toBe(true)
    expect(filtered.visibleEntityIds.has('ent-sgr-a')).toBe(false)
    // All edges from Voyager 1 and EHT cross into other decks, so 0 edges remain visible.
    expect(filtered.visibleEdgeIds.size).toBe(0)

    const missionsAndBh = new Set(['deck-missions', 'deck-black-holes'])
    const pairFiltered = filterGraphByDecks(index, missionsAndBh)
    expect(pairFiltered.visibleEdgeIds.has('edge-sgr-eht')).toBe(true)
    expect(pairFiltered.visibleEdgeIds.has('edge-eht-gr')).toBe(false)
  })

  it('9. identifies immediate graph neighbors accurately', () => {
    const neighbors = getNeighbors(index, 'ent-general-relativity')
    expect(new Set(neighbors)).toEqual(
      new Set(['ent-eht', 'ent-einstein', 'ent-grav-waves']),
    )
    expect(getNeighbors(index, 'unknown-id')).toEqual([])
  })

  it('10. validates missing edge endpoints, self-loops, and invalid deck IDs', () => {
    const validResult = validateGraphEdges(cosmoraCards, cosmoraEdges, cosmoraDecks)
    expect(validResult.valid).toBe(true)

    const badEdges: Edge[] = [
      {
        id: 'bad-src',
        source: 'missing-a',
        target: 'ent-sgr-a',
        relationship: 'invalid',
        description: 'Missing source',
        sourceIds: [],
      },
      {
        id: 'bad-tgt',
        source: 'ent-sgr-a',
        target: 'missing-b',
        relationship: 'invalid',
        description: 'Missing target',
        sourceIds: [],
      },
      {
        id: 'self-loop',
        source: 'ent-sgr-a',
        target: 'ent-sgr-a',
        relationship: 'loop',
        description: 'Self loop',
        sourceIds: [],
      },
    ]
    const badCards: Card[] = [
      ...cosmoraCards,
      {
        id: 'bad-deck-card',
        slug: 'bad-deck-card',
        title: 'Orphan',
        code: 'OR–001',
        category: 'Test',
        deckId: 'deck-does-not-exist',
        summary: 'Test',
        description: 'Test',
        importance: 0.5,
        sourceIds: [],
      },
    ]

    const result = validateGraphEdges(badCards, badEdges, cosmoraDecks)
    expect(result.valid).toBe(false)
    expect(result.missingSourceEdgeIds).toEqual(['bad-src'])
    expect(result.missingTargetEdgeIds).toEqual(['bad-tgt'])
    expect(result.selfLoopEdgeIds).toEqual(['self-loop'])
    expect(result.invalidDeckCardIds).toEqual(['bad-deck-card'])
  })

  it('scales deterministically to 1,000+ nodes and 3,500+ edges', () => {
    const rng = createSeededRandom(777)
    const cards: Card[] = Array.from({ length: 1000 }, (_, i) => ({
      id: `n-${i}`,
      slug: `entity-${i}`,
      title: `Entity ${i}`,
      code: `CX-${String(i).padStart(4, '0')}`,
      category: 'Stress Test',
      deckId: cosmoraDecks[i % cosmoraDecks.length].id,
      summary: 'Synthetic stress test node',
      description: 'Synthetic stress test node',
      importance: 0.2 + rng() * 0.8,
      sourceIds: [],
    }))
    const edges: Edge[] = Array.from({ length: 3500 }, (_, i) => {
      const s = Math.floor(rng() * 1000)
      let t = Math.floor(rng() * 1000)
      if (t === s) t = (s + 1) % 1000
      return {
        id: `e-${i}`,
        source: `n-${s}`,
        target: `n-${t}`,
        relationship: 'linked',
        description: 'Synthetic edge',
        sourceIds: [],
      }
    })

    const start = performance.now()
    const bigIndex = buildGraphIndex(cards, edges, cosmoraDecks)
    const bigLayout = generateClusteredLayout(bigIndex, { seed: 42 })
    const durationMs = performance.now() - start

    expect(bigLayout.size).toBe(1000)
    expect(bigIndex.edgeIds.length).toBe(3500)
    expect(durationMs).toBeLessThan(2000)
  })
})
