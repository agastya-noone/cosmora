import type { GraphIndex } from './types'

export type JourneyApprovalStatus =
  | 'proposed'
  | 'revised'
  | 'approved_with_editorial_refinement'
  | 'approved'

export interface JourneyNodeRef {
  entityId: string
  title?: string
  note?: string
}

export interface JourneyBranch {
  id: string
  label: string
  entities: string[]
  note?: string
  proposedTransition?: string
}

export interface GuidedJourneyDefinition {
  id: string
  title: string
  status: JourneyApprovalStatus
  reviewedAt?: string
  structure: 'branching' | 'historical_milestone_sequence' | 'two_branch'
  comparisonBaseline?: JourneyNodeRef
  destination?: JourneyNodeRef
  entities?: string[]
  branches?: JourneyBranch[]
  editorialRules?: string[]
  note?: string
  optionalExtensionNote?: string
}

export interface JourneyValidationResult {
  journeyId: string
  valid: boolean
  missingEntityIds: string[]
  branchCount: number
}

/**
 * Returns all unique entity IDs referenced by a guided journey while
 * preserving order across comparison baseline, sequence/branches, and destination.
 */
export function collectJourneyEntityIds(journey: GuidedJourneyDefinition): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  const add = (id: string | undefined) => {
    if (!id || seen.has(id)) return
    seen.add(id)
    result.push(id)
  }

  add(journey.comparisonBaseline?.entityId)
  for (const id of journey.entities ?? []) add(id)
  for (const branch of journey.branches ?? []) {
    for (const id of branch.entities) add(id)
  }
  add(journey.destination?.entityId)

  return result
}

export function validateGuidedJourney(
  journey: GuidedJourneyDefinition,
  index: GraphIndex,
): JourneyValidationResult {
  const ids = collectJourneyEntityIds(journey)
  const missingEntityIds = ids.filter((id) => !index.entitiesById.has(id))
  return {
    journeyId: journey.id,
    valid: missingEntityIds.length === 0,
    missingEntityIds,
    branchCount: journey.branches?.length ?? 0,
  }
}
