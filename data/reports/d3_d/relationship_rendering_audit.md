# COSMORA D3-D — Relationship Rendering Audit

- **Curved threads**: Added pure TypeScript `computeEdgeCurvePoints()` (`src/core/edgeCurves.ts`) generating deterministic 10-segment quadratic Bézier arcs between connected nodes.
- **Single batched draw call**: `src/render/EdgeRenderer.ts` keeps every curved edge inside one `THREE.LineSegments` geometry with dynamic `color` attribute updates.
- **Status visual distinction**:
  - `verified`: crisp luminous emerald tint (`#86efac`)
  - `illustrative`: soft lavender orbit tint (`#a799e8`)
  - `proposed`: muted warm amber/gold tint (`#d4b483`) — never looks verified
  - `rejected`: strictly excluded from normal 3D rendering
- **Path highlight composition**: `pathHighlightedIds` illuminates active Pull a Thread edges cleanly without altering underlying edge status.
- **Reduced motion**: `CameraController.ts` respects `prefers-reduced-motion: reduce` for instant calm camera transitions.
