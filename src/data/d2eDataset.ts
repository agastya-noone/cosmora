import d2eCardsRaw from '../../data/d2_e/cards.json'
import d2eEdgesRaw from '../../data/d2_e/edges.json'
import d2eImagesRaw from '../../data/d2_e/image_manifest.json'
import d2eJourneysRaw from '../../data/d2_e/journeys.json'
import d2eRejectedRaw from '../../data/d2_e/rejected_edges.json'
import d2eSourcesRaw from '../../data/d2_e/sources.json'
import decksRaw from '../../data/generated/decks.json'
import type { Card, Deck, Edge, Source, UniverseDataset } from './types'

export interface D2EArtworkRecord {
  entityId: string
  category: string
  localPath: string
  originalSourceUrl?: string | null
  sourceTitle: string
  creator?: string | null
  copyrightHolder?: string | null
  licenseId: string
  licenseUrl?: string | null
  attributionText: string
  retrievedAt?: string | null
  width: number
  height: number
  verificationStatus: string
  artworkStatus: 'approved' | 'needs_review' | 'rejected' | 'procedural'
  reviewNote?: string | null
}

/**
 * Typed read-only adapter exposing the approved immutable D2-E 60-entity
 * scientific snapshot directly to the COSMORA Universe Explorer.
 *
 * Active edges (83) enter normal graph rendering and traversal.
 * Rejected edges (1: edge-pluto-saturn) are kept strictly separate for audit.
 *
 * Rollback path: restore `cosmoraDataset` from `src/data/cosmoraData.ts`
 * inside `UniverseExplorer.tsx`.
 */
export const d2eDecks = decksRaw as Deck[]
export const d2eCards = d2eCardsRaw as unknown as Card[]
export const d2eActiveEdges = d2eEdgesRaw as unknown as Array<
  Edge & { adjudicationStatus?: string; scientificCaveat?: string | null; reviewedAt?: string | null }
>
export const d2eRejectedEdges = d2eRejectedRaw as unknown as Array<
  Edge & { adjudicationStatus?: string; rejectionReason?: string; adjudicatedAt?: string }
>
export const d2eSources = d2eSourcesRaw as Source[]
export const d2eArtwork = d2eImagesRaw as D2EArtworkRecord[]
export const d2eJourneys = d2eJourneysRaw

export const d2eDataset: UniverseDataset = {
  isPrototype: true,
  notice:
    'Approved D2-E 60-entity scientific snapshot (7 verified, 12 illustrative, 64 proposed active relationships; 1 rejected relationship excluded).',
  decks: d2eDecks,
  cards: d2eCards,
  edges: d2eActiveEdges,
  sources: d2eSources,
}
