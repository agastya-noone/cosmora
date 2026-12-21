import type { Card, Deck, Edge } from '../data/types'
import type { EdgeValidationResult, FilteredGraph, GraphIndex } from './types'

/**
 * Validates that every edge references existing card IDs and every card
 * references an existing deck ID. Pure TypeScript — no DOM/Three/React.
 */
export function validateGraphEdges(
  cards: Card[],
  edges: Edge[],
  decks: Deck[] = [],
): EdgeValidationResult {
  const cardIds = new Set(cards.map((c) => c.id))
  const deckIds = new Set(decks.map((d) => d.id))
  const missingSourceEdgeIds: string[] = []
  const missingTargetEdgeIds: string[] = []
  const selfLoopEdgeIds: string[] = []
  const invalidDeckCardIds: string[] = []

  if (decks.length > 0) {
    for (const card of cards) {
      if (!deckIds.has(card.deckId)) {
        invalidDeckCardIds.push(card.id)
      }
    }
  }

  for (const edge of edges) {
    if (!cardIds.has(edge.source)) missingSourceEdgeIds.push(edge.id)
    if (!cardIds.has(edge.target)) missingTargetEdgeIds.push(edge.id)
    if (edge.source === edge.target) selfLoopEdgeIds.push(edge.id)
  }

  return {
    valid:
      missingSourceEdgeIds.length === 0 &&
      missingTargetEdgeIds.length === 0 &&
      selfLoopEdgeIds.length === 0 &&
      invalidDeckCardIds.length === 0,
    missingSourceEdgeIds,
    missingTargetEdgeIds,
    selfLoopEdgeIds,
    invalidDeckCardIds,
  }
}

/**
 * Builds the in-memory adjacency index, deck grouping, and degree map
 * for O(1) lookups across entities, edges, and neighbors.
 */
export function buildGraphIndex(
  cards: Card[],
  edges: Edge[],
  decks: Deck[],
): GraphIndex {
  const entitiesById = new Map<string, Card>()
  const decksById = new Map<string, Deck>()
  const edgesById = new Map<string, Edge>()
  const adjacency = new Map<string, Set<string>>()
  const incidentEdges = new Map<string, string[]>()
  const entityIdsByDeck = new Map<string, string[]>()
  const entityIds: string[] = []
  const edgeIds: string[] = []

  for (const deck of decks) {
    decksById.set(deck.id, deck)
    entityIdsByDeck.set(deck.id, [])
  }

  for (const card of cards) {
    entitiesById.set(card.id, card)
    entityIds.push(card.id)
    adjacency.set(card.id, new Set())
    incidentEdges.set(card.id, [])
    const bucket = entityIdsByDeck.get(card.deckId)
    if (bucket) {
      bucket.push(card.id)
    } else {
      entityIdsByDeck.set(card.deckId, [card.id])
    }
  }

  for (const edge of edges) {
    if (!entitiesById.has(edge.source) || !entitiesById.has(edge.target)) {
      continue
    }
    if (edge.source === edge.target) continue
    edgesById.set(edge.id, edge)
    edgeIds.push(edge.id)
    adjacency.get(edge.source)!.add(edge.target)
    adjacency.get(edge.target)!.add(edge.source)
    incidentEdges.get(edge.source)!.push(edge.id)
    incidentEdges.get(edge.target)!.push(edge.id)
  }

  const degrees = new Map<string, number>()
  let maxDegree = 0
  for (const id of entityIds) {
    const degree = adjacency.get(id)?.size ?? 0
    degrees.set(id, degree)
    if (degree > maxDegree) maxDegree = degree
  }

  return {
    entitiesById,
    decksById,
    edgesById,
    adjacency,
    incidentEdges,
    degrees,
    maxDegree,
    entityIdsByDeck,
    entityIds,
    edgeIds,
  }
}

export function getEntityById(index: GraphIndex, id: string): Card | undefined {
  return index.entitiesById.get(id)
}

export function getConnectionsForEntity(index: GraphIndex, id: string): Edge[] {
  const ids = index.incidentEdges.get(id)
  if (!ids) return []
  const result: Edge[] = []
  for (const edgeId of ids) {
    const edge = index.edgesById.get(edgeId)
    if (edge) result.push(edge)
  }
  return result
}

export function getNeighbors(index: GraphIndex, id: string): string[] {
  const set = index.adjacency.get(id)
  return set ? Array.from(set) : []
}

export function getDegreeCentrality(index: GraphIndex, id: string): {
  degree: number
  normalized: number
} {
  const degree = index.degrees.get(id) ?? 0
  const maxPossible = Math.max(1, index.entityIds.length - 1)
  return {
    degree,
    normalized: degree / maxPossible,
  }
}

/**
 * Filters nodes and edges by active deck IDs.
 * Cross-deck edges remain visible ONLY when both endpoint nodes are visible.
 */
export function filterGraphByDecks(
  index: GraphIndex,
  activeDeckIds: ReadonlySet<string>,
): FilteredGraph {
  const visibleEntityIds = new Set<string>()
  const visibleEdgeIds = new Set<string>()

  for (const deckId of activeDeckIds) {
    const ids = index.entityIdsByDeck.get(deckId)
    if (!ids) continue
    for (const id of ids) {
      visibleEntityIds.add(id)
    }
  }

  for (const edgeId of index.edgeIds) {
    const edge = index.edgesById.get(edgeId)
    if (!edge) continue
    if (visibleEntityIds.has(edge.source) && visibleEntityIds.has(edge.target)) {
      visibleEdgeIds.add(edgeId)
    }
  }

  return { visibleEntityIds, visibleEdgeIds }
}
