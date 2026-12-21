import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildGraphIndex,
  classifyRelationshipStatus,
  collectJourneyEntityIds,
  computeGraphAnalytics,
  findShortestPath,
  getReachableEntities,
  isEdgeAllowedInMode,
  toTypedRelationship,
  validateGuidedJourney,
  type GuidedJourneyDefinition,
} from '../index'
import type { Card, Deck, Edge } from '../../data/types'

const testDecks: Deck[] = [
  {
    id: 'd1',
    number: '01',
    slug: 'd1',
    title: 'Deck 1',
    color: '#b7a8f3',
    description: 'Test deck 1',
    cluster: { center: { x: 0, y: 0, z: 0 }, spread: { x: 5, y: 5, z: 5 } },
  },
  {
    id: 'd2',
    number: '02',
    slug: 'd2',
    title: 'Deck 2',
    color: '#a3c9e9',
    description: 'Test deck 2',
    cluster: { center: { x: 30, y: 0, z: 0 }, spread: { x: 5, y: 5, z: 5 } },
  },
]

const makeCard = (id: string, deckId: string): Card => ({
  id,
  slug: id,
  title: id.toUpperCase(),
  code: id,
  category: 'Test',
  deckId,
  description: 'desc',
  summary: 'sum',
  importance: 0.5,
  sourceIds: [],
})

