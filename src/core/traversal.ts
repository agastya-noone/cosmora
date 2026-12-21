import type { Edge } from '../data/types'
import type { GraphIndex } from './types'
import {
  classifyRelationshipStatus,
  isEdgeAllowedInMode,
  type RelationshipStatus,
  type TraversalMode,
} from './semantics'

export interface PathStep {
  edgeId: string
  fromId: string
  toId: string
  relationship: string
  status: RelationshipStatus
  explanation: string
  sourceIds: string[]
  scientificCaveat?: string | null
}

export interface ShortestPathOptions {
  mode?: TraversalMode
  relationshipTypes?: ReadonlySet<string>
  includeRejectedForAudit?: boolean
}

export interface ShortestPathResult {
  found: boolean
  mode: TraversalMode
  nodeIds: string[]
  steps: PathStep[]
  reason?: string
}

/**
 * Deterministic shortest-path BFS across the graph respecting traversal mode,
 * relationship-type filters, and strict exclusion of rejected edges.
 * Tie-breaking is lexicographic on candidate neighbor IDs.
 */
export function findShortestPath(
  index: GraphIndex,
  startId: string,
  endId: string,
  options: ShortestPathOptions = {},
): ShortestPathResult {
  const mode = options.mode ?? 'verified_only'
  const allowedTypes = options.relationshipTypes

  if (!index.entitiesById.has(startId)) {
    return { found: false, mode, nodeIds: [], steps: [], reason: `Unknown start entity: ${startId}` }
  }
  if (!index.entitiesById.has(endId)) {
    return { found: false, mode, nodeIds: [], steps: [], reason: `Unknown target entity: ${endId}` }
  }
  if (startId === endId) {
    return { found: true, mode, nodeIds: [startId], steps: [] }
  }

  const visited = new Set<string>([startId])
  const queue: Array<{ nodeIds: string[]; steps: PathStep[] }> = [
    { nodeIds: [startId], steps: [] },
  ]

  for (let qi = 0; qi < queue.length; qi++) {
    const current = queue[qi]
    const node = current.nodeIds[current.nodeIds.length - 1]
    const incidentIds = index.incidentEdges.get(node) ?? []

    // Build deterministic sorted candidate transitions.
    const candidates: Array<{ nextId: string; edge: Edge & { adjudicationStatus?: string; scientificCaveat?: string | null } }> = []
    for (const edgeId of incidentIds) {
      const edge = index.edgesById.get(edgeId) as (Edge & { adjudicationStatus?: string; scientificCaveat?: string | null }) | undefined
      if (!edge) continue
      if (!isEdgeAllowedInMode(edge, mode, { includeRejectedForAudit: options.includeRejectedForAudit })) {
        continue
      }
      if (allowedTypes && !allowedTypes.has(edge.relationship)) {
        continue
      }
      const nextId = edge.source === node ? edge.target : edge.source
      if (!visited.has(nextId)) {
        candidates.push({ nextId, edge })
      }
    }

    candidates.sort((a, b) => a.nextId.localeCompare(b.nextId) || a.edge.id.localeCompare(b.edge.id))

    for (const { nextId, edge } of candidates) {
      if (visited.has(nextId)) continue
      const step: PathStep = {
        edgeId: edge.id,
        fromId: node,
        toId: nextId,
        relationship: edge.relationship,
        status: classifyRelationshipStatus(edge),
        explanation: edge.description,
        sourceIds: [...edge.sourceIds],
        scientificCaveat: edge.scientificCaveat ?? null,
      }
      const nextNodeIds = [...current.nodeIds, nextId]
      const nextSteps = [...current.steps, step]

      if (nextId === endId) {
        return { found: true, mode, nodeIds: nextNodeIds, steps: nextSteps }
      }
      visited.add(nextId)
      queue.push({ nodeIds: nextNodeIds, steps: nextSteps })
    }
  }

  return {
    found: false,
    mode,
    nodeIds: [],
    steps: [],
    reason: `No path exists between ${startId} and ${endId} in traversal mode '${mode}'.`,
  }
}

export function getReachableEntities(
  index: GraphIndex,
  startId: string,
  mode: TraversalMode = 'verified_only',
): string[] {
  if (!index.entitiesById.has(startId)) return []
  const visited = new Set<string>([startId])
  const queue = [startId]

  for (let i = 0; i < queue.length; i++) {
    const node = queue[i]
    for (const edgeId of index.incidentEdges.get(node) ?? []) {
      const edge = index.edgesById.get(edgeId)
      if (!edge || !isEdgeAllowedInMode(edge, mode)) continue
      const next = edge.source === node ? edge.target : edge.source
      if (!visited.has(next)) {
        visited.add(next)
        queue.push(next)
      }
    }
  }

  return Array.from(visited).sort()
}
