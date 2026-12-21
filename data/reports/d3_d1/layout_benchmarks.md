# COSMORA D3-D1 — Exact Per-Fixture Layout & Curve Benchmarks

Reproducible suite: `src/core/__tests__/spatialBenchmarksD3D1.test.ts` (Windows Node.js / Vitest; 3-run layout average).

| Fixture | Layout Avg (ms) | Curve Gen (ms) | Curve Vertices | Min Node Sep (world units) | Min Deck Centroid Dist |
| --- | ---: | ---: | ---: | ---: | ---: |
| 11 nodes / 10 edges | **0.03 ms** | **0.18 ms** | 200 | 14.25 | 31.25 |
| 60 nodes / 110 edges | **0.45 ms** | **0.66 ms** | 2,200 | 6.14 | 28.86 |
| 150 nodes / 350 edges | **0.24 ms** | **0.90 ms** | 7,000 | 4.20 | 31.15 |
| 300 nodes / 900 edges | **0.99 ms** | **0.44 ms** | 18,000 | 4.20 | 30.75 |

- **150-node target (`< 100 ms`)**: **PASS** (`0.24 ms` measured — >400× headroom).
- **Renderer draw calls (static architecture)**:
  - Node cores: `1` `THREE.InstancedMesh`
  - Node halos: `1` `THREE.InstancedMesh`
  - Curved edges: `1` batched `THREE.LineSegments`
  - Starfield: `1` `THREE.Points`
  - Deck anchor rings: `8` `THREE.LineLoop`
- **CPU vs GPU note**: Above timings are measured CPU layout/geometry costs in Node.js; live WebGL GPU frame time / FPS requires manual browser check via `pnpm dev` → `#universe`.
