# COSMORA D3-C — Pull a Thread Audit

- Implemented in `src/features/universe/components/PullAThreadDrawer.tsx` backed directly by `findShortestPath()` from `src/core/traversal.ts` over the 60-entity read-only `data/d2_e/` snapshot.
- Supports all 4 traversal modes (`verified_only`, `exploratory`, `educational`, `full_review`) with clear semantic descriptions.
- Displays full scientific paths (explicitly tagging nodes as `In 3D` vs `Snapshot only` — zero fake placeholder nodes!), hop-by-hop status badges, explanations, caveats, sources, and clear no-path messages.
- Highlights rendered path nodes via `controller.setPathHighlight()` and restores normal graph state cleanly on exit.
