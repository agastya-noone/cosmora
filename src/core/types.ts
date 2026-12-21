export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface NodeLayout {
  id: string
  deckId: string
  position: Vec3
  /** Visual radius multiplier derived from importance and graph degree. */
  radius: number
  degree: number
}

export interface DeckBounds {
  deckId: string
  center: Vec3
  min: Vec3
  max: Vec3
  /** Bounding sphere radius encompassing all nodes in the deck. */
  radius: number
  nodeCount: number
}

export interface GraphIndex {
  entitiesById: Map<string, { id: string; deckId: string; title: string; slug: string; category: string; code: string; description: string; summary: string; importance: number; image?: string; sourceIds: string[] }>
  decksById: Map<string, { id: string; number: string; slug: string; title: string; color: string; description: string; cluster: { center: Vec3; spread: Vec3; tilt?: number } }>
  edgesById: Map<string, { id: string; source: string; target: string; relationship: string; description: string; sourceIds: string[]; isIllustrative?: boolean }>
  adjacency: Map<string, Set<string>>
  incidentEdges: Map<string, string[]>
  degrees: Map<string, number>
  maxDegree: number
  entityIdsByDeck: Map<string, string[]>
  entityIds: string[]
  edgeIds: string[]
}

export interface EdgeValidationResult {
  valid: boolean
  missingSourceEdgeIds: string[]
  missingTargetEdgeIds: string[]
  selfLoopEdgeIds: string[]
  invalidDeckCardIds: string[]
}

export interface LayoutOptions {
  seed?: number
  /** Number of lightweight anti-overlap relaxation passes. */
  relaxationIterations?: number
  /** Minimum preferred distance between nodes in the same cluster. */
  minSeparation?: number
}

export interface FilteredGraph {
  visibleEntityIds: Set<string>
  visibleEdgeIds: Set<string>
}

export interface SearchMatch {
  id: string
  title: string
  slug: string
  code: string
  deckId: string
  deckNumber: string
  deckTitle: string
  deckColor: string
  score: number
}
