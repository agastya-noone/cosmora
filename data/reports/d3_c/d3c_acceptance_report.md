# COSMORA D3-C — Acceptance Report

- **OB-002 fixed**: Journey-owned selection cleanly released on `×`, `Escape`, route change, and Back/Forward without disturbing unrelated user exploration.
- **Snapshot-only handling fixed**: Entities absent from the 11-node renderer clear stale owned focus and return camera to neutral overview while keeping scientific metadata visible.
- **Entity & relationship inspection**: Upgraded `SelectedEntityPanel.tsx` with facts, verified external IDs, directed non-rejected relationships, expandable evidence/caveats, and Pull a Thread handoff.
- **Pull a Thread**: Implemented `PullAThreadDrawer.tsx` reusing `findShortestPath()` across all 4 modes.
- **Preservation**: Landing page, Three.js renderer, `src/core/` purity, `data/d2_*`, and `data/generated/` untouched.
- **Browser check note**: Live Chrome DevTools (`DevToolsActivePort`) unavailable in this session; manual browser verification should be performed locally via `pnpm dev` → `#universe`.
- **D3-D started**: **No**.
