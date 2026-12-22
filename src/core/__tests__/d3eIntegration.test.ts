import { describe, expect, it } from 'vitest'
import {
  buildGraphIndex,
  computeDeckBounds,
  computeGraphAnalytics,
  findShortestPath,
  fuzzySearchEntities,
  generateClusteredLayout,
  validateGraphEdges,
  validateGuidedJourney,
  type GuidedJourneyDefinition,
} from '../index'
import {
  d2eArtwork,
  d2eDataset,
  d2eJourneys,
  d2eRejectedEdges,
} from '../../data'
import { UniverseController } from '../../features/universe/UniverseController'

describe('COSMORA D3-E Scientific Universe Integration (60 Entities)', () => {
  const index = buildGraphIndex(d2eDataset.cards, d2eDataset.edges, d2eDataset.decks)

  it('integrates exactly 60 unique entities across all 8 decks with expected counts', () => {
    expect(d2eDataset.cards).toHaveLength(60)
    expect(new Set(d2eDataset.cards.map((c) => c.id)).size).toBe(60)
    expect(d2eDataset.decks).toHaveLength(8)

    expect(index.entityIdsByDeck.get('deck-black-holes')?.length).toBe(8)
    expect(index.entityIdsByDeck.get('deck-stars')?.length).toBe(8)
    expect(index.entityIdsByDeck.get('deck-exoplanets')?.length).toBe(12)
    expect(index.entityIdsByDeck.get('deck-galaxies')?.length).toBe(8)
    expect(index.entityIdsByDeck.get('deck-moons')?.length).toBe(8)
    expect(index.entityIdsByDeck.get('deck-phenomena')?.length).toBe(6)
    expect(index.entityIdsByDeck.get('deck-missions')?.length).toBe(6)
    expect(index.entityIdsByDeck.get('deck-physics')?.length).toBe(4)
  })

  it('preserves all 27 sources and valid relationship endpoints without rejected edges', () => {
    expect(d2eDataset.sources).toHaveLength(27)
    const sourceIds = new Set(d2eDataset.sources.map((s) => s.id))
    for (const card of d2eDataset.cards) {
      for (const sid of card.sourceIds) expect(sourceIds.has(sid)).toBe(true)
    }

    const validation = validateGraphEdges(d2eDataset.cards, d2eDataset.edges, d2eDataset.decks)
    expect(validation.valid).toBe(true)
    expect(d2eDataset.edges).toHaveLength(83)
    expect(d2eRejectedEdges).toHaveLength(1)
    expect(d2eRejectedEdges[0].id).toBe('edge-pluto-saturn')
    expect(d2eDataset.edges.some((e) => e.id === 'edge-pluto-saturn')).toBe(false)
  })

  it('preserves exact relationship, fact, and artwork statuses without auto-promotion', () => {
    const analytics = computeGraphAnalytics(index, 'full_review')
    expect(analytics.statusDistribution).toEqual({
      verified: 7,
      illustrative: 12,
      proposed: 64,
      rejected: 0,
    })

    let totalFacts = 0
    let disputed = 0
    let unavailable = 0
    let verifiedFacts = 0
    for (const card of d2eDataset.cards) {
      for (const f of card.facts ?? []) {
        totalFacts++
        if (f.verificationStatus === 'disputed') disputed++
        if (f.verificationStatus === 'unavailable') unavailable++
        if (f.verificationStatus === 'verified') verifiedFacts++
      }
    }
    expect(totalFacts).toBe(126)
    expect(disputed).toBe(12)
    expect(unavailable).toBe(1)
    expect(verifiedFacts).toBe(0)

    const art = { approved: 0, needs_review: 0, rejected: 0, procedural: 0 }
    for (const item of d2eArtwork) art[item.artworkStatus]++
    expect(art).toEqual({ approved: 2, needs_review: 44, rejected: 4, procedural: 10 })
  })

  it('resolves all 3 guided journeys and searches across all 60 entities', () => {
    for (const j of d2eJourneys as GuidedJourneyDefinition[]) {
      expect(validateGuidedJourney(j, index).valid).toBe(true)
    }

    expect(fuzzySearchEntities(index, '', 100)).toHaveLength(60)
    expect(fuzzySearchEntities(index, 'M87')[0]?.id).toBe('ent-m87-star')
    expect(fuzzySearchEntities(index, 'GW150914')[0]?.id).toBe('ent-gw150914')
    expect(fuzzySearchEntities(index, 'K2-18')[0]?.id).toBe('ent-k2-18b')
  })

  it('computes deterministic 60-node layout and drives UniverseController cleanly', () => {
    const t0 = performance.now()
    const layouts = generateClusteredLayout(index, { seed: 20261222 })
    const elapsedMs = performance.now() - t0
    expect(layouts.size).toBe(60)
    expect(elapsedMs).toBeLessThan(100)

    for (const deck of d2eDataset.decks) {
      expect(computeDeckBounds(deck.id, layouts, deck.cluster.center).nodeCount).toBeGreaterThan(0)
    }

    const controller = new UniverseController(d2eDataset)
    expect(controller.getSnapshot().totalEntityCount).toBe(60)
    expect(controller.getSnapshot().totalEdgeCount).toBe(83)

    // Previously snapshot-only entity is now a live rendered node in the 60-entity controller.
    controller.selectEntity('ent-m87-star', false, 'user')
    expect(controller.getSnapshot().selectedId).toBe('ent-m87-star')

    // Verified path works directly on the integrated graph.
    const verifiedPath = findShortestPath(controller.index, 'ent-m87-star', 'ent-eht', {
      mode: 'verified_only',
    })
    expect(verifiedPath.found).toBe(true)
    expect(verifiedPath.steps).toHaveLength(1)
    expect(verifiedPath.steps[0].status).toBe('verified')

    console.log(`[D3-E BENCH] real 60-entity / 83-edge layout = ${elapsedMs.toFixed(2)}ms`)
  })
})
