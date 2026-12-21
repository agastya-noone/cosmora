# COSMORA D3-D — Spatial Layout Architecture

- Pure TypeScript layout (`src/core/layout.ts` + `src/core/edgeCurves.ts`) — zero Three.js, React, or DOM imports.
- **Eight recognizable deck regions** configured via `deck.cluster` centers, organic axis spreads, and tilt angles.
- **Deterministic seeded positioning** using Mulberry32 PRNG + Fibonacci sphere directions + intra-cluster anti-overlap relaxation.
- Scales cleanly from **11** → **60** → **150+** → **1,000+** nodes (verified in Vitest).
- Zero hardcoded per-entity positions.