describe('COSMORA D3-A Graph Intelligence', () => {
  const cards = [makeCard('a', 'd1'), makeCard('b', 'd1'), makeCard('c', 'd2'), makeCard('d', 'd2'), makeCard('iso', 'd2')]
  const edges: Array<Edge & { adjudicationStatus?: string; scientificCaveat?: string | null }> = [
    { id: 'e-ab-ver', source: 'a', target: 'b', relationship: 'orbits', description: 'verified link', sourceIds: ['s1'], verificationStatus: 'verified', isIllustrative: false, scientificCaveat: 'caveat-1' },
    { id: 'e-bc-prop', source: 'b', target: 'c', relationship: 'observed_by', description: 'proposed link', sourceIds: ['s1'], verificationStatus: 'needs_review', isIllustrative: false },
    { id: 'e-ac-ill', source: 'a', target: 'c', relationship: 'associated_with', description: 'illustrative link', sourceIds: ['s1'], verificationStatus: 'needs_review', isIllustrative: true },
    { id: 'e-cd-rej', source: 'c', target: 'd', relationship: 'associated_with', description: 'rejected link', sourceIds: [], adjudicationStatus: 'rejected', isIllustrative: true },
  ]
  const index = buildGraphIndex(cards, edges, testDecks)

  it('classifies the 4-state relationship lifecycle without collapsing to boolean', () => {
    expect(classifyRelationshipStatus(edges[0])).toBe('verified')
    expect(classifyRelationshipStatus(edges[1])).toBe('proposed')
    expect(classifyRelationshipStatus(edges[2])).toBe('illustrative')
    expect(classifyRelationshipStatus(edges[3])).toBe('rejected')

    const typed = toTypedRelationship(edges[0])
    expect(typed.status).toBe('verified')
    expect(typed.scientificCaveat).toBe('caveat-1')
    expect(typed.direction).toBe('directed')
  })

  it('enforces traversal mode restrictions and excludes rejected edges', () => {
    expect(isEdgeAllowedInMode(edges[0], 'verified_only')).toBe(true)
    expect(isEdgeAllowedInMode(edges[1], 'verified_only')).toBe(false)
    expect(isEdgeAllowedInMode(edges[2], 'verified_only')).toBe(false)
    expect(isEdgeAllowedInMode(edges[3], 'verified_only')).toBe(false)

    expect(isEdgeAllowedInMode(edges[1], 'exploratory')).toBe(true)
    expect(isEdgeAllowedInMode(edges[2], 'exploratory')).toBe(false)

    expect(isEdgeAllowedInMode(edges[1], 'educational')).toBe(false)
    expect(isEdgeAllowedInMode(edges[2], 'educational')).toBe(true)

    expect(isEdgeAllowedInMode(edges[3], 'full_review')).toBe(false)
    expect(isEdgeAllowedInMode(edges[3], 'full_review', { includeRejectedForAudit: true })).toBe(true)
  })

  it('computes deterministic shortest paths and handles no-path cleanly', () => {
    const verOnly = findShortestPath(index, 'a', 'c', { mode: 'verified_only' })
    expect(verOnly.found).toBe(false)
    expect(verOnly.reason).toContain('verified_only')

    const edu = findShortestPath(index, 'a', 'c', { mode: 'educational' })
    expect(edu.found).toBe(true)
    expect(edu.nodeIds).toEqual(['a', 'c'])
    expect(edu.steps[0].status).toBe('illustrative')

    const exp = findShortestPath(index, 'a', 'c', { mode: 'exploratory' })
    expect(exp.found).toBe(true)
    expect(exp.nodeIds).toEqual(['a', 'b', 'c'])

    const rejectedPath = findShortestPath(index, 'c', 'd', { mode: 'full_review' })
    expect(rejectedPath.found).toBe(false)

    const filteredType = findShortestPath(index, 'a', 'b', {
      mode: 'verified_only',
      relationshipTypes: new Set(['observed_by']),
    })
    expect(filteredType.found).toBe(false)

    expect(getReachableEntities(index, 'a', 'verified_only')).toEqual(['a', 'b'])
  })

  it('computes graph quality analytics without counting illustrative as verified', () => {
    const analytics = computeGraphAnalytics(index, 'full_review')
    expect(analytics.statusDistribution).toEqual({
      verified: 1,
      proposed: 1,
      illustrative: 1,
      rejected: 1,
    })
    expect(analytics.includedEdgeCount).toBe(3)
    expect(analytics.crossDeckEdgeCount).toBe(2)
    expect(analytics.isolatedEntityIds).toEqual(['d', 'iso'])

    const nodeC = analytics.mostConnectedEntities.find((e) => e.id === 'c')!
    expect(nodeC.degree).toBe(2)
    expect(nodeC.verifiedDegree).toBe(0)
  })

  it('validates real D2-E snapshot (60 entities, 7 verified edges, 1 rejected, 3 journeys)', () => {
    const d2eDir = path.resolve(process.cwd(), 'data/d2_e')
    const d2eCards: Card[] = JSON.parse(fs.readFileSync(path.join(d2eDir, 'cards.json'), 'utf8'))
    const d2eEdges: Array<Edge & { adjudicationStatus?: string }> = JSON.parse(
      fs.readFileSync(path.join(d2eDir, 'edges.json'), 'utf8'),
    )
    const d2eRejected: Array<Edge & { adjudicationStatus?: string }> = JSON.parse(
      fs.readFileSync(path.join(d2eDir, 'rejected_edges.json'), 'utf8'),
    )
    const d2eDecks: Deck[] = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/generated/decks.json'), 'utf8'))
    const d2eJourneys: GuidedJourneyDefinition[] = JSON.parse(
      fs.readFileSync(path.join(d2eDir, 'journeys.json'), 'utf8'),
    )

    const d2eIndex = buildGraphIndex(d2eCards, [...d2eEdges, ...d2eRejected], d2eDecks)
    const analytics = computeGraphAnalytics(d2eIndex, 'full_review')

    expect(analytics.totalEntities).toBe(60)
    expect(analytics.statusDistribution).toEqual({
      verified: 7,
      illustrative: 12,
      proposed: 64,
      rejected: 1,
    })
    expect(analytics.isolatedEntityIds).toEqual([])

    // Verify rejected edge-pluto-saturn never appears in normal traversal.
    const plutoToSaturn = findShortestPath(d2eIndex, 'ent-pluto', 'ent-saturn', { mode: 'full_review' })
    expect(plutoToSaturn.steps.some((s) => s.edgeId === 'edge-pluto-saturn')).toBe(false)

    // Verify all 3 D2-E guided journeys reference existing entities.
    expect(d2eJourneys).toHaveLength(3)
    for (const j of d2eJourneys) {
      const res = validateGuidedJourney(j, d2eIndex)
      expect(res.valid, `Journey ${j.id} missing: ${res.missingEntityIds.join(',')}`).toBe(true)
    }

    // Verify Journey 1 preserves Sun baseline and 2 massive-star branches.
    expect(d2eJourneys[0].comparisonBaseline?.entityId).toBe('ent-sun')
    expect(d2eJourneys[0].branches?.length).toBe(2)
    expect(collectJourneyEntityIds(d2eJourneys[0])).toContain('ent-sgr-a')

    // Verify Journey 3 keeps GW and black-hole imaging branches separate without Kilonovae.
    expect(d2eJourneys[2].branches?.length).toBe(2)
    expect(collectJourneyEntityIds(d2eJourneys[2])).not.toContain('ent-kilonova')
  })
})
