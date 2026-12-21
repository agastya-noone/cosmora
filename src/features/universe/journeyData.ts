import d2eCardsRaw from '../../../data/d2_e/cards.json'
import d2eEdgesRaw from '../../../data/d2_e/edges.json'
import d2eJourneysRaw from '../../../data/d2_e/journeys.json'
import d2eSourcesRaw from '../../../data/d2_e/sources.json'
import d2eDecksRaw from '../../../data/generated/decks.json'
import {
  buildGraphIndex,
  classifyRelationshipStatus,
  collectJourneyEntityIds,
  type GuidedJourneyDefinition,
  type RelationshipStatus,
} from '../../core'
import type { Card, Deck, Edge, Source } from '../../data/types'

export type D2EEdgeRecord = Edge & {
  adjudicationStatus?: string
  scientificCaveat?: string | null
  reviewedAt?: string | null
}

export interface JourneyMeta {
  id: string
  description: string
  learningOutcome: string
  estimatedMinutes: number
}

export const journeyCatalogMeta: Record<string, JourneyMeta> = {
  'journey-stellar-to-black-holes': {
    id: 'journey-stellar-to-black-holes',
    description:
      'Compare the Sun’s lower-mass fate with massive-star pathways leading to neutron stars, stellar-mass black holes, and the supermassive centre of our galaxy.',
    learningOutcome:
      'Distinguish how stellar mass shapes compact remnants without assuming every star becomes a black hole.',
    estimatedMinutes: 4,
  },
  'journey-exoplanet-habitability': {
    id: 'journey-exoplanet-habitability',
    description:
      'Walk through nine historical milestones from the first hot Jupiter around a Sun-like star to infrared atmospheric studies with JWST.',
    learningOutcome:
      'Explain how exoplanet detection evolved and why habitable-zone location does not establish habitability.',
    estimatedMinutes: 5,
  },
  'journey-gravity-to-black-hole-observations': {
    id: 'journey-gravity-to-black-hole-observations',
    description:
      'Explore two distinct observational breakthroughs born from general relativity: gravitational-wave detection and direct VLBI black-hole imaging.',
    learningOutcome:
      'Contrast gravitational-wave astronomy (LIGO) with electromagnetic black-hole shadow imaging (EHT).',
    estimatedMinutes: 5,
  },
}

// Read-only static imports from the approved D2-E snapshot (zero live API calls).
export const d2eJourneys = d2eJourneysRaw as GuidedJourneyDefinition[]
export const d2eCards = d2eCardsRaw as unknown as Card[]
export const d2eEdges = d2eEdgesRaw as D2EEdgeRecord[]
export const d2eSources = d2eSourcesRaw as Source[]

export const d2eCardById = new Map<string, Card>(d2eCards.map((c) => [c.id, c]))
export const d2eSourceById = new Map<string, Source>(d2eSources.map((s) => [s.id, s]))
export const d2eDecks = d2eDecksRaw as Deck[]
export const d2eIndex = buildGraphIndex(d2eCards, d2eEdges, d2eDecks)

export function getNonRejectedConnectionsForEntity(entityId: string): Array<{
  edge: D2EEdgeRecord
  status: RelationshipStatus
  otherId: string
  direction: 'outgoing' | 'incoming'
}> {
  const result: Array<{
    edge: D2EEdgeRecord
    status: RelationshipStatus
    otherId: string
    direction: 'outgoing' | 'incoming'
  }> = []
  for (const edge of d2eEdges) {
    const status = classifyRelationshipStatus(edge)
    if (status === 'rejected') continue
    if (edge.source === entityId) {
      result.push({ edge, status, otherId: edge.target, direction: 'outgoing' })
    } else if (edge.target === entityId) {
      result.push({ edge, status, otherId: edge.source, direction: 'incoming' })
    }
  }
  return result
}

export function getJourneyEntityCount(journey: GuidedJourneyDefinition): number {
  return collectJourneyEntityIds(journey).length
}

export function getJourneyById(id: string | null | undefined): GuidedJourneyDefinition | null {
  if (!id) return null
  return d2eJourneys.find((j) => j.id === id) ?? null
}

/**
 * Finds the best non-rejected D2-E edge connecting two adjacent journey steps.
 * Rejected edges are strictly excluded.
 */
export function findTransitionEdge(
  fromId: string,
  toId: string,
): { edge: D2EEdgeRecord; status: RelationshipStatus } | null {
  for (const edge of d2eEdges) {
    const status = classifyRelationshipStatus(edge)
    if (status === 'rejected') continue
    if (
      (edge.source === fromId && edge.target === toId) ||
      (edge.source === toId && edge.target === fromId)
    ) {
      return { edge, status }
    }
  }
  return null
}

export function getStepSequence(
  journey: GuidedJourneyDefinition,
  activeBranchId: string | null,
): string[] {
  if (journey.structure === 'historical_milestone_sequence') {
    return [...(journey.entities ?? [])]
  }
  const branch = journey.branches?.find((b) => b.id === activeBranchId)
  if (!branch) return []

  const seq: string[] = []
  if (journey.comparisonBaseline?.entityId) {
    seq.push(journey.comparisonBaseline.entityId)
  }
  for (const id of branch.entities) {
    if (!seq.includes(id)) seq.push(id)
  }
  if (journey.destination?.entityId && !seq.includes(journey.destination.entityId)) {
    seq.push(journey.destination.entityId)
  }
  return seq
}

export const TRAVERSAL_MODE_LABELS: Record<string, string> = {
  verified_only: 'Verified Only',
  exploratory: 'Exploratory (Verified + Proposed)',
  educational: 'Educational (Verified + Illustrative)',
  full_review: 'Full Review (Excludes Rejected)',
}

/**
 * Formats a human-readable no-path message using entity display names and
 * friendly traversal-mode labels (never exposing internal entity/mode IDs).
 */
export function formatNoPathMessage(
  startId: string,
  endId: string,
  mode: string,
): string {
  const startName = d2eCardById.get(startId)?.title ?? 'the starting entity'
  const endName = d2eCardById.get(endId)?.title ?? 'the destination entity'
  const modeLabel = TRAVERSAL_MODE_LABELS[mode] ?? 'this traversal mode'
  return `No valid path connects ${startName} and ${endName} in ${modeLabel} mode.`
}

export function parseJourneyHash(hash: string): { inUniverse: boolean; journeyId: string | null } {
  if (hash === '#universe') {
    return { inUniverse: true, journeyId: null }
  }
  const prefix = '#universe/journey/'
  if (hash.startsWith(prefix)) {
    const raw = hash.slice(prefix.length).trim()
    return { inUniverse: true, journeyId: raw || null }
  }
  return { inUniverse: false, journeyId: null }
}
