import { describe, expect, it } from 'vitest'
import {
  buildGraphIndex,
  collectJourneyEntityIds,
  toTypedRelationship,
  validateGuidedJourney,
} from '../index'
import {
  d2eCardById,
  d2eCards,
  d2eEdges,
  d2eJourneys,
  findTransitionEdge,
  getJourneyById,
  getStepSequence,
  parseJourneyHash,
} from '../../features/universe/journeyData'
import decksJson from '../../../data/generated/decks.json'
import type { Deck } from '../../data/types'

describe('COSMORA D3-B Guided Journey Runtime', () => {
  const index = buildGraphIndex(d2eCards, d2eEdges, decksJson as Deck[])

  it('loads all 3 D2-E journeys with valid entity references', () => {
    expect(d2eJourneys).toHaveLength(3)
    for (const j of d2eJourneys) {
      const res = validateGuidedJourney(j, index)
      expect(res.valid, `Missing in ${j.id}: ${res.missingEntityIds.join(',')}`).toBe(true)
      for (const id of collectJourneyEntityIds(j)) {
        expect(d2eCardById.has(id)).toBe(true)
      }
    }
  })

  it('preserves Journey 1 branching structure and white-dwarf comparison baseline', () => {
    const j1 = getJourneyById('journey-stellar-to-black-holes')!
    expect(j1.comparisonBaseline?.entityId).toBe('ent-sun')
    expect(j1.branches?.map((b) => b.id)).toEqual(['branch-neutron-stars', 'branch-black-holes'])
    // Must not auto-select a branch.
    expect(getStepSequence(j1, null)).toEqual([])
    const seqNs = getStepSequence(j1, 'branch-neutron-stars')
    expect(seqNs[0]).toBe('ent-sun')
    expect(seqNs[seqNs.length - 1]).toBe('ent-sgr-a')
    expect(seqNs).toContain('ent-crab-pulsar')
    const seqBh = getStepSequence(j1, 'branch-black-holes')
    expect(seqBh).toContain('ent-cygnus-x-1')
    expect(seqBh).not.toContain('ent-crab-pulsar')
  })

  it('preserves Journey 2 9-entity sequence and editorial caveats', () => {
    const j2 = getJourneyById('journey-exoplanet-habitability')!
    const seq = getStepSequence(j2, null)
    expect(seq).toHaveLength(9)
    expect(seq[0]).toBe('ent-51-peg-b')
    expect(seq[seq.length - 1]).toBe('ent-jwst')
    expect(j2.editorialRules?.some((r) => r.includes('K2-18 b'))).toBe(true)
  })

  it('keeps Journey 3 branches separate and excludes Kilonovae', () => {
    const j3 = getJourneyById('journey-gravity-to-black-hole-observations')!
    const branchA = getStepSequence(j3, 'branch-gw-revolution')
    const branchB = getStepSequence(j3, 'branch-seeing-black-holes')
    expect(branchA).toContain('ent-gw150914')
    expect(branchA).not.toContain('ent-kilonova')
    expect(branchB).toEqual(['ent-general-relativity', 'ent-eht', 'ent-m87-star'])
    expect(branchB).not.toContain('ent-gw150914')
  })

  it('excludes rejected edges from transition lookups and preserves directionality', () => {
    expect(findTransitionEdge('ent-pluto', 'ent-saturn')).toBeNull()
    const m87Edge = findTransitionEdge('ent-m87-star', 'ent-eht')
    expect(m87Edge?.status).toBe('verified')
    expect(m87Edge?.edge.scientificCaveat).toBeTruthy()

    const typed = toTypedRelationship(m87Edge!.edge)
    expect(typed.direction).toBe('directed')
    expect(typed.source).toBe('ent-m87-star')
    expect(typed.target).toBe('ent-eht')
  })

  it('parses direct journey hash URLs and handles invalid IDs safely', () => {
    expect(parseJourneyHash('#universe')).toEqual({ inUniverse: true, journeyId: null })
    expect(parseJourneyHash('#universe/journey/journey-exoplanet-habitability')).toEqual({
      inUniverse: true,
      journeyId: 'journey-exoplanet-habitability',
    })
    expect(parseJourneyHash('#explore')).toEqual({ inUniverse: false, journeyId: null })
    expect(getJourneyById('does-not-exist')).toBeNull()
  })
})
