# COSMORA D3-D1 — Visual Density & Visibility Audit

- **Deck isolation & restoration**: `DeckFilterPanel.tsx` toggles individual decks and provides `Show All` / `Clear All` without mutating scientific data.
- **Cluster focus**: Clicking the frame icon on any deck calls `computeDeckBounds()` → `CameraController.focusDeck()` using the camera's vertical FOV to fit the entire cluster.
- **Neighbor highlighting & edge attenuation**: Hovering or selecting a node illuminates its first-degree neighbors and incident edges while subduing unrelated nodes (`NodeRenderer.ts`) and edges (`EdgeRenderer.ts`).
- **Path highlight composition**: `pathHighlightedIds` composes cleanly with normal status styling (`verified`, `illustrative`, `proposed`) and never permanently changes edge status.
- **Resource cleanup**: `UniverseRenderer.dispose()` cancels `requestAnimationFrame`, disconnects `ResizeObserver`, detaches event listeners, and disposes every geometry, material, control, and canvas DOM element.
