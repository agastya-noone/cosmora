# COSMORA D3-E — Renderer Integration Audit

- **Single WebGLRenderer**: Existing `UniverseRenderer` now renders all **60 entities** (2 instanced draw calls: cores + halos) and **83 active curved edges** (1 batched `THREE.LineSegments` draw call).
- **Zero fake nodes**: Entities previously flagged `Snapshot only` (e.g. `M87*`, `TRAPPIST-1e`, `JWST`, `LIGO`, `GW150914`) are now genuine 3D nodes inside the integrated graph.
- **Camera framing fix**: Adjusted `DEFAULT_CAMERA_POS` to `(10, 32, 138)` and `DEFAULT_TARGET` to `(-10, 2, 2)` in `src/render/CameraController.ts` so all 60 nodes sit comfortably framed with visual breathing room beside the left `EXPLORE THE DECKS` panel.
- **Status styling & directionality**: Preserved (`verified`: `#86efac`, `illustrative`: `#a799e8`, `proposed`: `#d4b483`; `edge-pluto-saturn` excluded).
