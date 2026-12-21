# COSMORA D3-A — Graph Intelligence Architecture

## Existing Engine Assessment
- `src/core/` already provides pure TypeScript graph indexing (`graph.ts`), deterministic 3D clustered layout (`layout.ts`), fuzzy search (`search.ts`), and Mulberry32 PRNG (`seededRandom.ts`) with zero Three.js, React, or DOM imports.
- `src/render/` renders instanced nodes (`NodeRenderer.ts`), batched `LineSegments` edges (`EdgeRenderer.ts`), camera transitions (`CameraController.ts`), and pointer picking (`NodeInteraction.ts`) inside a single `WebGLRenderer` (`UniverseRenderer.ts`).

## D3-A Pure TypeScript Additions (`src/core/`)
- `semantics.ts` — Explicit 4-state `RelationshipStatus`, `TraversalMode`, `TypedRelationship`, `classifyRelationshipStatus()`, and `isEdgeAllowedInMode()`.
- `traversal.ts` — Deterministic `findShortestPath()` with lexicographic tie-breaking, relationship-type filtering, strict rejected-edge exclusion, and `getReachableEntities()`.
- `analytics.ts` — `computeGraphAnalytics()` returning status distributions, separate `verifiedDegree` vs total degree, connected components, isolated/weakly connected entities, and cross-deck edge counts.
- `journeys.ts` — Typed branching `GuidedJourneyDefinition`, `collectJourneyEntityIds()`, and `validateGuidedJourney()`.

Zero changes were made to the Three.js renderer, landing page, routing, `data/d2_*`, or `data/generated/`.
