export interface ClusterConfig {
  /** Spatial centre of this deck cluster in world coordinates. */
  center: { x: number; y: number; z: number }
  /** Approximate organic spread along each axis. */
  spread: { x: number; y: number; z: number }
  /** Optional slight tilt angle in radians around the Y axis. */
  tilt?: number
}

export interface Deck {
  id: string
  number: string
  slug: string
  title: string
  color: string
  description: string
  cluster: ClusterConfig
}

export type CurationStatus = 'proposed' | 'approved' | 'rejected'
export type VerificationStatus = 'unverified' | 'needs_review' | 'verified'
export type FactVerificationStatus = 'verified' | 'needs_review' | 'disputed' | 'unavailable'
export type EvidenceType =
  | 'direct_observation'
  | 'published_research'
  | 'historical'
  | 'theoretical'
  | 'curated_context'

export interface FactProvenance {
  field: string
  value: unknown
  unit?: string | null
  sourceId: string
  originalSourceField?: string | null
  referenceId?: string | null
  factKind?: string
  verificationStatus: FactVerificationStatus
  alternatives?: Array<Record<string, unknown>>
  note?: string | null
}

export interface Card {
  id: string
  canonicalId?: string | null
  slug: string
  title: string
  code: string
  category: string
  deckId: string
  description: string
  summary: string
  /** Relative importance from 0.2 to 1.0 used for visual node sizing. */
  importance: number
  image?: string
  sourceIds: string[]
  externalIds?: Record<string, string>
  facts?: FactProvenance[]
  curationStatus?: CurationStatus
  verificationStatus?: VerificationStatus
}

export interface Edge {
  id: string
  source: string
  target: string
  canonicalSourceId?: string | null
  canonicalTargetId?: string | null
  relationship: string
  description: string
  sourceIds: string[]
  /** Explicitly marks illustrative prototype connections. */
  isIllustrative?: boolean
  evidenceType?: EvidenceType
  verificationStatus?: VerificationStatus
}

export interface Source {
  id: string
  title: string
  publisher: string
  url: string
  sourceType?: string
  accessedAt?: string | null
  publishedAt?: string | null
  version?: string | null
  doi?: string | null
  bibcode?: string | null
  license?: string | null
  attribution?: string | null
}

export interface UniverseDataset {
  isPrototype: boolean
  notice: string
  decks: Deck[]
  cards: Card[]
  edges: Edge[]
  sources: Source[]
}
