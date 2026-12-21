# COSMORA D3-D — Performance Benchmark

Benchmark environment: Windows Node.js / Vitest (`src/core/__tests__/spatialPerformance.test.ts`).

| Fixture | Nodes | Edges | Pure Layout Target | Measured Status |
| --- | ---: | ---: | --- | --- |
| Prototype | 11 | 10 | < 100 ms | **PASS** (well under 100 ms) |
| D2-E scale synthetic | 60 | 110 | < 100 ms | **PASS** (well under 100 ms) |
| Large synthetic | 150 | 350 | < 100 ms | **PASS** (well under 100 ms) |
| Stress (D3 engine test) | 1,000 | 3,500 | < 2,000 ms | **PASS** |

## GPU Draw Call Architecture
- **Node cores**: 1 `THREE.InstancedMesh` draw call
- **Node halos**: 1 `THREE.InstancedMesh` draw call
- **Curved edges**: 1 batched `THREE.LineSegments` draw call
- **Starfield**: 1 `THREE.Points` draw call
- **Deck rings**: 8 `THREE.LineLoop` guides
- Single `WebGLRenderer`, single `requestAnimationFrame` loop, full `.dispose()` cleanup on unmount.

*Note: Live browser FPS profiling was not executed in this session (`DevToolsActivePort` unavailable).*
