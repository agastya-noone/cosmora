import type { Edge } from '../data/types'
import type { GraphIndex } from './types'
import {
  classifyRelationshipStatus,
  isEdgeAllowedInMode,
  type RelationshipStatus,
  type TraversalMode,
} from './semantics'

export interface EntityConnectivity {
  id: string
  degree: number
  verifiedDegree: number
  normalizedDegree: number
}

export interface GraphQualityAnalytics {
  mode: TraversalMode
  totalEntities: number
  totalEdges: number
  includedEdgeCount: number
  statusDistribution: Record<RelationshipStatus, number>
  crossDeckEdgeCount: number
  intraDeckEdgeCount: number
  connectedComponents: string[][]
  isolatedEntityIds: string[]
  weaklyConnectedEntityIds: string[]
  mostConnectedEntities: EntityConnectivity[]
}

/**
 * Pure graph quality analytics respecting explicit relationship statuses.
 * Tracks `verifiedDegree` separately so illustrative edges are never mistaken
 * for verified scientific connectivity.
 */
export function computeGraphAnalytics(
  index: GraphIndex,
  mode: TraversalMode = 'full_review',
): GraphQualityAnalytics {
  const statusDistribution: Record<RelationshipStatus, number> = {
    verified: 0,
    proposed: 0,
    illustrative: 0,
    rejected: 0,
  }

  const adj = new Map<string, Set<string>>()
  const verifiedDegree = new Map<string, number>()
  for (const id of index.entityIds) {
    adj.set(id, new Set())
    verifiedDegree.set(id, 0)
  }

  let includedEdgeCount = 0
  let crossDeckEdgeCount = 0
  let intraDeckEdgeCount = 0

  for (const edgeId of index.edgeIds) {
    const edge = index.edgesById.get(edgeId) as (Edge & { adjudicationStatus?: string }) | undefined
    if (!edge) continue
    const status = classifyRelationshipStatus(edge)
    statusDistribution[status]++

    if (status === 'verified') {
      verifiedDegree.set(edge.source, (verifiedDegree.get(edge.source) ?? 0) + 1)
      verifiedDegree.set(edge.target, (verifiedDegree.get(edge.target) ?? 0) + 1)
    }

    if (!isEdgeAllowedInMode(edge, mode)) continue
    includedEdgeCount++
    adj.get(edge.source)?.add(edge.target)
    adj.get(edge.target)?.add(edge.source)

    const srcDeck = index.entitiesById.get(edge.source)?.deckId
    const tgtDeck = index.entitiesById.get(edge.target)?.deckId
    if (srcDeck !== tgtDeck) crossDeckEdgeCount++
    else intraDeckEdgeCount++
  }

  const maxPossible = Math.max(1, index.entityIds.length - 1)
  const connectivity: EntityConnectivity[] = index.entityIds.map((id) => {
    const deg = adj.get(id)?.size ?? 0
    return {
      id,
      degree: deg,
      verifiedDegree: verifiedDegree.get(id) ?? 0,
      normalizedDegree: deg / maxPossible,
    }
  })

  connectivity.sort((a, b) => b.degree - a.degree || a.id.localeCompare(b.id))

  const isolatedEntityIds = connectivity
    .filter((c) => c.degree === 0)
    .map((c) => c.id)
    .sort()
  const weaklyConnectedEntityIds = connectivity
    .filter((c) => c.degree <= 1)
    .map((c) => c.id)
    .sort()

  // Connected components via deterministic BFS.
  const visited = new Set<string>()
  const connectedComponents: string[][] = []
  const sortedIds = [...index.entityIds].sort()

  for (const startId of sortedIds) {
    if (visited.has(startId)) continue
    const comp: string[] = []
    const queue = [startId]
    visited.add(startId)
    for (let i = 0; i < queue.length; i++) {
      const node = queue[i]
      comp.push(node)
      const neighbors = Array.from(adj.get(node) ?? []).sort()
      for (const next of neighbors) {
        if (!visited.has(next)) {
          visited.add(next)
          queue.push(next)
        }
      }
    }
    comp.sort()
    connectedComponents.push(comp)
  }

  connectedComponents.sort((a, b) => b.length - a.length || a[0].localeCompare(b[0]))

  return {
    mode,
    totalEntities: index.entityIds.length,
    totalEdges: index.edgeIds.length,
    includedEdgeCount,
    statusDistribution,
    crossDeckEdgeCount,
    intraDeckEdgeCount,
    connectedComponents,
    isolatedEntityIds,
    weaklyConnectedEntityIds,
    mostConnectedEntities: connectivity,
  }
}
