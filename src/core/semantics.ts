import type { Edge } from '../data/types'

/**
 * Explicit 4-state scientific relationship lifecycle.
 * Never collapsed to a boolean.
 */
export type RelationshipStatus = 'verified' | 'proposed' | 'illustrative' | 'rejected'

/**
 * Graph traversal modes controlling which relationship statuses participate.
 * `rejected` edges are excluded from all normal traversal modes.
 */
export type TraversalMode =
  | 'verified_only'
  | 'exploratory'
  | 'educational'
  | 'full_review'

export interface TypedRelationship {
  id: string
  source: string
  target: string
  relationship: string
  direction: 'directed' | 'undirected'
  explanation: string
  sourceIds: string[]
  status: RelationshipStatus
  scientificCaveat?: string | null
  evidenceType?: string
  reviewedAt?: string | null
}

/**
 * Resolves a raw D2-E / dataset Edge record into the explicit 4-state status.
 * Preserves `rejected`, `verified`, `illustrative`, and `proposed` distinctly.
 */
export function classifyRelationshipStatus(
  edge: Edge & { adjudicationStatus?: string },
): RelationshipStatus {
  if (edge.adjudicationStatus === 'rejected') return 'rejected'
  if (edge.verificationStatus === 'verified') return 'verified'
  if (edge.isIllustrative) return 'illustrative'
  return 'proposed'
}

export function toTypedRelationship(
  edge: Edge & {
    adjudicationStatus?: string
    scientificCaveat?: string | null
    reviewedAt?: string | null
  },
): TypedRelationship {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    relationship: edge.relationship,
    direction: 'directed',
    explanation: edge.description,
    sourceIds: [...edge.sourceIds],
    status: classifyRelationshipStatus(edge),
    scientificCaveat: edge.scientificCaveat ?? null,
    evidenceType: edge.evidenceType,
    reviewedAt: edge.reviewedAt ?? null,
  }
}

export interface ModeFilterOptions {
  /** Strictly for audit tooling; normal traversal always excludes rejected edges. */
  includeRejectedForAudit?: boolean
}

const MODE_ALLOWED_STATUSES: Record<TraversalMode, ReadonlySet<RelationshipStatus>> = {
  verified_only: new Set(['verified']),
  exploratory: new Set(['verified', 'proposed']),
  educational: new Set(['verified', 'illustrative']),
  full_review: new Set(['verified', 'proposed', 'illustrative']),
}

export function isEdgeAllowedInMode(
  edge: Edge & { adjudicationStatus?: string },
  mode: TraversalMode,
  options: ModeFilterOptions = {},
): boolean {
  const status = classifyRelationshipStatus(edge)
  if (status === 'rejected') {
    return Boolean(options.includeRejectedForAudit && mode === 'full_review')
  }
  return MODE_ALLOWED_STATUSES[mode].has(status)
}
